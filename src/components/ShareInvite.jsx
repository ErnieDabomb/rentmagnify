import { useState } from 'react'
import { logEvent } from '../utils/analytics'

// Shown after someone submits their rent: the moment they're most willing to
// pass it on. Shared links point at /share (same form as /submit) so visits
// that came from a share can be counted separately in analytics.
const SHARE_URL = 'https://rentmagnify.com/share'
const SHARE_TEXT =
  'I just added my rent to RentMagnify, a free, anonymous map of what NYC renters actually pay. ' +
  'Takes about a minute and apartment numbers are removed automatically:'

export default function ShareInvite() {
  const [copied, setCopied] = useState(false)
  const canNativeShare = typeof navigator !== 'undefined' && typeof navigator.share === 'function'
  const message = `${SHARE_TEXT} ${SHARE_URL}`

  const nativeShare = async () => {
    try {
      await navigator.share({ title: 'RentMagnify', text: SHARE_TEXT, url: SHARE_URL })
      logEvent('share_invite', { method: 'native' })
    } catch {
      // user closed the share sheet; nothing to do
    }
  }

  const copyMessage = async () => {
    try {
      await navigator.clipboard.writeText(message)
      setCopied(true)
      logEvent('share_invite', { method: 'copy' })
      setTimeout(() => setCopied(false), 2000)
    } catch {
      window.prompt('Copy this message:', message)
    }
  }

  const emailHref =
    `mailto:?subject=${encodeURIComponent('What do NYC renters actually pay?')}` +
    `&body=${encodeURIComponent(message)}`

  return (
    <div className="grid gap-2 rounded-lg border border-indigo-200 bg-white px-3 py-3">
      <div className="font-semibold text-slate-900">Know another NYC renter?</div>
      <p className="text-sm text-slate-600">
        Every report makes the map more accurate for everyone. Send this to one or two people who rent in NYC.
      </p>
      <div className="flex flex-wrap gap-2">
        {canNativeShare && (
          <button
            type="button"
            onClick={nativeShare}
            className="rounded-lg bg-indigo-600 px-3 py-2 text-sm font-semibold text-white hover:brightness-105"
          >
            Share
          </button>
        )}
        <button
          type="button"
          onClick={copyMessage}
          className={`rounded-lg px-3 py-2 text-sm font-semibold ${
            canNativeShare
              ? 'border border-slate-200 bg-white text-slate-700 hover:bg-slate-50'
              : 'bg-indigo-600 text-white hover:brightness-105'
          }`}
        >
          {copied ? 'Copied ✓ Paste it in a text' : 'Copy message'}
        </button>
        <a
          href={emailHref}
          onClick={() => logEvent('share_invite', { method: 'email' })}
          className="rounded-lg border border-slate-200 bg-white px-3 py-2 text-sm font-semibold text-slate-700 hover:bg-slate-50"
        >
          Email it
        </a>
      </div>
    </div>
  )
}
