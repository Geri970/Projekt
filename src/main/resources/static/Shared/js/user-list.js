// user-list.js – a felhasználólista tiszta logikája (szűrés, számlálás). Nem nyúl a DOM-hoz.

export const USER_FILTERS = { ALL: 'ALL', STUDENTS: 'DIAK', TEACHERS: 'TANAR', ADMINS: 'SUPERADMIN', BANNED: 'BANNED' };

// Pl. { students: 245, teachers: 12, admins: 1, banned: 2 }
export function countUsers(users) {
  return {
    students: users.filter(({ role }) => role === 'DIAK').length,
    teachers: users.filter(({ role }) => role === 'TANAR').length,
    admins: users.filter(({ role }) => role === 'SUPERADMIN').length,
    banned: users.filter(({ banned }) => banned).length,
  };
}

function matchesFilter(user, filter) {
  if (filter === USER_FILTERS.ALL) {
    return true;
  }
  return filter === USER_FILTERS.BANNED ? user.banned : user.role === filter;
}

// query: a felső sávba írt szöveg (név vagy e-mail). A legújabb regisztráció elöl (az ISO dátum szövegként is rendezhető).
export function filterUsers(users, { filter, query }) {
  const normalizedQuery = query.trim().toLowerCase();

  return users
    .filter((user) => matchesFilter(user, filter))
    .filter((user) => normalizedQuery === ''
      || user.name.toLowerCase().includes(normalizedQuery)
      || user.email.toLowerCase().includes(normalizedQuery))
    .sort((first, second) => second.createdAt.localeCompare(first.createdAt));
}
