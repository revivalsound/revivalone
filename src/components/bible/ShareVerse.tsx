import { useCallback, useState } from 'react'
import { Share } from '../ui/icons'
import ShareSheet from '../ui/ShareSheet'
import { verseImage } from '../../lib/shareImage'

/**
 * A share button for a verse card. It sits over the card (not inside its link),
 * so tapping it opens the share sheet instead of the chapter.
 */
export default function ShareVerse({ text, reference, path, label = 'Verse of the day', className = 'absolute right-4 top-4 z-[4]' }: { text: string; reference: string; path: string; label?: string; className?: string }) {
  const [open, setOpen] = useState(false)
  const makeImage = useCallback(() => verseImage({ text, reference, label }), [text, reference, label])
  if (!text) return null
  const url = `${window.location.origin}${path}`
  return (
    <>
      <button
        type="button"
        onClick={() => setOpen(true)}
        aria-label={`Share ${reference}`}
        className={`flex h-10 w-10 items-center justify-center rounded-full bg-black/40 text-white backdrop-blur-md transition-all hover:scale-105 hover:bg-primary hover:text-primary-foreground active:scale-95 ${className}`}
      >
        <Share className="h-4 w-4" />
      </button>
      {open && <ShareSheet title={`${reference} · Revival Sound Tent`} text={`“${text}” — ${reference}`} url={url} makeImage={makeImage} imageName={`${reference.replace(/[^a-z0-9]+/gi, '-').toLowerCase()}.png`} onClose={() => setOpen(false)} />}
    </>
  )
}
