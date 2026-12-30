import { useCallback, useEffect, useMemo, useState } from 'react'
import { listAllReports, updateRentReportStatus } from '../../services/dataStore'
import { getFirebaseAuth, getAuthHelpers } from '../../services/firebaseConfig'
import { useToast } from '../../components/ToastProvider'

export default function AdminReviewPage() {
  const [items, setItems] = useState([])
  const [tab, setTab] = useState('pending')
  const [loading, setLoading] = useState(false)
  const [iqr, setIqr] = useState({ low: null, high: null })
  const { show } = useToast()

  const PASS = useMemo(() => import.meta.env?.VITE_ADMIN_PASS || 'rentmagnify', [])
  const [ok, setOk] = useState(() => localStorage.getItem('rm_admin_ok') === '1')
  const [pw, setPw] = useState('')
  const [authEmail, setAuthEmail] = useState('')
  const [authPw, setAuthPw] = useState('')
  const FIRESTORE_ENABLED = import.meta.env.VITE_ENABLE_FIRESTORE === 'true'
  const USE_EMULATOR = import.meta.env.VITE_FIRESTORE_EMULATOR_HOST
  // Whether this browser actually holds a signed-in Firebase Auth session.
  // The passcode above only unlocks the UI; the deployed Firestore rules
  // require a real Auth session before an approve/reject write is allowed,
  // so moderation actions stay disabled until this is true (when Firestore
  // is enabled at all -- in local/no-Firestore mode there's no remote rule
  // to satisfy and actions always work).
  const [firebaseSignedIn, setFirebaseSignedIn] = useState(false)
  const [signedInAs, setSignedInAs] = useState(null)
  const [authReady, setAuthReady] = useState(!FIRESTORE_ENABLED)

  useEffect(() => {
    if (!FIRESTORE_ENABLED) return
    let unsubscribe = () => {}
    let cancelled = false
    ;(async () => {
      try {
        const auth = await getFirebaseAuth()
        const helpers = getAuthHelpers()
        if (cancelled || !auth || !helpers) {
          setAuthReady(true)
          return
        }
        unsubscribe = helpers.onAuthStateChanged(auth, (user) => {
          setFirebaseSignedIn(!!user)
          setSignedInAs(user ? { email: user.email, uid: user.uid } : null)
          setAuthReady(true)
        })
      } catch {
        if (!cancelled) setAuthReady(true)
      }
    })()
    return () => {
      cancelled = true
      unsubscribe()
    }
  }, [FIRESTORE_ENABLED])

  const canModerate = !FIRESTORE_ENABLED || firebaseSignedIn

  const refresh = useCallback(async () => {
    setLoading(true)
    try {
      const list = await listAllReports(tab)
      const rents = (list || []).map((s) => Number(s.data?.rent)).filter(Number.isFinite).sort((a,b)=>a-b)
      let low = null, high = null
      if (rents.length >= 4) {
        const q1 = rents[Math.floor(rents.length * 0.25)]
        const q3 = rents[Math.floor(rents.length * 0.75)]
        const iqrVal = q3 - q1
        low = q1 - 3 * iqrVal
        high = q3 + 3 * iqrVal
      }
      setIqr({ low, high })
      setItems(list || [])
    } finally {
      setLoading(false)
    }
  }, [tab])

  useEffect(() => { if (ok) refresh() }, [ok, refresh])

  const moderate = useCallback(async (id, nextStatus) => {
    try {
      await updateRentReportStatus(id, nextStatus)
      show(nextStatus === 'approved' ? 'Approved' : 'Rejected', 'success')
    } catch (err) {
      const denied = /permission/i.test(err?.message || '') || err?.code === 'permission-denied'
      show(denied
        ? `The database refused this change: ${signedInAs?.email || 'this account'} is not the admin account. Sign out and sign in with the admin account.`
        : (err?.message || 'Could not save that change - sign in with Firebase above to moderate.'), 'error')
    } finally {
      refresh()
    }
  }, [refresh, show, signedInAs])

  const tryFirebase = async () => {
    try {
      const auth = await getFirebaseAuth()
      const helpers = getAuthHelpers()
      if (!auth || !helpers) throw new Error('Firebase is not configured in this environment.')
      await helpers.signInWithEmailAndPassword(auth, authEmail, authPw)
      localStorage.setItem('rm_admin_ok', '1')
      setOk(true)
      setAuthPw('')
      show('Signed in', 'success')
    } catch (e) {
      show(e?.message || 'Firebase sign-in failed', 'error')
    }
  }

  // Locks the page again and ends the Firebase session, so a different
  // email/password can be entered.
  const signOut = async () => {
    try {
      const auth = await getFirebaseAuth()
      const helpers = getAuthHelpers()
      if (auth && helpers?.signOut) await helpers.signOut(auth)
    } catch {
      // still lock the page below
    }
    localStorage.removeItem('rm_admin_ok')
    setFirebaseSignedIn(false)
    setOk(false)
    setPw('')
    show('Signed out', 'success')
  }

  const firebaseForm = (
    <div className="grid gap-2 rounded-lg border border-slate-200 bg-white p-3">
      <div className="text-sm font-semibold text-slate-800">Firebase sign-in (required to approve/reject)</div>
      <input
        type="email"
        autoComplete="username"
        value={authEmail}
        onChange={(e)=>setAuthEmail(e.target.value)}
        className="border rounded-lg px-3 py-2"
        placeholder="email@example.com"
        aria-label="Email"
      />
      <input
        type="password"
        autoComplete="current-password"
        value={authPw}
        onChange={(e)=>setAuthPw(e.target.value)}
        onKeyDown={(e)=>{ if (e.key === 'Enter') tryFirebase() }}
        className="border rounded-lg px-3 py-2"
        placeholder="Password"
        aria-label="Password"
      />
      <button type="button" onClick={tryFirebase} className="rounded-lg bg-indigo-600 text-white px-3 py-2">
        Sign in with Firebase
      </button>
    </div>
  )

  if (!ok) {

    return (
      <div className="max-w-sm mx-auto grid gap-3">
        <h1 className="text-xl font-bold">Admin Access</h1>
        <p className="text-sm text-slate-600">Enter passcode to continue.</p>
        <input
          type="password"
          value={pw}
          onChange={(e)=>setPw(e.target.value)}
          className="border rounded-lg px-3 py-2"
          placeholder="Passcode"
        />
        <button
          onClick={() => {
            if ((pw || '') === PASS) {
              localStorage.setItem('rm_admin_ok', '1')
              setOk(true)
              show('Admin unlocked', 'success')
            } else {
              show('Invalid passcode', 'error')
            }
          }}
          className="rounded-lg bg-slate-900 text-white px-3 py-2"
        >
          Unlock
        </button>
        {FIRESTORE_ENABLED && (
          <div className="mt-4 grid gap-2">
            <p className="text-xs text-slate-500">
              The passcode only unlocks this screen. Approving or rejecting also needs a real Firebase sign-in.
            </p>
            {firebaseForm}
          </div>
        )}
      </div>
    )
  }

  return (
    <div className="max-w-4xl mx-auto grid gap-4">
      <div className="flex items-center justify-between gap-3">
        <div>
          <h1 className="text-2xl font-bold">Admin Review</h1>
          {signedInAs && (
            <p className="text-xs text-slate-500">
              Signed in as {signedInAs.email || "(no email)"} · UID {signedInAs.uid.slice(0, 8)}…
            </p>
          )}
        </div>
        <button type="button" onClick={signOut} className="rounded border px-3 py-1.5 text-sm">
          Sign out
        </button>
      </div>
      <div className="flex gap-2">
        <button className={`rounded px-3 py-1.5 border ${tab==='pending'?'bg-slate-900 text-white':'bg-white'}`} onClick={()=>setTab('pending')}>Pending</button>
        <button className={`rounded px-3 py-1.5 border ${tab==='approved'?'bg-slate-900 text-white':'bg-white'}`} onClick={()=>setTab('approved')}>Approved</button>
        <button className={`rounded px-3 py-1.5 border ${tab==='rejected'?'bg-slate-900 text-white':'bg-white'}`} onClick={()=>setTab('rejected')}>Rejected</button>
      </div>
      {authReady && !canModerate && (
        <div className="grid gap-2 rounded-lg border border-amber-300 bg-amber-50 p-3">
          <p className="text-sm text-amber-800">
            You can view reports, but approving or rejecting needs a Firebase sign-in (the passcode alone isn't enough). Sign in here:
          </p>
          {firebaseForm}
        </div>
      )}
      {loading && <div className="text-sm text-slate-500">Loading...</div>}
      <div className="grid gap-3">
        {items.map((s)=> (
          <div key={s.id} className="rounded-lg border p-3 bg-white">
            <div className="flex items-center justify-between">
              <div className="font-semibold">{s.data.title || s.data.address || 'Listing'}</div>
              <div className="text-sm text-slate-500">${s.data.rent?.toLocaleString?.() || s.data.rent} · {s.data.beds}bd/{s.data.baths}ba{s.data.floor != null && ` · Floor ${s.data.floor}`}</div>
            </div>
            <div className="text-sm text-slate-600">{s.data.address}</div>
            {iqr.low !== null && iqr.high !== null && (s.data.rent < iqr.low || s.data.rent > iqr.high) && (
              <div className="mt-2 rounded bg-amber-50 px-2 py-1 text-xs font-semibold text-amber-700">
                Possible outlier vs IQR: outside ${Math.round(iqr.low)} - ${Math.round(iqr.high)}
              </div>
            )}
            {tab==='pending' && (
              <div className="mt-2 flex gap-2">
                <button
                  className="rounded bg-emerald-600 text-white px-3 py-1.5 disabled:opacity-50 disabled:cursor-not-allowed"
                  disabled={!canModerate}
                  title={canModerate ? '' : 'Sign in with Firebase to moderate'}
                  onClick={() => moderate(s.id, 'approved')}
                >
                  Approve
                </button>
                <button
                  className="rounded bg-red-600 text-white px-3 py-1.5 disabled:opacity-50 disabled:cursor-not-allowed"
                  disabled={!canModerate}
                  title={canModerate ? '' : 'Sign in with Firebase to moderate'}
                  onClick={() => moderate(s.id, 'rejected')}
                >
                  Reject
                </button>
              </div>
            )}
          </div>
        ))}
        {items.length===0 && <div className="text-sm text-slate-600">No items.</div>}
      </div>
    </div>
  )
}
