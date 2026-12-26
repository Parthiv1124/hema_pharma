// The CHA quote link (README > "CHA quote link").
//
// Hema's CRM runs inside the office network and cannot be reached from the
// internet, so a clearing agent (CHA) cannot send it a freight quotation
// directly. Instead the CRM pushes each quotation request out to this Worker,
// mails every CHA its own link to /cha-quote/#<token>, and later pulls the
// submitted quotations back in. This file is that small API and its storage
// (a D1 database, binding CHA_DB).
//
// Two sets of routes:
//   /api/cha-portal/*  the CRM's side, protected by the CHA_PORTAL_KEY secret
//   /api/cha-quote     the quote page's side, protected by the link token
//
// Only the SHA-256 of a link token is ever stored here, so reading the
// database does not give anyone a working link.

const UID = /^[A-Za-z0-9_-]{1,80}$/
const HASH = /^[0-9a-f]{64}$/
const CHARGE_KEY = /^[A-Za-z0-9_.-]{1,60}$/
const YMD = /^\d{4}-\d{2}-\d{2}$/
const EMAIL = /^[^\s@]+@[^\s@]+\.[^\s@]+$/

const BASES = ['FLAT', 'PER_KG']
const CURRENCIES = ['INR', 'USD']

const MAX_REQUEST_BYTES = 64 * 1024
const MAX_SUBMISSION_BYTES = 32 * 1024
const MAX_SUBMISSIONS_PER_LINK = 25
const DEFAULT_GST_PERCENT = 18

/** Every API answer is JSON, never cached and never indexed. */
function json(status, body) {
  return new Response(JSON.stringify(body), {
    status,
    headers: {
      'Content-Type': 'application/json; charset=utf-8',
      'Cache-Control': 'no-store',
      'X-Robots-Tag': 'noindex',
    },
  })
}

const invalid = (message) => json(400, { error: 'invalid', message })
const notFound = () => json(404, { error: 'not_found' })
const wrongMethod = () => json(405, { error: 'method_not_allowed' })

/** Thrown by the validators below; turned into a 400 with its message. */
class Invalid extends Error {}

async function sha256Hex(text) {
  const digest = await crypto.subtle.digest('SHA-256', new TextEncoder().encode(text))
  return [...new Uint8Array(digest)].map((b) => b.toString(16).padStart(2, '0')).join('')
}

/** Compares two secrets without stopping at the first different character.
    Both are hashed first, so their lengths do not show either. */
async function sameSecret(a, b) {
  const [x, y] = await Promise.all([sha256Hex(a), sha256Hex(b)])
  let diff = 0
  for (let i = 0; i < x.length; i++) diff |= x.charCodeAt(i) ^ y.charCodeAt(i)
  return diff === 0
}

/** The value after "Bearer " in the Authorization header, or ''. */
function bearer(request) {
  const match = /^Bearer\s+(\S+)$/i.exec(request.headers.get('Authorization') ?? '')
  return match ? match[1] : ''
}

/** Reads a JSON body, giving up as soon as it is larger than `maxBytes`.
    Returns { value } or { response } (the error to send back). */
async function readJson(request, maxBytes) {
  const tooLarge = {
    response: json(413, { error: 'too_large', message: 'The request is too large.' }),
  }
  if (Number(request.headers.get('Content-Length') ?? 0) > maxBytes) return tooLarge
  if (!request.body) return { response: invalid('The request has no body.') }

  const reader = request.body.getReader()
  const chunks = []
  let size = 0
  for (;;) {
    const { done, value } = await reader.read()
    if (done) break
    size += value.byteLength
    if (size > maxBytes) {
      await reader.cancel()
      return tooLarge
    }
    chunks.push(value)
  }
  const bytes = new Uint8Array(size)
  let offset = 0
  for (const chunk of chunks) {
    bytes.set(chunk, offset)
    offset += chunk.byteLength
  }
  try {
    return { value: JSON.parse(new TextDecoder().decode(bytes)) }
  } catch {
    return { response: invalid('The request is not valid JSON.') }
  }
}

// ─── Storage ───

const SCHEMA = [
  `CREATE TABLE IF NOT EXISTS cha_requests (
     uid TEXT PRIMARY KEY,
     doc TEXT NOT NULL,
     closed INTEGER NOT NULL DEFAULT 0,
     closes_at TEXT,
     updated_at TEXT NOT NULL
   )`,
  `CREATE TABLE IF NOT EXISTS cha_recipients (
     token_hash TEXT PRIMARY KEY,
     uid TEXT NOT NULL,
     vendor_name TEXT NOT NULL,
     revoked INTEGER NOT NULL DEFAULT 0,
     created_at TEXT NOT NULL
   )`,
  `CREATE INDEX IF NOT EXISTS cha_recipients_uid ON cha_recipients (uid)`,
  `CREATE TABLE IF NOT EXISTS cha_submissions (
     id INTEGER PRIMARY KEY AUTOINCREMENT,
     uid TEXT NOT NULL,
     token_hash TEXT NOT NULL,
     received_at TEXT NOT NULL,
     payload TEXT NOT NULL
   )`,
  `CREATE INDEX IF NOT EXISTS cha_submissions_uid ON cha_submissions (uid)`,
  `CREATE INDEX IF NOT EXISTS cha_submissions_token ON cha_submissions (token_hash)`,
]

// The tables are created by the Worker itself the first time it needs them, so
// there is no migration to run. Remembered per running copy of the Worker.
let schemaReady = null

function ensureSchema(db) {
  if (!schemaReady) {
    schemaReady = db.batch(SCHEMA.map((sql) => db.prepare(sql))).catch((error) => {
      schemaReady = null
      throw error
    })
  }
  return schemaReady
}

// ─── Small validators ───

const isObject = (v) => typeof v === 'object' && v !== null && !Array.isArray(v)

/** A trimmed string cut to `max` characters; null / undefined become ''. */
function text(value, max, what) {
  if (value === null || value === undefined) return ''
  if (typeof value !== 'string') throw new Invalid(`${what} must be text.`)
  return value.trim().slice(0, max)
}

/** The same, but null when empty. */
const textOrNull = (value, max, what) => text(value, max, what) || null

function numberIn(value, what, { min, max, above }) {
  if (typeof value !== 'number' || !Number.isFinite(value)) throw new Invalid(`${what} must be a number.`)
  if (above !== undefined && value <= above) throw new Invalid(`${what} must be more than ${above}.`)
  if (min !== undefined && value < min) throw new Invalid(`${what} cannot be less than ${min}.`)
  if (value > max) throw new Invalid(`${what} is too large.`)
  return value
}

function list(value, max, what) {
  if (value === null || value === undefined) return []
  if (!Array.isArray(value)) throw new Invalid(`${what} must be a list.`)
  if (value.length > max) throw new Invalid(`${what}: at most ${max} are allowed.`)
  return value
}

function oneOf(value, allowed, fallback, what) {
  if (value === null || value === undefined || value === '') return fallback
  if (!allowed.includes(value)) throw new Invalid(`${what} must be ${allowed.join(' or ')}.`)
  return value
}

/** A real calendar date written YYYY-MM-DD, or null. */
function dateOrNull(value, what) {
  if (value === null || value === undefined || value === '') return null
  const ok =
    typeof value === 'string' &&
    YMD.test(value) &&
    new Date(`${value}T00:00:00Z`).toISOString().slice(0, 10) === value
  if (!ok) throw new Invalid(`${what} must be a date written as YYYY-MM-DD.`)
  return value
}

function tokenHash(value, what) {
  const hash = typeof value === 'string' ? value.trim().toLowerCase() : ''
  if (!HASH.test(hash)) throw new Invalid(`${what} must be a SHA-256 hash (64 hex characters).`)
  return hash
}

// ─── The CRM's side: /api/cha-portal/* ───

/** Checks and tidies the body of PUT /api/cha-portal/requests/{uid}. */
function parseRequest(body) {
  if (!isObject(body)) throw new Invalid('The request must be a JSON object.')

  const reqNo = text(body.reqNo, 80, 'reqNo')
  if (!reqNo) throw new Invalid('reqNo is required.')

  const contact = body.contact === null || body.contact === undefined ? {} : body.contact
  if (!isObject(contact)) throw new Invalid('contact must be an object.')

  let closesAt = null
  if (body.closesAt !== null && body.closesAt !== undefined && body.closesAt !== '') {
    const time = typeof body.closesAt === 'string' ? Date.parse(body.closesAt) : NaN
    if (Number.isNaN(time)) throw new Invalid('closesAt must be an ISO timestamp.')
    closesAt = new Date(time).toISOString()
  }
  if (body.closed !== undefined && body.closed !== null && typeof body.closed !== 'boolean') {
    throw new Invalid('closed must be true or false.')
  }

  const sections = list(body.sections, 20, 'sections').map((section, s) => {
    if (!isObject(section)) throw new Invalid(`sections[${s}] must be an object.`)
    return {
      title: textOrNull(section.title, 200, `sections[${s}].title`),
      rows: list(section.rows, 40, `sections[${s}].rows`).map((row, r) => {
        if (!isObject(row)) throw new Invalid(`sections[${s}].rows[${r}] must be an object.`)
        return {
          label: text(row.label, 120, `sections[${s}].rows[${r}].label`),
          value: text(row.value, 2000, `sections[${s}].rows[${r}].value`),
        }
      }),
    }
  })

  const seenKeys = new Set()
  const charges = list(body.charges, 40, 'charges').map((charge, c) => {
    if (!isObject(charge)) throw new Invalid(`charges[${c}] must be an object.`)
    if (typeof charge.key !== 'string' || !CHARGE_KEY.test(charge.key)) {
      throw new Invalid(`charges[${c}].key must be 1-60 letters, digits, "_", "." or "-".`)
    }
    if (seenKeys.has(charge.key)) throw new Invalid(`charges: the key "${charge.key}" is used twice.`)
    seenKeys.add(charge.key)
    const label = text(charge.label, 80, `charges[${c}].label`)
    if (!label) throw new Invalid(`charges[${c}].label is required.`)
    return {
      key: charge.key,
      label,
      basis: oneOf(charge.basis, BASES, 'FLAT', `charges[${c}].basis`),
      currency: oneOf(charge.currency, CURRENCIES, 'INR', `charges[${c}].currency`),
    }
  })

  const recipients = list(body.recipients, 50, 'recipients').map((recipient, i) => {
    if (!isObject(recipient)) throw new Invalid(`recipients[${i}] must be an object.`)
    const vendorName = text(recipient.vendorName, 200, `recipients[${i}].vendorName`)
    if (!vendorName) throw new Invalid(`recipients[${i}].vendorName is required.`)
    return { tokenHash: tokenHash(recipient.tokenHash, `recipients[${i}].tokenHash`), vendorName }
  })
  const revoke = list(body.revoke, 50, 'revoke').map((hash, i) => tokenHash(hash, `revoke[${i}]`))

  return {
    // What the quote page is shown. `closed` and `closesAt` are kept beside it.
    doc: {
      reqNo,
      title: textOrNull(body.title, 300, 'title'),
      company: textOrNull(body.company, 200, 'company'),
      contact: {
        name: textOrNull(contact.name, 120, 'contact.name'),
        email: textOrNull(contact.email, 200, 'contact.email'),
      },
      message: textOrNull(body.message, 4000, 'message'),
      replyBy: dateOrNull(body.replyBy, 'replyBy'),
      sections,
      charges,
      weightHintKg:
        body.weightHintKg === null || body.weightHintKg === undefined
          ? null
          : numberIn(body.weightHintKg, 'weightHintKg', { above: 0, max: 1e6 }),
      gstPercent:
        body.gstPercent === null || body.gstPercent === undefined
          ? null
          : numberIn(body.gstPercent, 'gstPercent', { min: 0, max: 100 }),
    },
    closed: body.closed === true,
    closesAt,
    recipients,
    // A link named in both lists ends up revoked
    revoke,
  }
}

async function putRequest(request, db, uid) {
  const read = await readJson(request, MAX_REQUEST_BYTES)
  if (read.response) return read.response
  const parsed = parseRequest(read.value)

  // A link belongs to one request for good: the same token must never open another
  for (const recipient of parsed.recipients) {
    const filed = await db
      .prepare('SELECT uid FROM cha_recipients WHERE token_hash = ?')
      .bind(recipient.tokenHash)
      .first()
    if (filed && filed.uid !== uid) {
      return json(409, {
        error: 'conflict',
        message: `The link for ${recipient.vendorName} is already filed under another request.`,
      })
    }
  }

  const now = new Date().toISOString()
  // One batch is one transaction: the request and its links change together
  await db.batch([
    db
      .prepare(
        `INSERT INTO cha_requests (uid, doc, closed, closes_at, updated_at) VALUES (?, ?, ?, ?, ?)
         ON CONFLICT (uid) DO UPDATE SET
           doc = excluded.doc, closed = excluded.closed,
           closes_at = excluded.closes_at, updated_at = excluded.updated_at`
      )
      .bind(uid, JSON.stringify(parsed.doc), parsed.closed ? 1 : 0, parsed.closesAt, now),
    ...parsed.recipients.map((recipient) =>
      db
        .prepare(
          `INSERT INTO cha_recipients (token_hash, uid, vendor_name, revoked, created_at)
           VALUES (?, ?, ?, 0, ?)
           ON CONFLICT (token_hash) DO UPDATE SET vendor_name = excluded.vendor_name, revoked = 0
           WHERE cha_recipients.uid = excluded.uid`
        )
        .bind(recipient.tokenHash, uid, recipient.vendorName, now)
    ),
    ...parsed.revoke.map((hash) =>
      db.prepare('UPDATE cha_recipients SET revoked = 1 WHERE token_hash = ? AND uid = ?').bind(hash, uid)
    ),
  ])

  const active = await db
    .prepare('SELECT COUNT(*) AS n FROM cha_recipients WHERE uid = ? AND revoked = 0')
    .bind(uid)
    .first()
  return json(200, { ok: true, recipients: active?.n ?? 0 })
}

async function deleteRequest(db, uid) {
  await db.batch([
    db.prepare('DELETE FROM cha_submissions WHERE uid = ?').bind(uid),
    db.prepare('DELETE FROM cha_recipients WHERE uid = ?').bind(uid),
    db.prepare('DELETE FROM cha_requests WHERE uid = ?').bind(uid),
  ])
  return json(200, { ok: true })
}

/** The quotations received after the one the CRM read last. Ids only ever go
    up (AUTOINCREMENT never reuses one), so "after" is a safe bookmark. */
async function listSubmissions(url, db) {
  const wholeNumber = (name, fallback) => {
    const raw = url.searchParams.get(name)
    if (raw === null || raw === '') return fallback
    if (!/^\d{1,15}$/.test(raw)) throw new Invalid(`${name} must be a whole number.`)
    return Number(raw)
  }
  const after = wholeNumber('after', 0)
  const limit = Math.min(Math.max(wholeNumber('limit', 100), 1), 200)

  const { results } = await db
    .prepare(
      `SELECT id, uid, token_hash, received_at, payload FROM cha_submissions
       WHERE id > ? ORDER BY id ASC LIMIT ?`
    )
    .bind(after, limit)
    .all()
  const submissions = results.map((row) => ({
    id: row.id,
    uid: row.uid,
    tokenHash: row.token_hash,
    receivedAt: row.received_at,
    payload: JSON.parse(row.payload),
  }))
  return json(200, { submissions, last: submissions.length ? submissions[submissions.length - 1].id : after })
}

async function handlePortal(request, env, url, path) {
  if (!env.CHA_PORTAL_KEY || !env.CHA_DB) return json(503, { error: 'not_configured' })
  if (!(await sameSecret(bearer(request), env.CHA_PORTAL_KEY))) return json(401, { error: 'unauthorized' })

  const db = env.CHA_DB
  const method = request.method

  if (path === '/api/cha-portal/health') {
    return method === 'GET' ? json(200, { ok: true, version: 1 }) : wrongMethod()
  }
  if (path === '/api/cha-portal/submissions') {
    if (method !== 'GET') return wrongMethod()
    await ensureSchema(db)
    return listSubmissions(url, db)
  }
  const prefix = '/api/cha-portal/requests/'
  if (path.startsWith(prefix)) {
    const uid = path.slice(prefix.length)
    if (uid.includes('/')) return notFound()
    if (!UID.test(uid)) return invalid('The request id must be 1-80 letters, digits, "_" or "-".')
    if (method !== 'PUT' && method !== 'DELETE') return wrongMethod()
    await ensureSchema(db)
    return method === 'PUT' ? putRequest(request, db, uid) : deleteRequest(db, uid)
  }
  return notFound()
}

// ─── The quote page's side: /api/cha-quote ───

/** The request a link token opens, or null. An unknown token, a revoked link
    and no token at all look exactly the same from outside. */
async function findByToken(request, db) {
  const token = bearer(request)
  if (!token || token.length > 200) return null
  const row = await db
    .prepare(
      `SELECT r.token_hash, r.uid, r.vendor_name, q.doc, q.closed, q.closes_at
       FROM cha_recipients r JOIN cha_requests q ON q.uid = r.uid
       WHERE r.token_hash = ? AND r.revoked = 0`
    )
    .bind(await sha256Hex(token))
    .first()
  if (!row) return null
  return {
    tokenHash: row.token_hash,
    uid: row.uid,
    vendorName: row.vendor_name,
    doc: JSON.parse(row.doc),
    closed: row.closed === 1 || (row.closes_at !== null && Date.parse(row.closes_at) <= Date.now()),
  }
}

async function getQuoteRequest(db, link) {
  const sent = await db
    .prepare(
      `SELECT received_at, payload, (SELECT COUNT(*) FROM cha_submissions WHERE token_hash = ?1) AS n
       FROM cha_submissions WHERE token_hash = ?1 ORDER BY id DESC LIMIT 1`
    )
    .bind(link.tokenHash)
    .first()
  // The page opens on what this link last sent, so the CHA can see it and
  // change it. Only ever this link's own quotation, never another CHA's.
  return json(200, {
    ...link.doc,
    closed: link.closed,
    vendorName: link.vendorName,
    submitted: sent ? { count: sent.n, lastAt: sent.received_at, quote: JSON.parse(sent.payload) } : null,
  })
}

/** Checks and tidies a submitted quotation against the request it answers. */
function parseSubmission(body, doc) {
  if (!isObject(body)) throw new Invalid('The quotation must be a JSON object.')

  const submitter = body.submitter === null || body.submitter === undefined ? {} : body.submitter
  if (!isObject(submitter)) throw new Invalid('Please enter your name.')
  const name = text(submitter.name, 120, 'Your name')
  if (!name) throw new Invalid('Please enter your name.')
  const email = text(submitter.email, 200, 'Your email')
  if (email && !EMAIL.test(email)) throw new Invalid('Please enter a valid email address, or leave it blank.')

  if (!Array.isArray(body.lines) || body.lines.length < 1) {
    throw new Invalid('Please enter the amount for at least one charge.')
  }
  if (body.lines.length > 40) throw new Invalid('A quotation can have at most 40 charges.')

  const asked = new Map(doc.charges.map((charge) => [charge.key, charge]))
  const used = new Set()
  const lines = body.lines.map((line, i) => {
    const what = `Charge ${i + 1}`
    if (!isObject(line)) throw new Invalid(`${what} is not filled in properly.`)

    let charge = null
    let label
    if (line.key === null || line.key === undefined) {
      // A charge the CHA added itself
      label = text(line.label, 200, `${what}: its name`)
      if (!label) throw new Invalid(`${what}: please give the charge a name.`)
      if (label.length > 80) throw new Invalid(`${what}: the name can be at most 80 characters.`)
    } else {
      charge = typeof line.key === 'string' ? asked.get(line.key) : undefined
      if (!charge) throw new Invalid(`${what} is not one of the charges asked for in this request.`)
      if (used.has(charge.key)) throw new Invalid(`"${charge.label}" is entered twice.`)
      used.add(charge.key)
      label = charge.label
    }
    return {
      key: charge ? charge.key : null,
      label,
      amount: numberIn(line.amount, `${label}: the amount`, { min: 0, max: 1e9 }),
      currency: oneOf(line.currency, CURRENCIES, charge ? charge.currency : 'INR', `${label}: the currency`),
      basis: oneOf(line.basis, BASES, charge ? charge.basis : 'FLAT', `${label}: the basis`),
      note: text(line.note, 200, `${label}: the note`),
    }
  })
  if (!lines.some((line) => line.amount > 0)) {
    throw new Invalid('Please enter the amount for at least one charge.')
  }

  const given = (value) => value !== null && value !== undefined && value !== ''
  let chargeableWeightKg = null
  if (given(body.chargeableWeightKg)) {
    chargeableWeightKg = numberIn(body.chargeableWeightKg, 'The chargeable weight', { above: 0, max: 1e6 })
  } else if (lines.some((line) => line.basis === 'PER_KG')) {
    throw new Invalid('Please enter the chargeable weight: a charge is quoted per kg.')
  }
  let usdRate = null
  if (given(body.usdRate)) {
    usdRate = numberIn(body.usdRate, 'The exchange rate', { above: 0, max: 10000 })
  } else if (lines.some((line) => line.currency === 'USD')) {
    throw new Invalid('Please enter the exchange rate (Rs per USD): a charge is quoted in USD.')
  }

  return {
    submitter: { name, email, phone: text(submitter.phone, 40, 'Your phone') },
    chargeableWeightKg,
    usdRate,
    gstPercent: given(body.gstPercent)
      ? numberIn(body.gstPercent, 'GST %', { min: 0, max: 100 })
      : (doc.gstPercent ?? DEFAULT_GST_PERCENT),
    lines,
    carrier: text(body.carrier, 120, 'Airline / carrier'),
    transitTime: text(body.transitTime, 120, 'Transit time'),
    validUntil: dateOrNull(body.validUntil, 'Quote valid until'),
    remarks: text(body.remarks, 2000, 'Remarks'),
  }
}

async function postQuote(request, db, link) {
  if (link.closed) return json(409, { error: 'closed' })

  const sent = await db
    .prepare('SELECT COUNT(*) AS n FROM cha_submissions WHERE token_hash = ?')
    .bind(link.tokenHash)
    .first()
  if ((sent?.n ?? 0) >= MAX_SUBMISSIONS_PER_LINK) return json(429, { error: 'too_many' })

  const read = await readJson(request, MAX_SUBMISSION_BYTES)
  if (read.response) return read.response
  const payload = parseSubmission(read.value, link.doc)

  const receivedAt = new Date().toISOString()
  await db
    .prepare('INSERT INTO cha_submissions (uid, token_hash, received_at, payload) VALUES (?, ?, ?, ?)')
    .bind(link.uid, link.tokenHash, receivedAt, JSON.stringify(payload))
    .run()
  return json(201, { ok: true, receivedAt })
}

async function handleQuote(request, env) {
  if (request.method !== 'GET' && request.method !== 'POST') return wrongMethod()
  if (!env.CHA_DB) return json(503, { error: 'unavailable' })
  await ensureSchema(env.CHA_DB)

  const link = await findByToken(request, env.CHA_DB)
  if (!link) return notFound()
  return request.method === 'GET' ? getQuoteRequest(env.CHA_DB, link) : postQuote(request, env.CHA_DB, link)
}

/** Answers every request under /api/. */
export async function handleApi(request, env) {
  const url = new URL(request.url)
  // "/api/cha-quote/" is the same route as "/api/cha-quote"
  const path = url.pathname.length > 1 ? url.pathname.replace(/\/+$/, '') : url.pathname
  try {
    if (path === '/api/cha-portal' || path.startsWith('/api/cha-portal/')) {
      return await handlePortal(request, env, url, path)
    }
    if (path === '/api/cha-quote') return await handleQuote(request, env)
    return notFound()
  } catch (error) {
    if (error instanceof Invalid) return invalid(error.message)
    console.error('CHA quote API failed:', error)
    return json(500, { error: 'server_error' })
  }
}
