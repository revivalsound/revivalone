import satori from 'satori'
import { Resvg } from '@resvg/resvg-js'
import jpeg from 'jpeg-js'
import { clip, loadVerse, origin } from './_verse.js'

/**
 * The 1200×630 preview picture for shared links: the verse on the dawn photo,
 * styled like the app's verse card. Without a verse it draws the brand card.
 */

type Node = { type: string; props: Record<string, unknown> & { style?: Record<string, unknown>; children?: unknown } }
const h = (type: string, style: Record<string, unknown>, children?: unknown, props: Record<string, unknown> = {}): Node => ({ type, props: { ...props, style, children } })

const fontCache = new Map<string, Promise<ArrayBuffer | null>>()
function googleFont(family: string, weight: number) {
  const key = `${family}:${weight}`
  if (!fontCache.has(key)) {
    fontCache.set(key, (async () => {
      // Without a browser user agent Google Fonts answers with TTF files, which the renderer reads.
      const css = await fetch(`https://fonts.googleapis.com/css2?family=${family.replace(/ /g, '+')}:wght@${weight}`).then(response => response.text())
      const url = css.match(/src: url\((.+?)\) format\('(?:truetype|opentype)'\)/)?.[1]
      return url ? fetch(url).then(response => response.arrayBuffer()) : null
    })().catch(() => null))
  }
  return fontCache.get(key)!
}

/** Swaps picture URLs for data URLs, dropping any picture that fails to load. */
async function inline(node: Node): Promise<Node | null> {
  if (node.type === 'img') {
    try {
      const response = await fetch(String(node.props.src))
      if (!response.ok) return null
      const type = response.headers.get('content-type') ?? 'image/png'
      return { ...node, props: { ...node.props, src: `data:${type};base64,${Buffer.from(await response.arrayBuffer()).toString('base64')}` } }
    } catch { return null }
  }
  const children = node.props.children
  if (Array.isArray(children)) {
    const next = await Promise.all(children.map(child => (child && typeof child === 'object' ? inline(child as Node) : child)))
    return { ...node, props: { ...node.props, children: next.filter(child => child !== null) } }
  }
  return node
}

export default async function handler(req: any, res: any) {
  const path = String(req.query?.p ?? '')
  const base = origin(req)
  const verse = path ? await loadVerse(path) : null

  const [literata, grotesk, montserrat] = await Promise.all([googleFont('Literata', 400), googleFont('Space Grotesk', 600), googleFont('Montserrat', 600)])
  const fonts = [
    literata && { name: 'Literata', data: literata, weight: 400 as const, style: 'normal' as const },
    grotesk && { name: 'Space Grotesk', data: grotesk, weight: 600 as const, style: 'normal' as const },
    montserrat && { name: 'Montserrat', data: montserrat, weight: 600 as const, style: 'normal' as const },
  ].filter(Boolean) as { name: string; data: ArrayBuffer; weight: 400 | 600; style: 'normal' }[]

  const text = verse?.text ? `“${clip(verse.text, 360)}”` : ''
  const size = !text ? 64 : text.length < 90 ? 54 : text.length < 160 ? 44 : text.length < 240 ? 36 : 30

  const brand = h('div', { display: 'flex', alignItems: 'center', gap: 18 }, [
    h('img', { width: 60, height: 60, borderRadius: 16 }, undefined, { src: `${base}/icons/icon-192.png`, width: 60, height: 60 }),
    h('div', { display: 'flex', flexDirection: 'column' }, [
      h('div', { fontFamily: 'Space Grotesk', fontSize: 28, color: '#ffffff' }, 'Revival Sound Tent'),
      h('div', { fontFamily: 'Montserrat', fontSize: 18, color: 'rgba(255,255,255,0.6)' }, new URL(base).host),
    ]),
  ])

  const body = verse && text
    ? [
        h('div', { fontFamily: 'Montserrat', fontSize: 20, letterSpacing: 5, color: '#ff5c8a', textTransform: 'uppercase' }, 'From the Bible'),
        h('div', { display: 'flex', fontFamily: 'Literata', fontSize: size, lineHeight: 1.42, color: '#ffffff', marginTop: 22, maxWidth: 980 }, text),
        h('div', { fontFamily: 'Space Grotesk', fontSize: 30, color: 'rgba(255,255,255,0.88)', marginTop: 22 }, `${verse.reference} (${verse.short})`),
      ]
    : [
        h('div', { fontFamily: 'Montserrat', fontSize: 20, letterSpacing: 5, color: '#ff5c8a', textTransform: 'uppercase' }, 'One movement · One revival · One generation'),
        h('div', { display: 'flex', fontFamily: 'Space Grotesk', fontSize: size, lineHeight: 1.1, color: '#ffffff', marginTop: 22, maxWidth: 900 }, 'Pray together, gather, and grow in the Word.'),
      ]

  const tree = h('div', { width: 1200, height: 630, display: 'flex', position: 'relative', backgroundColor: '#070405' }, [
    h('img', { position: 'absolute', top: 0, left: 0, width: 1200, height: 630, objectFit: 'cover' }, undefined, { src: `${base}/assets/share-bg.jpg`, width: 1200, height: 630 }),
    h('div', { position: 'absolute', top: 0, left: 0, width: 1200, height: 630, display: 'flex', backgroundImage: 'linear-gradient(100deg, rgba(7,4,5,0.96) 0%, rgba(7,4,5,0.84) 55%, rgba(7,4,5,0.5) 100%)' }),
    h('div', { position: 'absolute', top: -260, right: -200, width: 720, height: 720, display: 'flex', borderRadius: 720, backgroundImage: 'radial-gradient(circle, rgba(255,92,138,0.38) 0%, rgba(255,92,138,0) 70%)' }),
    h('div', { position: 'absolute', top: 0, left: 0, right: 0, bottom: 0, display: 'flex', flexDirection: 'column', justifyContent: 'space-between', padding: '64px 76px 54px' }, [
      h('div', { display: 'flex', flexDirection: 'column' }, body),
      brand,
    ]),
  ])

  try {
    if (!fonts.length) throw new Error('No fonts could be loaded.')
    // Pictures are fetched here (satori needs them as data) so a slow photo cannot break the card.
    const svg = await satori(await inline(tree) as any, { width: 1200, height: 630, fonts })
    const rendered = new Resvg(svg, { fitTo: { mode: 'width', value: 1200 } }).render()
    // JPEG keeps the photo card small: WhatsApp skips preview pictures over about 300 KB.
    const buffer = jpeg.encode({ data: rendered.pixels, width: rendered.width, height: rendered.height }, 84).data
    res.setHeader('Content-Type', 'image/jpeg')
    res.setHeader('Cache-Control', 'public, max-age=3600, s-maxage=604800, stale-while-revalidate=604800')
    return res.status(200).send(buffer)
  } catch (error) {
    console.error('og image failed', error)
    res.setHeader('Location', `${base}/og.png`)
    return res.status(302).end()
  }
}
