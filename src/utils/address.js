// Remove apartment/unit numbers from a street address so a listing points to
// a building, not a specific home. "378 Weirfield St Apt 202, Brooklyn NY"
// becomes "378 Weirfield St, Brooklyn NY". Floor is collected separately.
const UNIT_PATTERNS = [
  // "Apt 202", "Apartment 4B", "Unit 3-F", "Suite 12", "Ste. 5", "Rm 7"
  /\b(?:apt|apartment|unit|suite|ste|rm|room)\.?\s*#?\s*(?=[a-z0-9-]*\d)[a-z0-9]+(?:-[a-z0-9]+)?\b/gi,
  // letter-only units: "Apt B", "Unit C"
  /\b(?:apt|apartment|unit)(?:\.|\s+|\s*#)\s*#?\s*[a-z]\b/gi,
  // "#4B", "# 12"
  /#\s*(?=[a-z0-9-]*\d)[a-z0-9]+(?:-[a-z0-9]+)?\b/gi,
]

export function stripUnit(address) {
  if (!address) return ''
  let out = String(address)
  for (const re of UNIT_PATTERNS) out = out.replace(re, ' ')
  return out
    .replace(/\s+,/g, ',') // " ," -> ","
    .replace(/,\s*,+/g, ',') // ",," -> ","
    .replace(/\s{2,}/g, ' ')
    .replace(/^[\s,]+|[\s,]+$/g, '')
}
