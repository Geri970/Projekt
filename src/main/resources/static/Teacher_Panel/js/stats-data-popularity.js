// stats-data-popularity.js – a "Népszerűség" statisztikai oldal számításai (tiszta függvények).
// Kereslet = a szakkörre érkezett összes jelentkezés (az elutasítottakkal együtt), a felvétel = a jóváhagyottak.

import { APPLICATION_STATUS } from '../../Shared/js/application-status.js';
import { countByStatus, getFillPercent } from './stats-data.js';

const TOP_DEMAND_COUNT = 6;

// Szakkörönként a kereslet adatai, a legkeresettebb elöl: [{ club, total, approved, rejected }]
function getDemand(clubs, applications) {
  return clubs
    .map((club) => {
      const own = applications.filter(({ clubId }) => clubId === club.id);
      return {
        club,
        total: own.length,
        approved: countByStatus(own, APPLICATION_STATUS.APPROVED),
        rejected: countByStatus(own, APPLICATION_STATUS.REJECTED),
      };
    })
    .sort((first, second) => second.total - first.total || first.club.name.localeCompare(second.club.name, 'hu'));
}

// Csempék: összes jelentkezés, átlag szakkörönként, jelentkező nélküli és betelt szakkörök
export function getPopularityTotals(clubs, applications) {
  const demand = getDemand(clubs, applications);
  return {
    total: applications.length,
    average: clubs.length === 0 ? null : applications.length / clubs.length,
    withoutApplicants: demand.filter(({ total }) => total === 0).length,
    full: clubs.filter((club) => getFillPercent(club) >= 100).length,
  };
}

// A legkeresettebb szakkörök sáv-elemekként (a sáv hossza a legkeresettebbhez viszonyít)
export function getDemandBars(clubs, applications) {
  const top = getDemand(clubs, applications).slice(0, TOP_DEMAND_COUNT);
  const max = Math.max(1, ...top.map(({ total }) => total));
  return top.map(({ club, total }) => ({
    name: club.name,
    percent: Math.round((total / max) * 100),
    valueText: `${total} jelentkezés`,
  }));
}

// Ranglista táblázatsorai: hely, szakkör, jelentkezés, jóváhagyott, elutasítási arány
export function getDemandRows(clubs, applications) {
  return getDemand(clubs, applications).map(({ club, total, approved, rejected }, index) => [
    index + 1,
    { text: club.name, header: true },
    total,
    approved,
    total === 0 ? '–' : `${Math.round((rejected / total) * 100)}%`,
  ]);
}

// Azok a szakkörök, ahová még nem jelentkezett senki
export function getClubsWithoutApplicants(clubs, applications) {
  return getDemand(clubs, applications).filter(({ total }) => total === 0).map(({ club }) => club.name);
}

// A legkeresettebb szakkör neve (null, ha még egyik szakkörre sem jelentkezett senki)
export function getMostDemandedClubName(clubs, applications) {
  const [top] = getDemand(clubs, applications);
  return top === undefined || top.total === 0 ? null : top.club.name;
}
