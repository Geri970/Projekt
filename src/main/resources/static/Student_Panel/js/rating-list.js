// rating-list.js – melyik szakkört értékelheti még a diák, és a leadott értékelések sorrendje (tiszta függvények).

import { APPLICATION_STATUS } from '../../Shared/js/application-status.js';

// Csak olyan szakkört lehet értékelni, amire a diák jelentkezése jóváhagyott (JOVAHAGYVA), és még nem értékelte.
// A függőben lévő és az elutasított jelentkezés nem elég. A szerver is ellenőrzi.
export function getRateableClubs(applications, clubs, ratings) {
  const approvedClubIds = new Set(applications
    .filter((application) => application.statusz === APPLICATION_STATUS.APPROVED)
    .map((application) => application.clubId));
  const ratedClubIds = new Set(ratings.map((rating) => rating.clubId));

  return clubs
    .filter((club) => approvedClubIds.has(club.id) && !ratedClubIds.has(club.id))
    .sort((a, b) => a.name.localeCompare(b.name, 'hu'));
}

// A legfrissebb értékelés elöl
export function sortRatingsNewestFirst(ratings) {
  return [...ratings].sort((a, b) => b.createdAt.localeCompare(a.createdAt));
}
