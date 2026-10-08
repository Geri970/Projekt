// stats-data-report.js – az "Összesítő riport" számításai: a legfontosabb mutatók egy táblázatban.
// A hiányzó (nem betöltött) adatforrás sorai kimaradnak, így nem kerül hamis szám a riportba.

import { APPLICATION_STATUS } from '../../Shared/js/application-status.js';
import { formatRating } from '../../Shared/js/format.js';
import { countByStatus, getAverageFill, getAverageRating, getCapacityTotals, isSport } from './stats-data.js';
import { getStudentTotals } from './stats-data-students.js';

// data: { clubs, applications, users, notices } – bármelyik lehet null. Sorok: [terület, mutató, érték]
export function getReportRows({ clubs, applications, users, notices }) {
  const rows = [];

  if (clubs !== null) {
    const { capacity, occupied } = getCapacityTotals(clubs);
    const fill = getAverageFill(clubs);
    const rating = getAverageRating(clubs);
    rows.push(
      ['Szakkörök', 'Szakkörök száma', clubs.filter((club) => !isSport(club)).length],
      ['Szakkörök', 'Sportok száma', clubs.filter(isSport).length],
      ['Szakkörök', 'Összes férőhely', capacity],
      ['Szakkörök', 'Foglalt helyek', occupied],
      ['Szakkörök', 'Átlagos telítettség', fill === null ? '–' : `${fill}%`],
      ['Értékelések', 'Értékelések száma', clubs.reduce((total, club) => total + (club.ertekelesekSzama ?? 0), 0)],
      ['Értékelések', 'Átlagos értékelés', rating === null ? '–' : formatRating(rating)],
    );
  }
  if (applications !== null) {
    rows.push(
      ['Jelentkezések', 'Összes jelentkezés', applications.length],
      ['Jelentkezések', 'Döntésre vár', countByStatus(applications, APPLICATION_STATUS.PENDING)],
      ['Jelentkezések', 'Jóváhagyva', countByStatus(applications, APPLICATION_STATUS.APPROVED)],
      ['Jelentkezések', 'Elutasítva', countByStatus(applications, APPLICATION_STATUS.REJECTED)],
    );
  }
  if (users !== null && applications !== null) {
    const totals = getStudentTotals(users, applications);
    rows.push(
      ['Diákok', 'Diákok száma', totals.students],
      ['Diákok', 'Jelentkezett diák', totals.applied],
      ['Diákok', 'Még nem jelentkezett', totals.notApplied],
    );
  }
  if (notices !== null) {
    rows.push(['Hirdetmények', 'Hirdetmények száma', notices.length]);
  }
  return rows.map(([area, label, value]) => [{ text: area, header: true }, label, value]);
}
