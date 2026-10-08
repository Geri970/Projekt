// dashboard-data.js – a Dashboard számításai (népszerűség, friss elemek, megoszlás). Nem nyúl a DOM-hoz.

import { APPLICATION_STATUS } from '../../Shared/js/application-status.js';
import { toPercentSlices } from './percent.js';

const POPULAR_COUNT = 5;
const RECENT_COUNT = 5;
const SHARE_VISIBLE_CLUBS = 4; // a többi "Egyéb" néven összevonva jelenik meg

// A jelentkezések közül az aktívak (az elutasított nem számít)
export function countActiveApplications(applications) {
  return applications.filter(({ statusz }) => statusz !== APPLICATION_STATUS.REJECTED).length;
}

// Pl. { clubs: 12, sports: 8 }
export function countClubsByCategory(clubs) {
  const sports = clubs.filter(({ kategoria }) => kategoria === 'SPORT').length;
  return { clubs: clubs.length - sports, sports };
}

// A legtöbb jelentkezővel rendelkező szakkörök, csökkenő sorrendben
export function getPopularClubs(clubs) {
  return [...clubs]
    .sort((first, second) => second.jelentkezokSzama - first.jelentkezokSzama)
    .slice(0, POPULAR_COUNT);
}

// A legfrissebb jelentkezések (az ISO dátum szövegként is helyesen rendezhető)
export function getRecentApplications(applications) {
  return [...applications]
    .sort((first, second) => second.jelentkezesDatum.localeCompare(first.jelentkezesDatum))
    .slice(0, RECENT_COUNT);
}

// A szakkörök részesedése az összes jelentkezésből: [{ name, percent }], a százalékok összege 100.
// Üres lista, ha még nincs jelentkezés.
export function getApplicationShare(clubs) {
  const sorted = [...clubs].sort((first, second) => second.jelentkezokSzama - first.jelentkezokSzama);
  const visible = sorted.slice(0, SHARE_VISIBLE_CLUBS).map(({ name, jelentkezokSzama }) => ({ name, count: jelentkezokSzama }));
  const otherCount = sorted.slice(SHARE_VISIBLE_CLUBS).reduce((sum, club) => sum + club.jelentkezokSzama, 0);

  return toPercentSlices(otherCount > 0 ? [...visible, { name: 'Egyéb', count: otherCount }] : visible);
}

// A legutóbb regisztrált felhasználók
export function getNewestUsers(users, count) {
  return [...users]
    .sort((first, second) => second.createdAt.localeCompare(first.createdAt))
    .slice(0, count);
}

// A legfrissebb hirdetmények
export function getLatestNotices(notices, count) {
  return [...notices]
    .sort((first, second) => second.createdAt.localeCompare(first.createdAt))
    .slice(0, count);
}
