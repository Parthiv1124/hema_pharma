# Hema Pharmaceuticals website

Next.js 16 site, built as a static export (`out/`) and hosted on Cloudflare Workers (static assets).

## Local development

```bash
npm install
cp .env.example .env.local   # add your Web3Forms access key
npm run dev
```

## Build

```bash
npm run build    # writes the static site to ./out
```

## Contact form

The form posts to [Web3Forms](https://web3forms.com), which emails each inquiry.
Set `NEXT_PUBLIC_WEB3FORMS_KEY` in `.env.local` locally and as a build variable in Cloudflare.
The key is public by design (it only lets someone send mail to your inbox). Restricting it
to your domain needs a paid Web3Forms plan; the free plan allows 250 submissions a month.

## CHA quote link

When Hema asks clearing agents (CHAs) for a freight quotation, each agent gets an email with its
own link to `/cha-quote/#<token>`. The page shows the shipment details and takes the agent's
charges. Hema's CRM runs inside the office network and cannot be reached from the internet, so
this site is the meeting point: the CRM pushes each request out to it and pulls the quotations
back in.

- The page is `src/app/cha-quote/` (not in the menu, marked `noindex`).
- The API is `worker/cha-quote.js`, reached through `worker/index.js` for every `/api/*` request.
- The data is in a D1 database, binding `CHA_DB` in `wrangler.jsonc`. The Worker creates its
  three tables itself, so there is no migration to run. Only the SHA-256 of a link token is
  stored, never the token.

| Route | Who calls it | What it does |
| --- | --- | --- |
| `GET /api/cha-portal/health` | CRM | Checks the address and the key |
| `PUT /api/cha-portal/requests/{uid}` | CRM | Files or replaces a request and its links; `closed` and `revoke` switch links off |
| `DELETE /api/cha-portal/requests/{uid}` | CRM | Removes a request, its links and its quotations |
| `GET /api/cha-portal/submissions?after=<id>&limit=<n>` | CRM | The quotations received after the last one it read |
| `GET /api/cha-quote` | The page | The request a link opens and the quotation last sent through that link, so it can be changed |
| `POST /api/cha-quote` | The page | Saves a quotation; at most 25 per link, none once the request is closed |

The CRM routes need `Authorization: Bearer <CHA_PORTAL_KEY>`. The page routes need
`Authorization: Bearer <token from the link>`; the token is after the `#`, so it never appears
in a page address or a server log.

### Setting it up

1. **The database.** `wrangler.jsonc` names the `CHA_DB` binding without a `database_id`, so
   Cloudflare creates the database (`hema-cha-quotes`) on the first deploy and keeps it linked
   to the Worker. This needs wrangler 4.45 or newer, which `npx wrangler deploy` gives you.
2. **The key.** Make up a long random value (for example `openssl rand -base64 32`) and save it
   as the Worker secret `CHA_PORTAL_KEY`: Cloudflare dashboard → the Worker → Settings →
   Variables and Secrets → add a **Secret**, or `npx wrangler secret put CHA_PORTAL_KEY`.
   Until it is set, the CRM routes answer `503 not_configured`.
3. **The CRM.** Give the CRM the same two things in its settings: `CHA_PORTAL_URL` (this site's
   address, for example `https://www.hemapharma.com`) and `CHA_PORTAL_KEY` (the same secret).

### Trying it locally

```bash
cp .dev.vars.example .dev.vars   # put any value in CHA_PORTAL_KEY
npm run build                    # the Worker serves ./out
npx wrangler dev                 # http://localhost:8787, with a local database in .wrangler/
```

## Deploy (Cloudflare)

Cloudflare dashboard → Workers & Pages → Create → Import a repository → pick this repo.

- Build command: `npm run build`
- Deploy command: `npx wrangler deploy`
- Build variable: `NEXT_PUBLIC_WEB3FORMS_KEY`

`wrangler.jsonc` serves `./out`. Security headers live in `public/_headers`.
`worker/index.js` adds byte-range support for `/videos/*`, which Safari needs to play video,
and hands `/api/*` to the CHA quote link (above).
