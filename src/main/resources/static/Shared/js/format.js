// format.js – megjelenítési formátumok (szám, dátum), hogy minden oldalon ugyanúgy nézzenek ki.

export function formatRating(rating) {
  return rating == null ? '–' : rating.toFixed(1);
}

// Pl. "2025. 09. 08."
export function formatDate(isoDateTime) {
  return new Date(isoDateTime).toLocaleDateString('hu-HU', { year: 'numeric', month: '2-digit', day: '2-digit' });
}

// Pl. "2026. 09. 29. 15:42"
export function formatDateTime(isoDateTime) {
  const date = new Date(isoDateTime);
  const day = date.toLocaleDateString('hu-HU', { year: 'numeric', month: '2-digit', day: '2-digit' });
  const time = date.toLocaleTimeString('hu-HU', { hour: '2-digit', minute: '2-digit' });
  return `${day} ${time}`;
}

// Pl. "1,2 MB", "340 KB"
export function formatFileSize(bytes) {
  if (bytes >= 1024 * 1024) {
    return `${(bytes / (1024 * 1024)).toFixed(1).replace('.', ',')} MB`;
  }
  return `${Math.max(1, Math.round(bytes / 1024))} KB`;
}

// Pl. "09. 12." (év nélkül, a friss bejegyzések mellett)
export function formatShortDate(isoDateTime) {
  return new Date(isoDateTime).toLocaleDateString('hu-HU', { month: '2-digit', day: '2-digit' });
}

const MINUTE = 60 * 1000;
const HOUR = 60 * MINUTE;
const DAY = 24 * HOUR;

// Pl. "2 perce", "3 órája", "Tegnap", ennél régebben a dátum. A jövőbeli időpont (órák eltérése) "Most".
export function formatTimeAgo(isoDateTime, now = new Date()) {
  const elapsed = now - new Date(isoDateTime);

  if (elapsed < MINUTE) {
    return 'Most';
  }
  if (elapsed < HOUR) {
    return `${Math.floor(elapsed / MINUTE)} perce`;
  }
  if (elapsed < DAY) {
    return `${Math.floor(elapsed / HOUR)} órája`;
  }
  if (elapsed < 2 * DAY) {
    return 'Tegnap';
  }
  return formatDate(isoDateTime);
}
