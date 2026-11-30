import { clip, loadVerse, origin } from './_verse.js'

/**
 * The page behind a shared verse link. WhatsApp, LinkedIn, Facebook, X and
 * Telegram read its tags to draw the preview (with the verse picture); people
 * are sent straight on to the chapter in the app.
 */

const escape = (value: string) => value.replace(/[&<>"']/g, char => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[char]!))

export default async function handler(req: any, res: any) {
  const path = String(req.query?.p ?? '')
  const base = origin(req)
  const verse = await loadVerse(path)
  const target = verse?.readerPath ?? '/bible'
  const pageUrl = `${base}/v/${path.replace(/^\/+/, '')}`
  const image = `${base}/api/og?v=2&p=${encodeURIComponent(path)}`

  const title = verse ? `${verse.reference} (${verse.short}) · Revival Sound Tent` : 'Revival Sound Tent'
  const description = verse?.text ? `“${clip(verse.text, 280)}”` : 'Read the Bible, pray together and carry revival city by city.'

  const html = `<!doctype html>
<html lang="en">
<head>
<meta charset="utf-8" />
<meta name="viewport" content="width=device-width, initial-scale=1" />
<title>${escape(title)}</title>
<meta name="description" content="${escape(description)}" />
<meta property="og:type" content="article" />
<meta property="og:site_name" content="Revival Sound Tent" />
<meta property="og:title" content="${escape(title)}" />
<meta property="og:description" content="${escape(description)}" />
<meta property="og:url" content="${escape(pageUrl)}" />
<meta property="og:image" content="${escape(image)}" />
<meta property="og:image:secure_url" content="${escape(image)}" />
<meta property="og:image:type" content="image/jpeg" />
<meta property="og:image:width" content="1200" />
<meta property="og:image:height" content="630" />
<meta property="og:image:alt" content="${escape(verse ? `${verse.reference} on a Revival Sound Tent card` : 'Revival Sound Tent')}" />
<meta name="twitter:card" content="summary_large_image" />
<meta name="twitter:title" content="${escape(title)}" />
<meta name="twitter:description" content="${escape(description)}" />
<meta name="twitter:image" content="${escape(image)}" />
<link rel="icon" href="/icons/icon-192.png" />
<meta name="theme-color" content="#070405" />
<style>body{margin:0;min-height:100vh;display:grid;place-items:center;background:#070405;color:#fff;font-family:system-ui,sans-serif}a{color:#ff5c8a}</style>
</head>
<body>
<p>Opening <a href="${escape(target)}">${escape(verse?.reference ?? 'the Bible')}</a>…</p>
<script>location.replace(${JSON.stringify(target)})</script>
</body>
</html>`

  res.setHeader('Content-Type', 'text/html; charset=utf-8')
  res.setHeader('Cache-Control', 'public, max-age=300, s-maxage=86400, stale-while-revalidate=604800')
  return res.status(verse ? 200 : 404).send(html)
}
