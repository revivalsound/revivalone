import { useEffect, useState, type ReactNode } from 'react'
import { Check, Copy, Download, Loader, Mail, Share } from './icons'
import Sheet from './Sheet'

type Props = {
  title: string
  /** The message: shared as text, followed by the link. */
  text: string
  url: string
  /** Optional picture of what is being shared (the verse card). */
  makeImage?: () => Promise<Blob>
  imageName?: string
  onClose: () => void
}

/* Brand marks, drawn simply so they read at small sizes. */
const Brand = {
  whatsapp: <svg viewBox="0 0 24 24" className="h-6 w-6" fill="currentColor" aria-hidden><path d="M12 2a10 10 0 0 0-8.66 15l-1.3 4.76 4.88-1.28A10 10 0 1 0 12 2Zm0 18.2a8.2 8.2 0 0 1-4.18-1.14l-.3-.18-2.9.76.78-2.83-.2-.3A8.2 8.2 0 1 1 12 20.2Zm4.5-6.14c-.25-.12-1.46-.72-1.69-.8-.23-.09-.39-.13-.56.12-.16.25-.64.8-.78.96-.14.17-.29.19-.53.06a6.7 6.7 0 0 1-3.32-2.9c-.25-.43.25-.4.71-1.33.08-.16.04-.3-.02-.43l-.76-1.83c-.2-.48-.4-.41-.56-.42h-.47a.9.9 0 0 0-.66.31 2.77 2.77 0 0 0-.86 2.06 4.82 4.82 0 0 0 1 2.56 11 11 0 0 0 4.22 3.73c1.57.68 2.19.74 2.98.62.48-.07 1.46-.6 1.67-1.18.2-.58.2-1.07.14-1.18-.06-.1-.22-.16-.47-.29Z" /></svg>,
  facebook: <svg viewBox="0 0 24 24" className="h-6 w-6" fill="currentColor" aria-hidden><path d="M13.5 21v-7.5h2.53l.38-2.94H13.5V8.69c0-.85.24-1.43 1.46-1.43h1.55V4.63a20.8 20.8 0 0 0-2.27-.12c-2.25 0-3.79 1.37-3.79 3.9v2.15H7.92v2.94h2.53V21h3.05Z" /></svg>,
  x: <svg viewBox="0 0 24 24" className="h-5 w-5" fill="currentColor" aria-hidden><path d="M17.75 3h3.07l-6.7 7.66L22 21h-6.17l-4.83-6.32L5.47 21H2.4l7.17-8.2L2 3h6.33l4.37 5.78L17.75 3Zm-1.08 16.17h1.7L7.4 4.74H5.58l11.09 14.43Z" /></svg>,
  linkedin: <svg viewBox="0 0 24 24" className="h-5 w-5" fill="currentColor" aria-hidden><path d="M6.94 8.5H3.56V20h3.38V8.5ZM5.25 3a1.96 1.96 0 1 0 0 3.92 1.96 1.96 0 0 0 0-3.92ZM20.44 13.4c0-3.1-.67-5.16-4.28-5.16a3.73 3.73 0 0 0-3.36 1.85h-.05V8.5H9.5V20h3.37v-5.69c0-1.5.28-2.95 2.14-2.95 1.83 0 1.85 1.71 1.85 3.05V20h3.38l.2-6.6Z" /></svg>,
  telegram: <svg viewBox="0 0 24 24" className="h-5 w-5" fill="currentColor" aria-hidden><path d="M21.6 4.1 18.4 19.2c-.24 1.06-.87 1.32-1.76.82l-4.86-3.58-2.35 2.26c-.26.26-.48.48-.98.48l.35-4.96 9.02-8.15c.39-.35-.09-.54-.6-.2L6.07 12.9 1.27 11.4c-1.04-.33-1.06-1.04.22-1.54L20.27 2.6c.87-.32 1.63.2 1.33 1.5Z" /></svg>,
}

export default function ShareSheet({ title, text, url, makeImage, imageName = 'revival-sound-tent.png', onClose }: Props) {
  const [copied, setCopied] = useState(false)
  const [busy, setBusy] = useState<'' | 'image' | 'native'>('')
  const [preview, setPreview] = useState('')
  const [image, setImage] = useState<Blob | null>(null)
  const [error, setError] = useState('')

  // Draw the picture as soon as the sheet opens, so sharing it is instant.
  useEffect(() => {
    if (!makeImage) return
    let live = true
    let object = ''
    makeImage().then(blob => {
      if (!live) return
      setImage(blob)
      object = URL.createObjectURL(blob)
      setPreview(object)
    }).catch(() => undefined)
    return () => { live = false; if (object) URL.revokeObjectURL(object) }
  }, [makeImage])

  const message = `${text}\n\n${url}`
  const encoded = { text: encodeURIComponent(text), url: encodeURIComponent(url), message: encodeURIComponent(message) }

  const apps: { name: string; href: string; icon: ReactNode; color: string }[] = [
    { name: 'WhatsApp', href: `https://wa.me/?text=${encoded.message}`, icon: Brand.whatsapp, color: '#25D366' },
    { name: 'Facebook', href: `https://www.facebook.com/sharer/sharer.php?u=${encoded.url}&quote=${encoded.text}`, icon: Brand.facebook, color: '#1877F2' },
    { name: 'X', href: `https://x.com/intent/post?text=${encoded.text}&url=${encoded.url}`, icon: Brand.x, color: '#000000' },
    { name: 'LinkedIn', href: `https://www.linkedin.com/sharing/share-offsite/?url=${encoded.url}`, icon: Brand.linkedin, color: '#0A66C2' },
    { name: 'Telegram', href: `https://t.me/share/url?url=${encoded.url}&text=${encoded.text}`, icon: Brand.telegram, color: '#229ED9' },
    { name: 'Email', href: `mailto:?subject=${encodeURIComponent(title)}&body=${encoded.message}`, icon: <Mail className="h-5 w-5" />, color: '#ff5c8a' },
  ]

  const file = image ? new File([image], imageName, { type: 'image/png' }) : null
  const canShareFile = Boolean(file && navigator.canShare?.({ files: [file] }))

  async function nativeShare() {
    setBusy('native'); setError('')
    try {
      // On phones this opens the system sheet (Instagram, Snapchat, Messages…), with the picture when possible.
      if (canShareFile && file) await navigator.share({ files: [file], title, text: message })
      else await navigator.share({ title, text, url })
    } catch (caught) {
      if (!(caught instanceof DOMException && caught.name === 'AbortError')) setError('Sharing was not completed.')
    } finally {
      setBusy('')
    }
  }

  function saveImage() {
    if (!image) return
    const link = document.createElement('a')
    link.href = URL.createObjectURL(image)
    link.download = imageName
    link.click()
    window.setTimeout(() => URL.revokeObjectURL(link.href), 2000)
  }

  async function copyLink() {
    try { await navigator.clipboard.writeText(message); setCopied(true); window.setTimeout(() => setCopied(false), 1800) }
    catch { setError('Copy is blocked here. Press and hold the link to copy it.') }
  }

  return (
    <Sheet title="Share" subtitle={title} onClose={onClose}>
      <div className="space-y-5 px-1 pb-2">
        {makeImage && (
          <div className="share-preview mx-auto w-40 overflow-hidden rounded-[18px] border border-white/[0.1] bg-black shadow-[0_18px_40px_rgba(0,0,0,0.4)]">
            {preview ? <img src={preview} alt="The picture that will be shared" className="aspect-[4/5] w-full object-cover" /> : <div className="flex aspect-[4/5] items-center justify-center"><Loader className="h-5 w-5 animate-spin text-primary" /></div>}
          </div>
        )}

        <div className="grid grid-cols-4 gap-y-4 sm:grid-cols-6">
          {apps.map((app, index) => (
            <a key={app.name} href={app.href} target="_blank" rel="noopener noreferrer" className="share-app group flex flex-col items-center gap-1.5 text-center" style={{ animationDelay: `${60 + index * 40}ms` }}>
              <span className="flex h-14 w-14 items-center justify-center rounded-full shadow-[0_8px_20px_rgba(0,0,0,0.25)] transition-transform duration-200 group-hover:-translate-y-0.5 group-active:scale-95" style={{ background: app.color, color: '#ffffff' }}>{app.icon}</span>
              <span className="text-[11px] font-medium text-foreground/85">{app.name}</span>
            </a>
          ))}
          {'share' in navigator && (
            <button type="button" onClick={() => void nativeShare()} className="share-app group flex flex-col items-center gap-1.5 text-center" style={{ animationDelay: `${60 + apps.length * 40}ms` }}>
              <span className="flex h-14 w-14 items-center justify-center rounded-full bg-white/[0.08] text-foreground transition-transform duration-200 group-hover:-translate-y-0.5 group-active:scale-95">{busy === 'native' ? <Loader className="h-5 w-5 animate-spin" /> : <Share className="h-5 w-5" />}</span>
              <span className="text-[11px] font-medium text-foreground/85">More apps</span>
            </button>
          )}
        </div>

        <div className="grid gap-2 sm:grid-cols-2">
          <button type="button" onClick={() => void copyLink()} className="inline-flex h-12 items-center justify-center gap-2 rounded-full bg-white/[0.06] text-sm font-semibold transition-colors hover:bg-white/[0.1]">
            {copied ? <><Check className="h-4 w-4 text-primary" /> Copied</> : <><Copy className="h-4 w-4 text-primary" /> Copy text and link</>}
          </button>
          {makeImage && (
            <button type="button" onClick={saveImage} disabled={!image} className="inline-flex h-12 items-center justify-center gap-2 rounded-full bg-primary text-sm font-semibold text-primary-foreground disabled:opacity-60">
              <Download className="h-4 w-4" /> Save picture
            </button>
          )}
        </div>
        {makeImage && <p className="text-center text-[11px] text-muted-foreground">For Instagram or a WhatsApp status, save the picture and post it from the app{canShareFile ? ', or use More apps' : ''}.</p>}
        {error && <p className="text-center text-xs text-red-400">{error}</p>}
      </div>
    </Sheet>
  )
}
