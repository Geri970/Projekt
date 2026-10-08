// school-situation.js – a diák iskolával kapcsolatos helyzetének összefoglalása a két oldal közös használatára.
// Csak számol, a DOM-hoz nem nyúl. Mindkét lista a szervertől "legújabb elöl" sorrendben érkezik.

export const MEMBERSHIP_STATUS = { PENDING: 'PENDING', ACTIVE: 'ACTIVE', REJECTED: 'REJECTED' };
export const SCHOOL_STATUS = { PENDING: 'PENDING', APPROVED: 'APPROVED', REJECTED: 'REJECTED' };

const findByStatus = (items, status, key) => items.find((item) => item[key] === status) ?? null;

// memberships: a csatlakozási kérelmek, founded: az alapítási kérelmek.
// Visszaad: { active, pending, rejected, foundingPending, latestRequest } – mindegyik egy elem vagy null.
// latestRequest: a legutóbbi alapítási kérelem (állapottól függetlenül).
export function describeSituation(memberships, founded) {
  return {
    active: findByStatus(memberships, MEMBERSHIP_STATUS.ACTIVE, 'status'),
    pending: findByStatus(memberships, MEMBERSHIP_STATUS.PENDING, 'status'),
    rejected: findByStatus(memberships, MEMBERSHIP_STATUS.REJECTED, 'status'),
    foundingPending: findByStatus(founded, SCHOOL_STATUS.PENDING, 'statusz'),
    latestRequest: founded[0] ?? null,
  };
}

// Miért nem küldhet most új kérelmet? Üres szöveg, ha küldhet.
export function getBlockReason(situation) {
  if (situation.active !== null) {
    return `Már tagja vagy ennek az iskolának: ${situation.active.schoolName}.`;
  }
  if (situation.pending !== null) {
    return `Függő csatlakozási kérelmed van (${situation.pending.schoolName}). Várd meg a döntést, vagy vond vissza.`;
  }
  if (situation.foundingPending !== null) {
    return `Az iskola-alapítási kérelmed (${situation.foundingPending.name}) még elbírálásra vár.`;
  }
  return '';
}

// A pirulák szövege és színe (a status-pill--{modifier} osztályokhoz)
const MEMBERSHIP_VIEWS = {
  PENDING: { label: 'Elbírálás alatt', modifier: 'warning' },
  ACTIVE: { label: 'Tag', modifier: 'success' },
  REJECTED: { label: 'Elutasítva', modifier: 'danger' },
};
const SCHOOL_VIEWS = {
  PENDING: { label: 'Elbírálás alatt', modifier: 'warning' },
  APPROVED: { label: 'Jóváhagyva', modifier: 'success' },
  REJECTED: { label: 'Elutasítva', modifier: 'danger' },
};
const UNKNOWN_VIEW = { label: 'Ismeretlen', modifier: 'neutral' };

export const getMembershipView = ({ status }) => MEMBERSHIP_VIEWS[status] ?? UNKNOWN_VIEW;
export const getSchoolView = ({ statusz }) => SCHOOL_VIEWS[statusz] ?? UNKNOWN_VIEW;
