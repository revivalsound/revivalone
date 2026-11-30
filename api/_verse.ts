/**
 * Reads a shared verse link (/v/BSB/JHN/3/16-18) and fetches its text from the
 * Free Use Bible API, so link previews can show the verse itself.
 */

export type SharedVerse = {
  translation: string
  book: string
  chapter: number
  verses: number[]
  /** "John 3:16–18" */
  reference: string
  /** "BSB" */
  short: string
  text: string
  /** Where people land in the app: /bible/BSB/JHN/3#v16 */
  readerPath: string
}

const SAFE = /^[A-Za-z0-9_-]{1,24}$/

/** "16,18-20" → [16, 18, 19, 20] */
function parseVerses(spec: string) {
  const verses = new Set<number>()
  for (const part of spec.split(',')) {
    const [from, to] = part.split('-').map(Number)
    if (!Number.isInteger(from) || from < 1) continue
    const end = Number.isInteger(to) && to >= from ? Math.min(to, from + 80) : from
    for (let verse = from; verse <= end; verse += 1) verses.add(verse)
  }
  return [...verses].sort((a, b) => a - b).slice(0, 120)
}

/** [16, 17, 18, 20] → "16–18, 20" */
function label(verses: number[]) {
  const parts: string[] = []
  let start = verses[0]
  for (let index = 1; index <= verses.length; index += 1) {
    if (verses[index] === verses[index - 1] + 1) continue
    const end = verses[index - 1]
    parts.push(start === end ? `${start}` : `${start}–${end}`)
    start = verses[index]
  }
  return parts.join(', ')
}

type Piece = string | { text?: string; heading?: string; noteId?: number; lineBreak?: boolean }
type ChapterJson = {
  translation?: { shortName?: string; id?: string }
  book?: { name?: string; commonName?: string }
  chapter?: { content?: { type: string; number?: number; content?: Piece[] }[] }
}

function pieceText(pieces: Piece[] = []) {
  return pieces.map(piece => (typeof piece === 'string' ? piece : piece.text ?? '')).join(' ').replace(/\s+/g, ' ').trim()
}

export function parsePath(raw: string) {
  const [translation = '', book = '', chapterText = '', verseSpec = ''] = raw.replace(/^\/+|\/+$/g, '').split('/')
  const chapter = Number(chapterText)
  if (!SAFE.test(translation) || !SAFE.test(book) || !Number.isInteger(chapter) || chapter < 1 || chapter > 200) return null
  return { translation, book: book.toUpperCase(), chapter, verses: verseSpec ? parseVerses(verseSpec) : [] }
}

export async function loadVerse(raw: string): Promise<SharedVerse | null> {
  const parsed = parsePath(raw)
  if (!parsed) return null
  const { translation, book, chapter, verses } = parsed
  const readerPath = `/bible/${translation}/${book}/${chapter}${verses.length ? `#v${verses[0]}` : ''}`
  try {
    const response = await fetch(`https://bible.helloao.org/api/${translation}/${book}/${chapter}.json`)
    if (!response.ok) return null
    const data = await response.json() as ChapterJson
    const wanted = new Set(verses)
    const items = (data.chapter?.content ?? []).filter(item => item.type === 'verse' && (!verses.length ? (item.number ?? 0) <= 3 : wanted.has(item.number ?? 0)))
    const text = items.map(item => pieceText(item.content)).join(' ').trim()
    const name = data.book?.commonName || data.book?.name || book
    return {
      translation, book, chapter, verses,
      reference: `${name} ${chapter}${verses.length ? `:${label(verses)}` : ''}`,
      short: data.translation?.shortName || translation,
      text,
      readerPath,
    }
  } catch {
    return null
  }
}

export function clip(text: string, max: number) {
  if (text.length <= max) return text
  const cut = text.slice(0, max)
  return `${cut.slice(0, Math.max(cut.lastIndexOf(' '), max - 20)).trim()}…`
}

export function origin(req: { headers: Record<string, string | string[] | undefined> }) {
  const host = String(req.headers['x-forwarded-host'] ?? req.headers.host ?? 'revivalone.vercel.app')
  const proto = String(req.headers['x-forwarded-proto'] ?? 'https').split(',')[0]
  return `${proto}://${host}`
}
