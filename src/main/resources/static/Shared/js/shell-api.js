// shell-api.js – a keret (oldalsáv, felső sáv) számlálói: olvasatlan üzenetek és értesítések.

import { USE_FAKE_BACKEND } from './config.js';
import { fakeDelay } from './http.js';

// TODO-BACKEND: ehhez még nincs végpont (üzenet/értesítés funkció a back-endben nincs).
//   Javaslat: GET /api/me/counters  ->  { "messages": 3, "notifications": 2 }
// Hiba esetén a számlálók egyszerűen nem jelennek meg, az oldal működik tovább.
export async function getShellCounters(userId) {
  if (USE_FAKE_BACKEND) {
    await fakeDelay(150);
    return { messages: 3, notifications: 2 };
  }
  throw new Error(`Nincs még végpont a számlálókhoz (felhasználó: ${userId})`);
}
