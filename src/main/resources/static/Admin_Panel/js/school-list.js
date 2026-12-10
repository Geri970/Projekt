// school-list.js – az iskolák listájának tiszta logikája (összefésülés, szűrés, számlálás). Nem nyúl a DOM-hoz.

export const SCHOOL_FILTERS = { ALL: 'ALL', ACTIVE: 'ACTIVE', NO_TEACHER: 'NO_TEACHER', SUSPENDED: 'SUSPENDED' };

const SUSPENDED_STATUS = 'SUSPENDED';

export function isSuspended(school) {
  return school.statusz === SUSPENDED_STATUS;
}

// A jóváhagyott iskolák (számokkal) és a kérelmek (igazgató, jóváhagyás ideje) összefésülése az iskola azonosítója alapján.
// Pl. { id, name, varos, omAzonosito, tanarokSzama, diakokSzama, igazgatoNev, decidedAt }
export function mergeSchools(schools, requests) {
  const requestBySchool = new Map(requests.map((request) => [request.id, request]));

  return schools.map((school) => ({
    ...school,
    igazgatoNev: requestBySchool.get(school.id)?.igazgatoNev ?? null,
    decidedAt: requestBySchool.get(school.id)?.decidedAt ?? null,
  }));
}

// Csak az aktív (nem felfüggesztett) iskola számít "tanár nélkül"-inek
export function hasNoTeacher(school) {
  return !isSuspended(school) && school.tanarokSzama === 0;
}

function matchesFilter(school, filter) {
  switch (filter) {
    case SCHOOL_FILTERS.ACTIVE: return !isSuspended(school);
    case SCHOOL_FILTERS.NO_TEACHER: return hasNoTeacher(school);
    case SCHOOL_FILTERS.SUSPENDED: return isSuspended(school);
    default: return true;
  }
}

// query: név, település vagy OM azonosító. A legutóbb jóváhagyott elöl (az ISO dátum szövegként is rendezhető).
export function filterSchools(schools, { filter, query }) {
  const normalizedQuery = query.trim().toLowerCase();

  return schools
    .filter((school) => matchesFilter(school, filter))
    .filter((school) => normalizedQuery === ''
      || [school.name, school.varos, school.omAzonosito].some((text) => (text ?? '').toLowerCase().includes(normalizedQuery)))
    .sort((first, second) => (second.decidedAt ?? '').localeCompare(first.decidedAt ?? ''));
}
