/**
 * Parse coordinates from raw "lat, lng" text, Google Maps URLs, or Yandex Maps URLs.
 * Returns { lat, lng } or null if no valid coordinates found.
 */
export function parseMapCoordinates(input) {
  if (!input || typeof input !== 'string') return null;
  const text = input.trim();
  if (!text) return null;

  // Yandex Maps: ?pt=lng,lat or ?ll=lng,lat (note: Yandex uses lng,lat order!)
  const yandexMatch = text.match(/[?&](?:pt|ll)=(-?\d{1,3}\.\d+)(?:,|%2C)(-?\d{1,3}\.\d+)/i);
  if (yandexMatch) {
    const lng = parseFloat(yandexMatch[1]);
    const lat = parseFloat(yandexMatch[2]);
    if (isValidLatLng(lat, lng)) return { lat, lng };
  }

  // Google Maps: @lat,lng or ?q=lat,lng or ?destination=lat,lng or ?point=lat,lng
  const googleMatch = text.match(/(?:@|[?&](?:q|query|destination|point)=)(-?\d{1,3}\.\d+)(?:,|%2C)(-?\d{1,3}\.\d+)/i);
  if (googleMatch) {
    const lat = parseFloat(googleMatch[1]);
    const lng = parseFloat(googleMatch[2]);
    if (isValidLatLng(lat, lng)) return { lat, lng };
  }

  // Plain "lat, lng" or "lat lng"
  const plainMatch = text.match(/^(-?\d{1,2}\.\d+)\s*[,;\s]\s*(-?\d{1,3}\.\d+)$/);
  if (plainMatch) {
    const lat = parseFloat(plainMatch[1]);
    const lng = parseFloat(plainMatch[2]);
    if (isValidLatLng(lat, lng)) return { lat, lng };
  }

  return null;
}

export function isValidLatLng(lat, lng) {
  return (
    Number.isFinite(lat) &&
    Number.isFinite(lng) &&
    lat >= -85 &&
    lat <= 85 &&
    lng >= -180 &&
    lng <= 180
  );
}

export function latLngToTile(lat, lng, zoom) {
  const n = Math.pow(2, zoom);
  const x = ((lng + 180) / 360) * n;
  const latRad = (lat * Math.PI) / 180;
  const y =
    ((1 - Math.log(Math.tan(latRad) + 1 / Math.cos(latRad)) / Math.PI) / 2) * n;
  return { x, y };
}

export function tileToLatLng(x, y, zoom) {
  const n = Math.pow(2, zoom);
  const lng = (x / n) * 360 - 180;
  const latRad = Math.atan(Math.sinh(Math.PI * (1 - (2 * y) / n)));
  const lat = (latRad * 180) / Math.PI;
  return { lat, lng };
}
