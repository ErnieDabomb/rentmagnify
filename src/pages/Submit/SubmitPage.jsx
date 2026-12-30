import { useEffect, useMemo, useRef, useState } from "react"
import { addRentReport, getDeviceId, lastRentReportAtForDevice, listRentReports } from "../../services/dataStore"
import { readCache, writeCache } from "../../utils/localCache"
import { geocodeAddress } from "../../utils/geocode"
import { stripUnit } from "../../utils/address"

// Addresses are compared and saved without apartment/unit numbers.
const normalizeAddress = (a) => stripUnit(a).toLowerCase()
import { useToast } from "../../components/ToastProvider"
import ShareInvite from "../../components/ShareInvite"

const GEOCODE_TIMEOUT_MS = 8000

const HOURS_72 = 72 * 60 * 60 * 1000
// listRentReports() with no status reads the whole collection. Cache it so
// repeat visits don't re-read every document (Spark plan's read quota is
// billed per-document, not per-request).
const SUBMISSIONS_CACHE_KEY = 'rm_submissions_cache_v1'
const SUBMISSIONS_CACHE_TTL = 1000 * 60 * 5 // 5 min

export default function SubmitPage() {
  const [form, setForm] = useState({
    title: "",
    rent: "",
    beds: 1,
    baths: 1,
    washerDryer: false,
    hvac: false,
    pets: false,
    address: "",
    floor: "",
    available: "",
    notes: "",
  })
  const [status, setStatus] = useState("idle") // idle | saving | success | error
  const [error, setError] = useState("")
  const [submissions, setSubmissions] = useState([])
  const [lastTime, setLastTime] = useState(0)
  const [successListing, setSuccessListing] = useState(null)
  const [geocodeStatus, setGeocodeStatus] = useState("idle") // idle | loading | found | not-found | error
  const [geocodeResult, setGeocodeResult] = useState(null) // { lat, lng, displayName }
  const [geocodedAddress, setGeocodedAddress] = useState("")
  const geocodeAbortRef = useRef(null)
  const { show } = useToast()

  const deviceId = useMemo(() => getDeviceId(), [])
  const nextAllowedAt = useMemo(() => (lastTime ? lastTime + HOURS_72 : 0), [lastTime])
  const now = Date.now()
  const rateLimited = Boolean(nextAllowedAt && now < nextAllowedAt)
  const waitHrs = Math.ceil((nextAllowedAt - now) / (60 * 60 * 1000))

  useEffect(() => {
    let alive = true
    async function load() {
      try {
        let list = readCache(SUBMISSIONS_CACHE_KEY, SUBMISSIONS_CACHE_TTL)
        const last = await lastRentReportAtForDevice(deviceId)
        if (list === null) {
          list = await listRentReports()
          writeCache(SUBMISSIONS_CACHE_KEY, list || [])
        }
        if (alive) {
          setSubmissions(list || [])
          setLastTime(last || 0)
        }
      } catch {
        // silent fallback
      }
    }
    load()
    return () => {
      alive = false
    }
  }, [deviceId])

  const duplicateWarning = useMemo(() => {
    const addr = normalizeAddress(form.address)
    if (!addr || !submissions.length) return ""
    const THIRTY_D = 30 * 24 * 60 * 60 * 1000
    const since = Date.now() - THIRTY_D
    const dupe = submissions.some((s) => {
      const a = normalizeAddress(s.data.address)
      return s.createdAt >= since && a === addr
    })
    return dupe ? "Similar address was submitted recently. Please ensure your info is up to date." : ""
  }, [form.address, submissions])

  const set = (patch) => setForm((f) => ({ ...f, ...patch }))

  async function runGeocode(addressValue) {
    const trimmed = stripUnit(addressValue)
    if (!trimmed) {
      setGeocodeStatus("idle")
      setGeocodeResult(null)
      setGeocodedAddress("")
      return { status: "idle", result: null }
    }
    if (trimmed === geocodedAddress && geocodeStatus !== "idle" && geocodeStatus !== "loading") {
      return { status: geocodeStatus, result: geocodeResult }
    }

    if (geocodeAbortRef.current) geocodeAbortRef.current.abort()
    const controller = new AbortController()
    geocodeAbortRef.current = controller
    const timer = setTimeout(() => controller.abort(), GEOCODE_TIMEOUT_MS)

    setGeocodeStatus("loading")
    try {
      const result = await geocodeAddress(trimmed, { signal: controller.signal })
      if (controller.signal.aborted) return { status: "aborted", result: null }
      const status = result ? "found" : "not-found"
      setGeocodeResult(result)
      setGeocodedAddress(trimmed)
      setGeocodeStatus(status)
      return { status, result }
    } catch {
      if (controller.signal.aborted) return { status: "aborted", result: null }
      setGeocodeStatus("error")
      setGeocodeResult(null)
      setGeocodedAddress(trimmed)
      return { status: "error", result: null }
    } finally {
      clearTimeout(timer)
    }
  }

  function validate() {
    const errors = []
    const r = Number(form.rent)
    if (!form.address.trim()) errors.push("Address is required")
    if (!Number.isFinite(r) || r <= 0) errors.push("Rent must be a positive number")
    if (!Number.isFinite(Number(form.beds)) || Number(form.beds) < 0) errors.push("Beds must be 0 or greater")
    if (!Number.isFinite(Number(form.baths)) || Number(form.baths) <= 0) errors.push("Baths must be at least 1")
    if (form.floor !== "") {
      const f = Number(form.floor)
      if (!Number.isInteger(f) || f < 0 || f > 150) errors.push("Floor must be a whole number from 0 to 150")
    }
    const normAddr = normalizeAddress(form.address)
    const THIRTY_D = 30 * 24 * 60 * 60 * 1000
    const since = Date.now() - THIRTY_D
    const existing = submissions.some((s) => {
      const a = normalizeAddress(s.data.address)
      return s.createdAt >= since && a === normAddr && Number(s.data.rent) === r
    })
    if (existing) errors.push("A similar submission was recently received for this address and rent")
    return errors
  }

  async function onSubmit(e) {
    e.preventDefault()
    setError("")
    if (rateLimited) return
    const errs = validate()
    if (errs.length) {
      setError(errs[0])
      return
    }
    setStatus("saving")
    try {
      const trimmedAddress = stripUnit(form.address)
      let geo = { status: geocodeStatus, result: geocodeResult }
      if (trimmedAddress !== geocodedAddress || geocodeStatus === "idle" || geocodeStatus === "loading") {
        geo = await runGeocode(trimmedAddress)
      }
      const created = await addRentReport({
        ...form,
        title: stripUnit(form.title),
        address: trimmedAddress,
        floor: form.floor === "" ? null : Number(form.floor),
        rent: Number(form.rent),
        beds: Number(form.beds),
        baths: Number(form.baths),
        lat: geo.result?.lat ?? null,
        lng: geo.result?.lng ?? null,
      })
      setSubmissions((prev) => {
        const next = [...prev, created]
        writeCache(SUBMISSIONS_CACHE_KEY, next)
        return next
      })
      setLastTime(Date.now())
      setSuccessListing({ ...form, address: trimmedAddress })
      setStatus("success")
      show("Submitted for review", "success")
    } catch (e) {
      if (import.meta.env.DEV) console.error("addRentReport failed", e)
      setStatus("error")
      setError(e?.message || "Failed to submit")
    }
  }

  return (
    <div className="max-w-2xl mx-auto grid gap-4">
      <div className="mb-1 inline-block w-max rounded-full border border-indigo-600/25 bg-gradient-to-r from-indigo-600/10 to-blue-600/10 px-2 py-0.5 text-xs font-medium text-indigo-900">Contribute</div>
      <h1 className="text-2xl font-extrabold tracking-tight text-slate-900 sm:text-3xl">
        <span className="bg-gradient-to-r from-indigo-600 to-blue-600 bg-clip-text text-transparent">Share</span> Your Rent
      </h1>
      <div className="mt-1 mb-2 text-sm text-slate-500">Anonymous, privacy-first</div>
      <p className="text-slate-600">Help other renters by anonymously sharing your rent. Submissions are reviewed before appearing on the map.</p>

      {rateLimited && (
        <div className="rounded-lg border border-amber-300 bg-amber-50 px-3 py-2 text-amber-800 text-sm">
          Thanks for contributing! You can submit again in ~{waitHrs}h.
        </div>
      )}

      {status === "success" ? (
        <div className="rounded-lg border border-emerald-300 bg-emerald-50 px-3 py-3 text-emerald-800 grid gap-2">
          <div className="text-xs font-semibold uppercase tracking-wide text-emerald-700">Submitted for review</div>
          <div className="font-semibold">We received your report. Thanks for helping other renters.</div>
          <div className="text-sm text-emerald-800">It will appear on the map once it has been reviewed, usually within a day.</div>
          {successListing && (
            <div className="flex flex-wrap gap-2 text-sm text-emerald-900">
              <span className="rounded-full bg-white/70 px-2 py-1 font-semibold">${Number(successListing.rent).toLocaleString()}</span>
              <span className="rounded-full bg-white/70 px-2 py-1 font-semibold">{successListing.beds} bd / {successListing.baths} ba</span>
              {successListing.floor !== "" && <span className="rounded-full bg-white/70 px-2 py-1 font-semibold">Floor {successListing.floor}</span>}
              {successListing.address && <span className="rounded-full bg-white/70 px-2 py-1">{successListing.address}</span>}
            </div>
          )}
          <div className="flex gap-2">
            <button
              onClick={() => window.location.assign("/map")}
              className="rounded-lg bg-indigo-600 px-3 py-2 text-sm font-semibold text-white hover:brightness-105"
            >
              View the map
            </button>
            <button
              onClick={() => setStatus("idle")}
              className="rounded-lg border border-slate-200 bg-white px-3 py-2 text-sm font-semibold text-slate-700 hover:bg-slate-50"
            >
              Submit another
            </button>
          </div>
          <ShareInvite />
        </div>
      ) : (
        <form className="grid gap-3" onSubmit={onSubmit}>
          <div className="grid gap-1">
            <label htmlFor="sub-address" className="text-sm text-slate-700">Address (or building)</label>
            <input
              id="sub-address"
              className={`border rounded-lg px-3 py-2 ${error && !form.address ? "border-red-400" : ""}`}
              value={form.address}
              onChange={(e) => {
                const value = e.target.value
                set({ address: value })
                if (stripUnit(value) !== geocodedAddress) setGeocodeStatus("idle")
              }}
              onBlur={(e) => runGeocode(e.target.value)}
              placeholder="123 Main St, City"
            />
            <div className="text-xs text-slate-500">
              For your privacy, apartment numbers are removed automatically. Use the Floor field instead.
            </div>
            {geocodeStatus === "loading" && (
              <div className="text-xs text-slate-500">Looking up address...</div>
            )}
            {geocodeStatus === "found" && geocodeResult && (
              <div className="text-xs text-emerald-700">Found: {geocodeResult.displayName}</div>
            )}
            {geocodeStatus === "not-found" && (
              <div className="text-xs text-amber-700">
                Couldn&apos;t verify this address &mdash; you can still submit, but it may not appear on the map yet.
              </div>
            )}
            {geocodeStatus === "error" && (
              <div className="text-xs text-amber-700">Couldn&apos;t verify this address right now &mdash; you can still submit.</div>
            )}
            {!!duplicateWarning && <div className="text-xs text-amber-700">{duplicateWarning}</div>}
          </div>
          <div className="grid grid-cols-2 gap-3">
            <div>
              <label htmlFor="sub-rent" className="text-sm text-slate-700">Monthly Rent (USD)</label>
              <input
                id="sub-rent"
                className={`border rounded-lg px-3 py-2 w-full ${error && (!form.rent || Number(form.rent) <= 0) ? "border-red-400" : ""}`}
                type="number"
                value={form.rent}
                onChange={(e) => set({ rent: e.target.value })}
              />
              <div className="text-xs text-slate-500">Enter whole dollars, e.g., 2450</div>
            </div>
            <div>
              <label htmlFor="sub-available" className="text-sm text-slate-700">Available On</label>
              <input
                id="sub-available"
                className="border rounded-lg px-3 py-2 w-full"
                type="date"
                value={form.available}
                onChange={(e) => set({ available: e.target.value })}
              />
            </div>
          </div>
          <div className="grid grid-cols-1 gap-3 sm:grid-cols-3">
            <div>
              <label htmlFor="sub-beds" className="text-sm text-slate-700">Beds</label>
              <input
                id="sub-beds"
                className="border rounded-lg px-3 py-2 w-full"
                type="number"
                value={form.beds}
                min={0}
                onChange={(e) => set({ beds: e.target.value })}
              />
            </div>
            <div>
              <label htmlFor="sub-baths" className="text-sm text-slate-700">Baths</label>
              <input
                id="sub-baths"
                className="border rounded-lg px-3 py-2 w-full"
                type="number"
                value={form.baths}
                min={1}
                onChange={(e) => set({ baths: e.target.value })}
              />
            </div>
            <div>
              <label htmlFor="sub-floor" className="text-sm text-slate-700">Floor (optional)</label>
              <input
                id="sub-floor"
                className={`border rounded-lg px-3 py-2 w-full ${error.startsWith("Floor") ? "border-red-400" : ""}`}
                type="number"
                inputMode="numeric"
                value={form.floor}
                min={0}
                max={150}
                placeholder="e.g. 3"
                onChange={(e) => set({ floor: e.target.value })}
              />
              <div className="text-xs text-slate-500">1 = ground floor, 0 = basement or garden. Helps show how rent changes by floor.</div>
            </div>
          </div>
          <div className="grid gap-1">
            <div className="grid grid-cols-3 items-end gap-2">
              <label className="text-sm text-slate-700 col-span-3">Amenities</label>
              <label className="flex items-center gap-2 text-sm">
                <input type="checkbox" checked={form.washerDryer} onChange={(e) => set({ washerDryer: e.target.checked })} /> In-unit W/D
              </label>
              <label className="flex items-center gap-2 text-sm">
                <input type="checkbox" checked={form.hvac} onChange={(e) => set({ hvac: e.target.checked })} /> HVAC
              </label>
              <label className="flex items-center gap-2 text-sm">
                <input type="checkbox" checked={form.pets} onChange={(e) => set({ pets: e.target.checked })} /> Pet friendly
              </label>
            </div>
          </div>
          <div className="grid gap-1">
            <label htmlFor="sub-notes" className="text-sm text-slate-700">Notes (optional)</label>
            <textarea id="sub-notes" className="border rounded-lg px-3 py-2" rows={3} value={form.notes} onChange={(e) => set({ notes: e.target.value })} />
          </div>
          {error && <div className="text-sm text-red-600">{error}</div>}
          <div className="flex gap-2">
            <button disabled={status === "saving" || rateLimited} className="rounded-lg bg-indigo-600 text-white px-4 py-2 disabled:opacity-50">
              {status === "saving" ? "Submitting..." : "Submit"}
            </button>
            {rateLimited && <span className="text-sm text-slate-600">Limit: 1 submission per 72h</span>}
          </div>
        </form>
      )}
    </div>
  )
}
