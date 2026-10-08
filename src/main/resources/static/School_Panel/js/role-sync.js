// role-sync.js – a szerepkör egyeztetése a szerverrel.
// Iskola-alapítás jóváhagyásakor a diák tanár lesz, de a böngészőben még a régi szerepkör van eltárolva.
// Ha a szerver mást mond, frissítjük a tárolt adatot és átirányítunk a megfelelő főoldalra.
// Figyelem: ez kényelmi funkció, a jogosultságot a szerver dönti el (JWT-ig a kliens állítása nem hiteles).

import { getAccount } from '../../Profile_Panel/js/api.js';
import { getHomeUrlForRole, getLoggedInUser, saveLoggedInUser } from '../../Shared/js/session.js';

// redirectUrl: ide irányít, ha a szerepkör megváltozott (alapból az új szerepkör főoldala).
// Visszaad: true, ha átirányítás indult (ilyenkor az oldal ne töltsön tovább)
export async function syncRoleWithServer(user, redirectUrl = null) {
  try {
    const account = await getAccount(user.id);
    if (account.role === user.role) {
      return false;
    }
    saveLoggedInUser({ ...getLoggedInUser(), role: account.role });
    window.location.replace(redirectUrl ?? getHomeUrlForRole(account.role));
    return true;
  } catch {
    // Ha a szerver nem érhető el, az oldal saját hibakezelése úgyis jelzi a gondot
    return false;
  }
}
