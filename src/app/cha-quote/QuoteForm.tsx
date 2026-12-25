'use client'

import { useCallback, useEffect, useRef, useState } from 'react'
import { AlertCircle, CheckCircle, Info, Plus, Send, Trash2 } from 'lucide-react'
import { Container } from '@/components/ui/Container'
import { CONTACT } from '@/lib/constants'

/*
 * The freight quotation form a clearing agent (CHA) fills in.
 *
 * Our email carries a link like /cha-quote/#<token>. The token is after the
 * "#", so the browser never sends it as part of a page address; this page reads
 * it and passes it to /api/cha-quote (worker/cha-quote.js), which returns the
 * request to quote for and later takes the quotation.
 */

type Basis = 'FLAT' | 'PER_KG'
type Currency = 'INR' | 'USD'

interface Charge {
  key: string
  label: string
  basis: Basis
  currency: Currency
}

interface QuoteRequest {
  reqNo: string
  title: string | null
  company: string | null
  contact: { name: string | null; email: string | null } | null
  message: string | null
  replyBy: string | null
  closed: boolean
  vendorName: string
  sections: { title: string | null; rows: { label: string; value: string }[] }[]
  charges: Charge[]
  weightHintKg: number | null
  gstPercent: number | null
  submitted: { count: number; lastAt: string } | null
}

/** One line of the charges table. `key` is null for a charge the CHA added. */
interface Row {
  id: number
  key: string | null
  label: string
  amount: string
  currency: Currency
  basis: Basis
  note: string
}

type View = 'loading' | 'invalid' | 'error' | 'ready' | 'sent'

const DEFAULT_GST_PERCENT = 18
const EMAIL = /^[^\s@]+@[^\s@]+\.[^\s@]+$/

/** What was typed in a number box: null when blank, NaN when not a number. */
const typed = (value: string) => (value.trim() === '' ? null : Number(value))

/** Rounded to the paisa. */
const toPaise = (n: number) => Math.round((n + Number.EPSILON) * 100) / 100

/** 19510 -> "19,510.00" (Indian digit grouping) */
const rupees = (n: number) =>
  n.toLocaleString('en-IN', { minimumFractionDigits: 2, maximumFractionDigits: 2 })

/** 18 -> "18", 2.5 -> "2.5" */
const plain = (n: number) => String(Number(n.toFixed(2)))

/** "2026-12-31" -> "31 Dec 2026", without the visitor's time zone moving the day */
function formatDay(ymd: string) {
  const [y, m, d] = ymd.split('-').map(Number)
  if (!y || !m || !d) return ymd
  return new Date(Date.UTC(y, m - 1, d)).toLocaleDateString('en-IN', {
    day: '2-digit',
    month: 'short',
    year: 'numeric',
    timeZone: 'UTC',
  })
}

const formatMoment = (iso: string) =>
  new Date(iso).toLocaleString('en-IN', { dateStyle: 'medium', timeStyle: 'short' })

/** The token after "#" in the address, or ''. */
function tokenFromAddress() {
  const raw = window.location.hash.replace(/^#/, '')
  try {
    return decodeURIComponent(raw).trim()
  } catch {
    return raw.trim()
  }
}

const inputClass =
  'w-full rounded-lg border border-gray-300 bg-white px-3 py-2.5 text-sm text-gray-900 placeholder-gray-400 transition-colors focus:border-brand-500 focus:outline-none focus:ring-2 focus:ring-brand-500/20 aria-[invalid=true]:border-red-500'
const labelClass = 'block text-sm font-medium text-gray-700 mb-1.5'
const errorClass = 'mt-1 text-xs text-red-600'
const cardClass = 'rounded-2xl border border-gray-200 bg-white p-5 shadow-sm sm:p-8'

export function QuoteForm() {
  const [view, setView] = useState<View>('loading')
  const [request, setRequest] = useState<QuoteRequest | null>(null)
  const tokenRef = useRef('')
  const nextRowId = useRef(1)

  // The form
  const [rows, setRows] = useState<Row[]>([])
  const [weight, setWeight] = useState('')
  const [usdRate, setUsdRate] = useState('')
  const [gst, setGst] = useState(String(DEFAULT_GST_PERCENT))
  const [carrier, setCarrier] = useState('')
  const [transitTime, setTransitTime] = useState('')
  const [validUntil, setValidUntil] = useState('')
  const [remarks, setRemarks] = useState('')
  const [name, setName] = useState('')
  const [email, setEmail] = useState('')
  const [phone, setPhone] = useState('')

  const [errors, setErrors] = useState<Record<string, string>>({})
  const [formError, setFormError] = useState('')
  const [sending, setSending] = useState(false)
  const [receivedAt, setReceivedAt] = useState('')

  const load = useCallback(async () => {
    const token = tokenFromAddress()
    tokenRef.current = token
    // Forget the request a previous link opened, so nothing of it stays on screen
    setRequest(null)
    if (!token) {
      setView('invalid')
      return
    }
    setView('loading')
    try {
      const res = await fetch('/api/cha-quote', {
        headers: { Authorization: `Bearer ${token}`, Accept: 'application/json' },
        cache: 'no-store',
      })
      if (res.status === 404) {
        setView('invalid')
        return
      }
      if (!res.ok) {
        setView('error')
        return
      }
      const data = (await res.json()) as QuoteRequest
      setRequest(data)
      // One row per charge we asked for, in our order, ready to fill in
      setRows(
        data.charges.map((charge) => ({
          id: nextRowId.current++,
          key: charge.key,
          label: charge.label,
          amount: '',
          currency: charge.currency,
          basis: charge.basis,
          note: '',
        }))
      )
      setWeight(data.weightHintKg ? String(data.weightHintKg) : '')
      setGst(plain(data.gstPercent ?? DEFAULT_GST_PERCENT))
      setView('ready')
    } catch {
      setView('error')
    }
  }, [])

  useEffect(() => {
    // Loads once the page is in the browser, and again if the link is changed by hand
    load()
    window.addEventListener('hashchange', load)
    return () => window.removeEventListener('hashchange', load)
  }, [load])

  // ─── The arithmetic (the CRM works the totals out again from what is sent) ───

  const weightKg = typed(weight)
  const rate = typed(usdRate)
  const gstPercent = typed(gst)

  /** Rows with something typed in the amount box: the ones that are sent. */
  const filled = rows.filter((row) => row.amount.trim() !== '')
  const needsWeight = filled.some((row) => row.basis === 'PER_KG')
  const needsRate = filled.some((row) => row.currency === 'USD')

  /** A row's value in rupees, or null while something it depends on is missing. */
  const rowRupees = (row: Row) => {
    const amount = typed(row.amount)
    if (amount === null || Number.isNaN(amount) || amount < 0) return null
    let value = amount
    if (row.basis === 'PER_KG') {
      if (weightKg === null || Number.isNaN(weightKg) || weightKg <= 0) return null
      value *= weightKg
    }
    if (row.currency === 'USD') {
      if (rate === null || Number.isNaN(rate) || rate <= 0) return null
      value *= rate
    }
    return toPaise(value)
  }

  const values = filled.map(rowRupees)
  const total = toPaise(values.reduce<number>((sum, v) => sum + (v ?? 0), 0))
  // What still has to be typed before every filled row can be counted
  const missingWeight = needsWeight && !(weightKg !== null && weightKg > 0)
  const missingRate = needsRate && !(rate !== null && rate > 0)
  const gstOk = gstPercent !== null && !Number.isNaN(gstPercent) && gstPercent >= 0 && gstPercent <= 100
  const gstAmount = gstOk ? toPaise((total * gstPercent) / 100) : 0

  // ─── Editing ───

  const updateRow = (id: number, change: Partial<Row>) =>
    setRows((current) => current.map((row) => (row.id === id ? { ...row, ...change } : row)))

  const addRow = () =>
    setRows((current) => [
      ...current,
      { id: nextRowId.current++, key: null, label: '', amount: '', currency: 'INR', basis: 'FLAT', note: '' },
    ])

  const removeRow = (id: number) => setRows((current) => current.filter((row) => row.id !== id))

  // ─── Sending ───

  function check() {
    const found: Record<string, string> = {}
    if (!name.trim()) found.name = 'Please enter your name'
    if (email.trim() && !EMAIL.test(email.trim())) found.email = 'Enter a valid email, or leave it blank'

    for (const row of filled) {
      const amount = typed(row.amount)
      if (amount === null || Number.isNaN(amount) || amount < 0) found[`amount-${row.id}`] = 'Enter an amount of 0 or more'
      else if (amount > 1e9) found[`amount-${row.id}`] = 'This amount is too large'
      if (row.key === null && !row.label.trim()) found[`label-${row.id}`] = 'Give this charge a name'
    }
    if (!filled.some((row) => (typed(row.amount) ?? 0) > 0)) {
      found.lines = 'Enter the amount for at least one charge'
    }
    if (needsWeight && (weightKg === null || Number.isNaN(weightKg) || weightKg <= 0)) {
      found.weight = 'Needed because a charge is quoted per kg'
    } else if (weightKg !== null && (Number.isNaN(weightKg) || weightKg <= 0 || weightKg > 1e6)) {
      found.weight = 'Enter a weight above 0, or leave it blank'
    }
    if (needsRate && (rate === null || Number.isNaN(rate) || rate <= 0 || rate > 10000)) {
      found.rate = 'Needed because a charge is quoted in USD'
    }
    if (gstPercent !== null && !gstOk) found.gst = 'Enter a GST % between 0 and 100'
    return found
  }

  async function submit(event: React.FormEvent) {
    event.preventDefault()
    if (sending) return
    setFormError('')
    const found = check()
    setErrors(found)
    if (Object.keys(found).length > 0) {
      setFormError('Please correct the fields marked in red above.')
      // Take the visitor to the first field that needs attention
      setTimeout(() => document.querySelector<HTMLElement>('[aria-invalid="true"]')?.focus(), 0)
      return
    }

    setSending(true)
    try {
      const res = await fetch('/api/cha-quote', {
        method: 'POST',
        headers: {
          Authorization: `Bearer ${tokenRef.current}`,
          'Content-Type': 'application/json',
          Accept: 'application/json',
        },
        body: JSON.stringify({
          submitter: { name: name.trim(), email: email.trim(), phone: phone.trim() },
          chargeableWeightKg: weightKg,
          usdRate: needsRate ? rate : null,
          gstPercent,
          // Rows left blank are not sent
          lines: filled.map((row) => ({
            key: row.key,
            label: row.label.trim(),
            amount: Number(row.amount),
            currency: row.currency,
            basis: row.basis,
            note: row.note.trim(),
          })),
          carrier: carrier.trim(),
          transitTime: transitTime.trim(),
          validUntil: validUntil || null,
          remarks: remarks.trim(),
        }),
      })
      const answer = (await res.json().catch(() => ({}))) as { receivedAt?: string; message?: string }

      if (res.status === 201) {
        const at = answer.receivedAt ?? new Date().toISOString()
        setReceivedAt(at)
        setRequest((current) =>
          current ? { ...current, submitted: { count: (current.submitted?.count ?? 0) + 1, lastAt: at } } : current
        )
        setView('sent')
        window.scrollTo({ top: 0, behavior: 'instant' })
      } else if (res.status === 404) {
        setView('invalid')
      } else if (res.status === 409) {
        setRequest((current) => (current ? { ...current, closed: true } : current))
        window.scrollTo({ top: 0, behavior: 'instant' })
      } else if (res.status === 429) {
        setFormError('This link has been used too many times. Please contact us and we will send you a new one.')
      } else if (res.status === 400 && answer.message) {
        setFormError(answer.message)
      } else {
        setFormError('We could not save your quotation just now. Please try again in a minute.')
      }
    } catch {
      setFormError('We could not reach the server. Please check your connection and try again.')
    } finally {
      setSending(false)
    }
  }

  const contactEmail = request?.contact?.email || CONTACT.email
  const company = request?.company || 'Hema Pharmaceuticals Pvt. Ltd.'

  return (
    <main>
      {/* ─── Heading ─── */}
      <section className="gradient-hero pt-32 pb-12">
        <Container size="lg">
          <p className="text-sm font-semibold tracking-widest text-white/75 uppercase">{company}</p>
          <h1 className="mt-2 text-3xl font-extrabold tracking-tight text-white md:text-4xl">
            Freight quotation request
          </h1>
          {request && (
            <p className="mt-3 text-base text-white/85">
              Request no. <span className="font-semibold text-white">{request.reqNo}</span>
              {request.title ? <span> · {request.title}</span> : null}
            </p>
          )}
        </Container>
      </section>

      <section className="bg-gray-50 py-10 md:py-14">
        <Container size="lg">
          <noscript>
            <p className={cardClass}>This page needs JavaScript. Please switch it on, or reply to our email instead.</p>
          </noscript>

          {view === 'loading' && (
            <div className="flex flex-col items-center gap-4 py-20 text-gray-500" role="status">
              <div className="h-10 w-10 animate-spin rounded-full border-4 border-brand-200 border-t-brand-500" />
              <p className="text-sm">Loading the request…</p>
            </div>
          )}

          {view === 'invalid' && (
            <Notice
              tone="red"
              title="This link is not valid"
              text={
                <>
                  Please use the link from our email, or contact us at{' '}
                  <a href={`mailto:${CONTACT.email}`} className="font-medium text-brand-600 hover:underline">
                    {CONTACT.email}
                  </a>
                  .
                </>
              }
            />
          )}

          {view === 'error' && (
            <Notice
              tone="red"
              title="We could not load the request"
              text="Please check your connection and try again."
              action={
                <button
                  type="button"
                  onClick={load}
                  className="rounded-full bg-brand-500 px-6 py-2 text-sm font-semibold text-white transition-colors hover:bg-brand-600"
                >
                  Try again
                </button>
              }
            />
          )}

          {view === 'sent' && request && (
            <div className={`${cardClass} flex flex-col items-center py-12 text-center`} role="status">
              <CheckCircle className="mb-4 h-16 w-16 text-green-500" />
              <h2 className="text-2xl font-bold text-gray-900">
                Thank you — your quotation has reached Hema Pharmaceuticals
              </h2>
              <p className="mt-3 max-w-xl text-gray-600">
                We received it on {formatMoment(receivedAt)} for request {request.reqNo}. If anything changes, you can
                send a revised quotation from the same link; it replaces this one.
              </p>
              <button
                type="button"
                onClick={() => setView('ready')}
                className="mt-6 rounded-full border-2 border-brand-500 px-6 py-2 text-sm font-semibold text-brand-600 transition-colors hover:bg-brand-50"
              >
                Send a revised quotation
              </button>
            </div>
          )}

          {view === 'ready' && request && (
            <div className="space-y-6">
              {/* ─── Who it is for ─── */}
              <div className={cardClass}>
                <dl className="grid grid-cols-1 gap-x-8 gap-y-4 sm:grid-cols-2">
                  <Detail label="Quotation requested from" value={request.vendorName} />
                  <Detail label="Request no." value={request.reqNo} />
                  {request.replyBy && <Detail label="Please reply by" value={formatDay(request.replyBy)} />}
                  {request.contact?.name || request.contact?.email ? (
                    <div>
                      <dt className="text-xs font-semibold tracking-wide text-gray-500 uppercase">Your contact at Hema</dt>
                      <dd className="mt-1 text-sm font-medium break-words text-gray-900">
                        {request.contact?.name}
                        {request.contact?.name && request.contact?.email ? ' · ' : ''}
                        {request.contact?.email && (
                          <a href={`mailto:${request.contact.email}`} className="text-brand-600 hover:underline">
                            {request.contact.email}
                          </a>
                        )}
                      </dd>
                    </div>
                  ) : null}
                </dl>
                {request.message && (
                  <div className="mt-5 rounded-xl bg-brand-50 p-4">
                    <p className="text-xs font-semibold tracking-wide text-brand-800 uppercase">Message from Hema</p>
                    <p className="mt-1 text-sm whitespace-pre-line text-gray-800">{request.message}</p>
                  </div>
                )}
              </div>

              {/* ─── What is being shipped ─── */}
              {request.sections.some((section) => section.rows.length > 0) && (
                <div className={cardClass}>
                  <h2 className="text-xl font-bold text-gray-900">Shipment details</h2>
                  <div className="mt-4 space-y-6">
                    {request.sections.map((section, s) => (
                      <div key={s}>
                        {section.title && <h3 className="mb-2 text-sm font-semibold text-brand-700">{section.title}</h3>}
                        <table className="w-full text-sm">
                          <tbody className="divide-y divide-gray-100">
                            {section.rows.map((row, r) => (
                              <tr key={r} className="align-top">
                                <th scope="row" className="w-2/5 py-2 pr-4 text-left font-medium text-gray-500 sm:w-1/3">
                                  {row.label}
                                </th>
                                {/* Values may run over several lines; shown as text, never as HTML */}
                                <td className="py-2 font-medium break-words whitespace-pre-line text-gray-900">{row.value}</td>
                              </tr>
                            ))}
                          </tbody>
                        </table>
                      </div>
                    ))}
                  </div>
                </div>
              )}

              {request.closed ? (
                <Notice
                  tone="amber"
                  title="This request is closed"
                  text={
                    <>
                      We are no longer taking quotations for request {request.reqNo}. If you need to reach us, write to{' '}
                      <a href={`mailto:${contactEmail}`} className="font-medium text-brand-600 hover:underline">
                        {contactEmail}
                      </a>
                      .
                    </>
                  }
                />
              ) : (
                <form onSubmit={submit} noValidate className="space-y-6">
                  {request.submitted && (
                    <div className="flex items-start gap-3 rounded-xl border border-brand-200 bg-brand-50 p-4 text-sm text-gray-800">
                      <Info className="mt-0.5 h-4 w-4 shrink-0 text-brand-600" />
                      <p>
                        You sent a quotation on {formatMoment(request.submitted.lastAt)}. Sending again replaces it.
                      </p>
                    </div>
                  )}

                  {/* ─── Charges ─── */}
                  <div className={cardClass}>
                    <h2 className="text-xl font-bold text-gray-900">Your charges</h2>
                    <p className="mt-1 text-sm text-gray-500">
                      Fill in the charges that apply and leave the rest blank. Amounts are before GST.
                    </p>

                    <div className="mt-5 hidden gap-3 border-b border-gray-200 pb-2 text-xs font-semibold tracking-wide text-gray-500 uppercase md:grid md:grid-cols-[minmax(0,1.5fr)_8rem_5.5rem_6.5rem_minmax(0,1.2fr)_7.5rem]">
                      <span>Charge</span>
                      <span>Amount</span>
                      <span>Currency</span>
                      <span>Basis</span>
                      <span>Note</span>
                      <span className="text-right">Value (Rs)</span>
                    </div>

                    <div className="divide-y divide-gray-100">
                      {rows.map((row) => {
                        const value = rowRupees(row)
                        const title = row.label.trim() || 'Added charge'
                        return (
                          <div
                            key={row.id}
                            className="grid grid-cols-2 gap-3 py-4 md:grid-cols-[minmax(0,1.5fr)_8rem_5.5rem_6.5rem_minmax(0,1.2fr)_7.5rem] md:items-start md:py-3"
                          >
                            <div className="col-span-2 md:col-span-1">
                              {row.key !== null ? (
                                <p className="text-sm font-semibold text-gray-900 md:pt-2.5">{row.label}</p>
                              ) : (
                                <div className="flex items-start gap-2">
                                  <div className="min-w-0 flex-1">
                                    <input
                                      value={row.label}
                                      onChange={(e) => updateRow(row.id, { label: e.target.value })}
                                      maxLength={80}
                                      placeholder="Name of the charge"
                                      aria-label="Name of the charge"
                                      aria-invalid={!!errors[`label-${row.id}`]}
                                      className={inputClass}
                                    />
                                    {errors[`label-${row.id}`] && <p className={errorClass}>{errors[`label-${row.id}`]}</p>}
                                  </div>
                                  <button
                                    type="button"
                                    onClick={() => removeRow(row.id)}
                                    aria-label={`Remove ${title}`}
                                    className="mt-1 rounded-lg p-2 text-gray-400 transition-colors hover:bg-red-50 hover:text-red-600"
                                  >
                                    <Trash2 className="h-4 w-4" />
                                  </button>
                                </div>
                              )}
                            </div>

                            <div>
                              <input
                                type="number"
                                inputMode="decimal"
                                min="0"
                                step="any"
                                value={row.amount}
                                onChange={(e) => updateRow(row.id, { amount: e.target.value })}
                                placeholder="Amount"
                                aria-label={`${title}: amount`}
                                aria-invalid={!!errors[`amount-${row.id}`]}
                                className={inputClass}
                              />
                              {errors[`amount-${row.id}`] && <p className={errorClass}>{errors[`amount-${row.id}`]}</p>}
                            </div>

                            <select
                              value={row.currency}
                              onChange={(e) => updateRow(row.id, { currency: e.target.value as Currency })}
                              aria-label={`${title}: currency`}
                              className={inputClass}
                            >
                              <option value="INR">Rs</option>
                              <option value="USD">USD</option>
                            </select>

                            <select
                              value={row.basis}
                              onChange={(e) => updateRow(row.id, { basis: e.target.value as Basis })}
                              aria-label={`${title}: flat or per kg`}
                              className={inputClass}
                            >
                              <option value="FLAT">Flat</option>
                              <option value="PER_KG">Per kg</option>
                            </select>

                            <input
                              value={row.note}
                              onChange={(e) => updateRow(row.id, { note: e.target.value })}
                              maxLength={200}
                              placeholder="Note (optional)"
                              aria-label={`${title}: note`}
                              className={inputClass}
                            />

                            <p className="col-span-2 text-right text-sm font-semibold text-gray-900 md:col-span-1 md:pt-2.5">
                              <span className="font-normal text-gray-500 md:hidden">Value: </span>
                              {value === null ? '—' : `Rs ${rupees(value)}`}
                            </p>
                          </div>
                        )
                      })}
                    </div>

                    {errors.lines && (
                      <p className={`${errorClass} text-sm`} role="alert">
                        {errors.lines}
                      </p>
                    )}

                    <button
                      type="button"
                      onClick={addRow}
                      disabled={rows.length >= 40}
                      className="mt-4 inline-flex items-center gap-1.5 rounded-full border-2 border-brand-500 px-4 py-1.5 text-sm font-semibold text-brand-600 transition-colors hover:bg-brand-50 disabled:cursor-not-allowed disabled:opacity-50"
                    >
                      <Plus className="h-4 w-4" />
                      Add another charge
                    </button>

                    <div className="mt-6 grid grid-cols-1 gap-5 sm:grid-cols-3">
                      <div>
                        <label htmlFor="cha-weight" className={labelClass}>
                          Chargeable weight (kg){needsWeight ? ' *' : ''}
                        </label>
                        <input
                          id="cha-weight"
                          type="number"
                          inputMode="decimal"
                          min="0"
                          step="any"
                          value={weight}
                          onChange={(e) => setWeight(e.target.value)}
                          aria-invalid={!!errors.weight}
                          className={inputClass}
                        />
                        {errors.weight ? (
                          <p className={errorClass}>{errors.weight}</p>
                        ) : (
                          <p className="mt-1 text-xs text-gray-500">Used for charges quoted per kg</p>
                        )}
                      </div>

                      {needsRate && (
                        <div>
                          <label htmlFor="cha-rate" className={labelClass}>
                            Exchange rate (Rs per USD) *
                          </label>
                          <input
                            id="cha-rate"
                            type="number"
                            inputMode="decimal"
                            min="0"
                            step="any"
                            value={usdRate}
                            onChange={(e) => setUsdRate(e.target.value)}
                            aria-invalid={!!errors.rate}
                            className={inputClass}
                          />
                          {errors.rate ? (
                            <p className={errorClass}>{errors.rate}</p>
                          ) : (
                            <p className="mt-1 text-xs text-gray-500">Used for charges quoted in USD</p>
                          )}
                        </div>
                      )}

                      <div>
                        <label htmlFor="cha-gst" className={labelClass}>
                          GST % (extra)
                        </label>
                        <input
                          id="cha-gst"
                          type="number"
                          inputMode="decimal"
                          min="0"
                          max="100"
                          step="any"
                          value={gst}
                          onChange={(e) => setGst(e.target.value)}
                          aria-invalid={!!errors.gst}
                          className={inputClass}
                        />
                        {errors.gst && <p className={errorClass}>{errors.gst}</p>}
                      </div>
                    </div>

                    {/* ─── Live total ─── */}
                    <div className="mt-6 rounded-xl bg-brand-50 p-5" aria-live="polite">
                      <p className="text-lg font-bold text-gray-900">
                        Total approx. Rs {rupees(total)}
                        {gstOk && gstPercent > 0 ? (
                          <span className="font-semibold text-gray-700"> + GST {plain(gstPercent)}% extra</span>
                        ) : null}
                      </p>
                      {gstOk && gstPercent > 0 && (
                        <p className="mt-1 text-sm text-gray-600">
                          GST {plain(gstPercent)}%: Rs {rupees(gstAmount)} · Total with GST: Rs{' '}
                          {rupees(toPaise(total + gstAmount))}
                        </p>
                      )}
                      {(missingWeight || missingRate) && (
                        <p className="mt-1 text-sm text-amber-700">
                          Some charges are not in the total yet: enter the{' '}
                          {[missingWeight && 'chargeable weight', missingRate && 'exchange rate']
                            .filter(Boolean)
                            .join(' and the ')}{' '}
                          to include them.
                        </p>
                      )}
                    </div>
                  </div>

                  {/* ─── The rest of the quotation ─── */}
                  <div className={cardClass}>
                    <h2 className="text-xl font-bold text-gray-900">Shipment and validity</h2>
                    <div className="mt-5 grid grid-cols-1 gap-5 sm:grid-cols-3">
                      <div>
                        <label htmlFor="cha-carrier" className={labelClass}>
                          Airline / carrier
                        </label>
                        <input
                          id="cha-carrier"
                          value={carrier}
                          onChange={(e) => setCarrier(e.target.value)}
                          maxLength={120}
                          className={inputClass}
                        />
                      </div>
                      <div>
                        <label htmlFor="cha-transit" className={labelClass}>
                          Transit time
                        </label>
                        <input
                          id="cha-transit"
                          value={transitTime}
                          onChange={(e) => setTransitTime(e.target.value)}
                          maxLength={120}
                          placeholder="e.g. 3-4 days"
                          className={inputClass}
                        />
                      </div>
                      <div>
                        <label htmlFor="cha-valid" className={labelClass}>
                          Quote valid until
                        </label>
                        <input
                          id="cha-valid"
                          type="date"
                          value={validUntil}
                          onChange={(e) => setValidUntil(e.target.value)}
                          className={inputClass}
                        />
                      </div>
                    </div>
                    <div className="mt-5">
                      <label htmlFor="cha-remarks" className={labelClass}>
                        Remarks
                      </label>
                      <textarea
                        id="cha-remarks"
                        rows={3}
                        value={remarks}
                        onChange={(e) => setRemarks(e.target.value)}
                        maxLength={2000}
                        placeholder="Anything else we should know: routing, conditions, what is not included…"
                        className={`${inputClass} resize-none`}
                      />
                    </div>
                  </div>

                  <div className={cardClass}>
                    <h2 className="text-xl font-bold text-gray-900">Your details</h2>
                    <div className="mt-5 grid grid-cols-1 gap-5 sm:grid-cols-3">
                      <div>
                        <label htmlFor="cha-name" className={labelClass}>
                          Your name *
                        </label>
                        <input
                          id="cha-name"
                          value={name}
                          onChange={(e) => setName(e.target.value)}
                          maxLength={120}
                          autoComplete="name"
                          aria-invalid={!!errors.name}
                          className={inputClass}
                        />
                        {errors.name && <p className={errorClass}>{errors.name}</p>}
                      </div>
                      <div>
                        <label htmlFor="cha-email" className={labelClass}>
                          Email
                        </label>
                        <input
                          id="cha-email"
                          type="email"
                          value={email}
                          onChange={(e) => setEmail(e.target.value)}
                          maxLength={200}
                          autoComplete="email"
                          aria-invalid={!!errors.email}
                          className={inputClass}
                        />
                        {errors.email && <p className={errorClass}>{errors.email}</p>}
                      </div>
                      <div>
                        <label htmlFor="cha-phone" className={labelClass}>
                          Phone
                        </label>
                        <input
                          id="cha-phone"
                          type="tel"
                          value={phone}
                          onChange={(e) => setPhone(e.target.value)}
                          maxLength={40}
                          autoComplete="tel"
                          className={inputClass}
                        />
                      </div>
                    </div>

                    {formError && (
                      <div className="mt-5 flex items-start gap-2 rounded-lg bg-red-50 p-3 text-sm text-red-700" role="alert">
                        <AlertCircle className="mt-0.5 h-4 w-4 shrink-0" />
                        {formError}
                      </div>
                    )}

                    <button
                      type="submit"
                      disabled={sending}
                      className="mt-6 inline-flex w-full items-center justify-center gap-2 rounded-full bg-brand-500 px-6 py-3 text-base font-semibold text-white transition-all hover:bg-brand-600 active:scale-[0.98] disabled:cursor-not-allowed disabled:opacity-50 sm:w-auto sm:px-10"
                    >
                      {sending ? (
                        <span className="h-4 w-4 animate-spin rounded-full border-2 border-white border-t-transparent" />
                      ) : (
                        <Send className="h-4 w-4" />
                      )}
                      {sending ? 'Sending…' : request.submitted ? 'Send revised quotation' : 'Send quotation'}
                    </button>
                  </div>
                </form>
              )}
            </div>
          )}
        </Container>
      </section>
    </main>
  )
}

function Detail({ label, value }: { label: string; value: string }) {
  return (
    <div>
      <dt className="text-xs font-semibold tracking-wide text-gray-500 uppercase">{label}</dt>
      <dd className="mt-1 text-sm font-medium break-words text-gray-900">{value}</dd>
    </div>
  )
}

function Notice({
  tone,
  title,
  text,
  action,
}: {
  tone: 'red' | 'amber'
  title: string
  text: React.ReactNode
  action?: React.ReactNode
}) {
  return (
    <div className={`${cardClass} flex flex-col items-center py-12 text-center`} role="alert">
      <AlertCircle className={`mb-4 h-12 w-12 ${tone === 'red' ? 'text-red-500' : 'text-amber-500'}`} />
      <h2 className="text-2xl font-bold text-gray-900">{title}</h2>
      <p className="mt-3 max-w-xl text-gray-600">{text}</p>
      {action && <div className="mt-6">{action}</div>}
    </div>
  )
}
