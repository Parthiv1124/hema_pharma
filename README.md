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

## Deploy (Cloudflare)

Cloudflare dashboard → Workers & Pages → Create → Import a repository → pick this repo.

- Build command: `npm run build`
- Deploy command: `npx wrangler deploy`
- Build variable: `NEXT_PUBLIC_WEB3FORMS_KEY`

`wrangler.jsonc` serves `./out`. Security headers live in `public/_headers`.
`worker/index.js` adds byte-range support for `/videos/*`, which Safari needs to play video.
