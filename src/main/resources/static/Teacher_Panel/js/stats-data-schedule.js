// stats-data-schedule.js – az "Időpontok" statisztikai oldal számításai.
// A szakkör időpontja szabad szöveg (pl. "Kedd 15:00–17:00"), ezért a napot és a kezdési időt szövegből olvassuk ki;
// ami nem értelmezhető, azt külön jelezzük, és a napi / idősáv statisztikából kihagyjuk.

const WEEKDAYS = ['Hétfő', 'Kedd', 'Szerda', 'Csütörtök', 'Péntek', 'Szombat', 'Vasárnap'];
const TIME_SLOTS = [
  { name: 'Délelőtt (12 óra előtt)', fromMinutes: 0 },
  { name: 'Kora délután (12–15)', fromMinutes: 12 * 60 },
  { name: 'Délután (15–17)', fromMinutes: 15 * 60 },
  { name: 'Késő délután (17 órától)', fromMinutes: 17 * 60 },
];

// "Kedd 15:00–17:00" -> { day: 1, minutes: 900 }; ami nem olvasható ki, az null
export function parseSchedule(text) {
  const normalized = (text ?? '').toLocaleLowerCase('hu');
  const day = WEEKDAYS.findIndex((name) => normalized.includes(name.toLocaleLowerCase('hu').slice(0, 4)));
  const time = /(\d{1,2})[:.](\d{2})/.exec(normalized);
  return {
    day: day === -1 ? null : day,
    minutes: time === null ? null : Number(time[1]) * 60 + Number(time[2]),
  };
}

function withSchedule(clubs) {
  return clubs.map((club) => ({ club, ...parseSchedule(club.idopont) }));
}

function formatTime(minutes) {
  return `${String(Math.floor(minutes / 60)).padStart(2, '0')}:${String(minutes % 60).padStart(2, '0')}`;
}

// Csempék: foglalkozási napok száma, a legforgalmasabb nap, a legkorábbi kezdés, a helyszínek száma
export function getScheduleTotals(clubs) {
  const scheduled = withSchedule(clubs);
  const perDay = WEEKDAYS.map((name, day) => ({ name, count: scheduled.filter((item) => item.day === day).length }));
  const busiest = perDay.reduce((best, item) => (item.count > best.count ? item : best), { name: null, count: 0 });
  const starts = scheduled.map(({ minutes }) => minutes).filter((minutes) => minutes !== null);

  return {
    days: perDay.filter(({ count }) => count > 0).length,
    busiestDay: busiest.name,
    earliest: starts.length === 0 ? null : formatTime(Math.min(...starts)),
    places: new Set(clubs.map(({ helyszin }) => helyszin)).size,
  };
}

function toBars(items, unit) {
  const max = Math.max(1, ...items.map(({ count }) => count));
  return items.map(({ name, count }) => ({
    name,
    percent: Math.round((count / max) * 100),
    valueText: `${count} ${unit}`,
  }));
}

// Hány szakkör van az egyes napokon (hétfőtől vasárnapig)
export function getClubsPerDayBars(clubs) {
  const scheduled = withSchedule(clubs);
  return toBars(WEEKDAYS.map((name, day) => ({ name, count: scheduled.filter((item) => item.day === day).length })), 'szakkör');
}

// Hány hely van foglalva az egyes napokon
export function getSeatsPerDayBars(clubs) {
  const scheduled = withSchedule(clubs);
  return toBars(WEEKDAYS.map((name, day) => ({
    name,
    count: scheduled.filter((item) => item.day === day).reduce((total, { club }) => total + club.jelentkezokSzama, 0),
  })), 'hely');
}

// Hány szakkör kezdődik az egyes idősávokban
export function getTimeSlotBars(clubs) {
  const starts = withSchedule(clubs).map(({ minutes }) => minutes).filter((minutes) => minutes !== null);
  return toBars(TIME_SLOTS.map((slot, index) => {
    const until = TIME_SLOTS[index + 1]?.fromMinutes ?? Infinity;
    return { name: slot.name, count: starts.filter((minutes) => minutes >= slot.fromMinutes && minutes < until).length };
  }), 'szakkör');
}

// Heti órarend: nap és kezdési idő szerint rendezve; a nem értelmezhető időpont a végére kerül
export function getTimetableRows(clubs) {
  return withSchedule(clubs)
    .sort((first, second) => (first.day ?? 99) - (second.day ?? 99) || (first.minutes ?? 0) - (second.minutes ?? 0))
    .map(({ club, day }) => [
      { text: day === null ? '–' : WEEKDAYS[day], header: true },
      club.idopont,
      club.name,
      club.helyszin,
    ]);
}
