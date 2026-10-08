// club-schedule.js – a szakkör időpontja a szerveren egy szöveg (pl. "Kedd 15:00–17:00"),
// az űrlapon három mező (nap, kezdés, vége). Ez a fájl a kettő közti átalakítást végzi.

export const DAYS = ['Hétfő', 'Kedd', 'Szerda', 'Csütörtök', 'Péntek', 'Szombat', 'Vasárnap'];

// A szerveren tárolt formátum: "Kedd 15:00–17:00" (hosszú gondolatjel)
export function formatSchedule({ day, start, end }) {
  return `${day} ${start}–${end}`;
}

// Régi, szabadon beírt időpontok is előfordulhatnak (pl. "Hétfő 15:00"), ezért a vége elhagyható.
// Null, ha a szöveg nem alakítható át (akkor az űrlap üresen indul az időpont mezőin).
export function parseSchedule(text) {
  const match = /^(\S+)\s+(\d{1,2}:\d{2})(?:\s*[–-]\s*(\d{1,2}:\d{2}))?$/.exec(text.trim());

  if (match === null || !DAYS.includes(match[1])) {
    return null;
  }
  return {
    day: match[1],
    start: padTime(match[2]),
    end: match[3] === undefined ? '' : padTime(match[3]),
  };
}

// A <input type="time"> csak "HH:MM"-et fogad el ("9:05" helyett "09:05")
function padTime(time) {
  return time.padStart(5, '0');
}
