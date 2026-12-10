// log-labels.js – a naplóbejegyzések műveleteinek magyar feliratai, színei és csoportjai (a kulcsok a szerver AuditAction-jével egyeznek).

export const LOG_CATEGORIES = { ALL: 'ALL', SCHOOLS: 'SCHOOLS', USERS: 'USERS', SECURITY: 'SECURITY' };

const ACTION_VIEWS = {
  SCHOOL_APPROVED: { label: 'Iskola elfogadva', modifier: 'success', category: LOG_CATEGORIES.SCHOOLS },
  SCHOOL_REJECTED: { label: 'Iskola elutasítva', modifier: 'danger', category: LOG_CATEGORIES.SCHOOLS },
  SCHOOL_SUSPENDED: { label: 'Iskola felfüggesztve', modifier: 'warning', category: LOG_CATEGORIES.SCHOOLS },
  SCHOOL_UNSUSPENDED: { label: 'Felfüggesztés feloldva', modifier: 'success', category: LOG_CATEGORIES.SCHOOLS },
  ROLE_GRANTED: { label: 'Tanári rang megadva', modifier: 'success', category: LOG_CATEGORIES.USERS },
  ROLE_REVOKED: { label: 'Rang megvonva', modifier: 'danger', category: LOG_CATEGORIES.USERS },
  USER_BANNED: { label: 'Felhasználó letiltva', modifier: 'danger', category: LOG_CATEGORIES.USERS },
  USER_UNBANNED: { label: 'Tiltás feloldva', modifier: 'success', category: LOG_CATEGORIES.USERS },
  USER_DELETED: { label: 'Fiók törölve', modifier: 'danger', category: LOG_CATEGORIES.USERS },
  ADMIN_LOGIN: { label: 'Admin belépés', modifier: 'neutral', category: LOG_CATEGORIES.SECURITY },
  LOGIN_2FA_FAILED: { label: 'Hibás 2FA-kód', modifier: 'danger', category: LOG_CATEGORIES.SECURITY },
  TWO_FACTOR_ENABLED: { label: '2FA bekapcsolva', modifier: 'success', category: LOG_CATEGORIES.SECURITY },
  TWO_FACTOR_DISABLED: { label: '2FA kikapcsolva', modifier: 'warning', category: LOG_CATEGORIES.SECURITY },
};

// Ismeretlen kulcsnál (pl. a szerver újabb műveletet vezetett be) a kulcs maga a felirat, így a bejegyzés nem tűnik el
export function getActionView(action) {
  return ACTION_VIEWS[action] ?? { label: action, modifier: 'neutral', category: LOG_CATEGORIES.ALL };
}
