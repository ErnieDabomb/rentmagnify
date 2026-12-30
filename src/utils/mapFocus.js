// The site is about New York City rents. When framing a map around listings,
// focus on the NYC area if any listings are there, so one approved listing in
// another city doesn't zoom the whole map out to the Northeast. Listings
// elsewhere still show on the map when you pan or zoom out.
const NYC_AREA = { south: 40.45, north: 41.0, west: -74.35, east: -73.65 }

const hasCoords = (p) => Number.isFinite(p?.lat) && Number.isFinite(p?.lng)

export function inNycArea(p) {
  return hasCoords(p)
    && p.lat >= NYC_AREA.south && p.lat <= NYC_AREA.north
    && p.lng >= NYC_AREA.west && p.lng <= NYC_AREA.east
}

// Points to frame the map around: the NYC-area ones if there are any,
// otherwise every point that has coordinates.
export function focusPoints(points) {
  const located = (points || []).filter(hasCoords)
  const local = located.filter(inNycArea)
  return local.length ? local : located
}
