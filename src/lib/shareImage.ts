/**
 * Draws a verse as a 1080×1350 image (the portrait size Instagram, WhatsApp
 * status and LinkedIn show best), styled like the app's verse-of-the-day card.
 */

function loadImage(src: string) {
  return new Promise<HTMLImageElement>((resolve, reject) => {
    const image = new Image()
    image.onload = () => resolve(image)
    image.onerror = reject
    image.src = src
  })
}

function wrap(context: CanvasRenderingContext2D, text: string, width: number) {
  const words = text.split(/\s+/)
  const lines: string[] = []
  let line = ''
  for (const word of words) {
    const test = line ? `${line} ${word}` : word
    if (context.measureText(test).width > width && line) { lines.push(line); line = word }
    else line = test
  }
  if (line) lines.push(line)
  return lines
}

export async function verseImage({ text, reference, label = 'Verse of the day' }: { text: string; reference: string; label?: string }) {
  const W = 1080
  const H = 1350
  const canvas = document.createElement('canvas')
  canvas.width = W
  canvas.height = H
  const context = canvas.getContext('2d')!

  await Promise.all([
    document.fonts?.load('400 60px Literata'),
    document.fonts?.load('600 40px "Space Grotesk"'),
    document.fonts?.load('600 30px Montserrat'),
  ].map(promise => promise?.catch(() => undefined)))

  // Background: the dawn photo, darkened from the left like the app card.
  context.fillStyle = '#070405'
  context.fillRect(0, 0, W, H)
  try {
    const photo = await loadImage('/assets/revival-dawn.webp')
    const scale = Math.max(W / photo.width, H / photo.height)
    const pw = photo.width * scale
    const ph = photo.height * scale
    context.drawImage(photo, (W - pw) * 0.75, (H - ph) / 2, pw, ph)
  } catch { /* plain background */ }
  const shade = context.createLinearGradient(0, 0, W, H)
  shade.addColorStop(0, 'rgba(7,4,5,0.94)')
  shade.addColorStop(0.6, 'rgba(7,4,5,0.78)')
  shade.addColorStop(1, 'rgba(7,4,5,0.45)')
  context.fillStyle = shade
  context.fillRect(0, 0, W, H)
  const glow = context.createRadialGradient(W * 0.85, H * 0.05, 0, W * 0.85, H * 0.05, W * 0.8)
  glow.addColorStop(0, 'rgba(255,92,138,0.35)')
  glow.addColorStop(1, 'rgba(255,92,138,0)')
  context.fillStyle = glow
  context.fillRect(0, 0, W, H)

  const left = 96
  const width = W - left * 2

  // Label.
  context.fillStyle = '#ff5c8a'
  context.font = '600 30px Montserrat, sans-serif'
  context.letterSpacing = '6px'
  context.fillText(label.toUpperCase(), left, 210)
  context.letterSpacing = '0px'

  // The verse: the font shrinks for longer passages.
  const quote = `“${text.trim()}”`
  let size = 76
  let lines: string[] = []
  do {
    context.font = `400 ${size}px Literata, Georgia, serif`
    lines = wrap(context, quote, width)
    size -= 4
  } while (lines.length * size * 1.5 > 760 && size > 38)
  const lineHeight = (size + 4) * 1.48
  let y = 330
  context.fillStyle = '#ffffff'
  for (const line of lines) { context.fillText(line, left, y); y += lineHeight }

  // Reference.
  context.fillStyle = 'rgba(255,255,255,0.85)'
  context.font = '600 40px "Space Grotesk", Montserrat, sans-serif'
  context.fillText(reference, left, y + 40)

  // Brand.
  try {
    const mark = await loadImage('/icons/icon-192.png')
    context.drawImage(mark, left, H - 196, 92, 92)
  } catch { /* no logo */ }
  context.fillStyle = '#ffffff'
  context.font = '600 38px "Space Grotesk", Montserrat, sans-serif'
  context.fillText('Revival Sound Tent', left + 116, H - 140)
  context.fillStyle = 'rgba(255,255,255,0.6)'
  context.font = '500 26px Montserrat, sans-serif'
  context.fillText(window.location.host, left + 116, H - 100)

  return new Promise<Blob>((resolve, reject) => canvas.toBlob(blob => (blob ? resolve(blob) : reject(new Error('Could not draw the image.'))), 'image/png'))
}
