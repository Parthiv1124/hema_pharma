// Two jobs. Requests under /api/ are the CHA quote link (see cha-quote.js).
//
// Everything else is the static site: Cloudflare's static file hosting ignores
// Range requests and always sends the whole file. Safari asks for video in
// ranges and may refuse to play without them, so this Worker answers those
// requests for /videos/*. Everything else is passed straight through to the
// static files in ./out.
import { handleApi } from './cha-quote.js'

export default {
  async fetch(request, env) {
    const { pathname } = new URL(request.url)
    if (pathname === '/api' || pathname.startsWith('/api/')) return handleApi(request, env)

    const response = await env.ASSETS.fetch(request)
    if (!pathname.startsWith('/videos/') || response.status !== 200) return response

    const headers = new Headers(response.headers)
    headers.set('Accept-Ranges', 'bytes')

    const match = /^bytes=(\d*)-(\d*)$/.exec(request.headers.get('Range') ?? '')
    const ifRange = request.headers.get('If-Range')
    const fileChanged = ifRange !== null && ifRange !== headers.get('ETag')
    if (request.method !== 'GET' || !match || (!match[1] && !match[2]) || fileChanged) {
      return new Response(response.body, { status: 200, headers })
    }

    const file = await response.arrayBuffer()
    const size = file.byteLength
    // "bytes=-500" means the last 500 bytes; otherwise it is "start-end"
    const start = match[1] ? Number(match[1]) : Math.max(size - Number(match[2]), 0)
    const end = match[1] && match[2] ? Math.min(Number(match[2]), size - 1) : size - 1

    if (start > end) {
      headers.set('Content-Range', `bytes */${size}`)
      headers.delete('Content-Length')
      return new Response(null, { status: 416, headers })
    }

    headers.set('Content-Range', `bytes ${start}-${end}/${size}`)
    headers.set('Content-Length', String(end - start + 1))
    return new Response(file.slice(start, end + 1), { status: 206, headers })
  },
}
