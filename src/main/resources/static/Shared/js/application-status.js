// application-status.js – a jelentkezés állapotának megjelenítése (a diák és a tanári oldalak közös).

// A jelentkezés állapotai (a szerver ugyanezeket a szövegeket tárolja).
export const APPLICATION_STATUS = {
  APPROVED: 'JOVAHAGYVA',
  PENDING: 'FUGGOBEN',
  REJECTED: 'ELUTASITVA',
};

const STATUS_VIEWS = {
  [APPLICATION_STATUS.APPROVED]: { label: 'Jóváhagyva', modifier: 'success' },
  [APPLICATION_STATUS.PENDING]: { label: 'Függőben', modifier: 'warning' },
  [APPLICATION_STATUS.REJECTED]: { label: 'Elutasítva', modifier: 'danger' },
};

// Ismeretlen vagy hiányzó állapot esetén ez látszik
const DEFAULT_STATUS_VIEW = { label: 'Jelentkezve', modifier: 'neutral' };

export function getStatusView(application) {
  return STATUS_VIEWS[application.statusz] ?? DEFAULT_STATUS_VIEW;
}
