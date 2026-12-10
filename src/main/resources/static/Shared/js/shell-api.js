// shell-api.js – a keret (oldalsáv, felső sáv) számlálói.

import { USE_FAKE_BACKEND } from './config.js';
import { fakeDelay, getJson } from './http.js';

// Az admin számlálói valódi adatból jönnek (az admin statisztika végpontjából):
//   pendingRequests – függő iskolakérelmek, schoolAlerts – tanár nélküli iskolák.
// TODO-BACKEND: a diák / tanár számlálóihoz (olvasatlan üzenet, értesítés) még nincs végpont (üzenet funkció nincs).
//   Javaslat: GET /api/me/counters  ->  { "messages": 3, "notifications": 2 }
// Hiba esetén a számlálók egyszerűen nem jelennek meg, az oldal működik tovább.
export async function getShellCounters(user) {
  if (user.role === 'SUPERADMIN') {
    return getAdminCounters(user.id);
  }
  if (USE_FAKE_BACKEND) {
    await fakeDelay(150);
    return { messages: 3, notifications: 2 };
  }
  throw new Error(`Nincs még végpont a számlálókhoz (felhasználó: ${user.id})`);
}

async function getAdminCounters(adminId) {
  if (USE_FAKE_BACKEND) {
    await fakeDelay(150);
    return { pendingRequests: 2, schoolAlerts: 1 };
  }
  const stats = await getJson(`/admin/stats?actorId=${adminId}`);
  return { pendingRequests: stats.pendingRequests, schoolAlerts: stats.schoolsWithoutTeacher.length };
}
