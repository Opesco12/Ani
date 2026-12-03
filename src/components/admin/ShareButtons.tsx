import { useState } from 'react'
import { linkUrl, whatsappShareUrl } from '../../lib/api.ts'
import { copyText } from '../../lib/copy.ts'

export function ShareButtons({ token, small, big }: { token: string; small: number; big: number }) {
  const [copied, setCopied] = useState(false)

  async function copy() {
    if (await copyText(linkUrl(token))) {
      setCopied(true)
      setTimeout(() => setCopied(false), 1800)
    }
  }

  return (
    <div className="share">
      <button type="button" className="btn btn-ghost" onClick={copy}>
        {copied ? '✓ Copied' : 'Copy link'}
      </button>
      <a className="btn btn-whatsapp" href={whatsappShareUrl(token, small, big)} target="_blank" rel="noreferrer">
        Share on WhatsApp
      </a>
    </div>
  )
}
