import { MessageCircle } from 'lucide-react'

/** Opens WhatsApp with a ready message; the sender picks who gets it. */
export function ShareWhatsApp({ text, path }: { text: string; path: string }) {
  const url = typeof window === 'undefined' ? path : `${window.location.origin}${path}`
  return (
    <a
      href={`https://wa.me/?text=${encodeURIComponent(`${text}\n${url}`)}`}
      target="_blank"
      rel="noopener noreferrer"
      className="btn-glass !text-xs !px-3 !py-1.5"
    >
      <MessageCircle size={14} aria-hidden /> Share on WhatsApp
    </a>
  )
}
