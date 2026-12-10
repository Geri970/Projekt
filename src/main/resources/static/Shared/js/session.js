// session.js – a bejelentkezett felhasználó nyilvántartása a böngészőben.
// A back-end projekt meglévő oldalai (pl. user.html) a localStorage "user" kulcsát olvassák
// (a felhasználónevet), ezért mi is ide írjuk. Az azonosító és a szerepkör külön kulcsba kerül.
// Figyelem: ez csak megjelenítésre és átirányításra jó, jogosultság-védelemnek nem. Azt a szerver oldja meg.
// A szerver belépéskor aláírt tokent (JWT) ad; ezt az http.js minden hívásban elküldi, itt csak tároljuk.

import { pageUrl } from './paths.js';

const USER_STORAGE_KEY = 'user';
const ID_STORAGE_KEY = 'userId';
const ROLE_STORAGE_KEY = 'role';
const AVATAR_STORAGE_KEY = 'avatar';
const AVATAR_COLOR_STORAGE_KEY = 'avatarColor';
const TOKEN_STORAGE_KEY = 'token';

// Szerepkör -> az a felület, ahová belépés után kerül.
const HOME_PAGE_BY_ROLE = {
  DIAK: 'studentHome',
  TANAR: 'teacherDashboard',
  SUPERADMIN: 'adminDashboard',
};

// A diák felület oldalai: a tanár és az admin nem látja őket, a saját főoldalára kerül
export const STUDENT_PAGE_ROLES = ['DIAK'];

// avatar, avatarColor: a profilkép kulcsa és színe (elhagyható); a felső sáv ezt mutatja
// token: csak belépéskor / regisztrációkor érkezik; ha nincs megadva, a meglévő token megmarad (pl. profilmentésnél)
export function saveLoggedInUser({ id, username, role, avatar = null, avatarColor = null, token = null }) {
  localStorage.setItem(USER_STORAGE_KEY, username);
  localStorage.setItem(ID_STORAGE_KEY, String(id));
  localStorage.setItem(ROLE_STORAGE_KEY, role);
  setOrRemove(AVATAR_STORAGE_KEY, avatar);
  setOrRemove(AVATAR_COLOR_STORAGE_KEY, avatarColor);
  if (token) {
    localStorage.setItem(TOKEN_STORAGE_KEY, token);
  }
}

// Null, ha nincs bejelentkezés
export function getAuthToken() {
  return localStorage.getItem(TOKEN_STORAGE_KEY);
}

function setOrRemove(key, value) {
  if (value) {
    localStorage.setItem(key, value);
  } else {
    localStorage.removeItem(key);
  }
}

// Null, ha senki nincs bejelentkezve
export function getLoggedInUser() {
  const username = localStorage.getItem(USER_STORAGE_KEY);
  if (!username) {
    return null;
  }
  return {
    id: Number(localStorage.getItem(ID_STORAGE_KEY)),
    username,
    role: localStorage.getItem(ROLE_STORAGE_KEY),
    avatar: localStorage.getItem(AVATAR_STORAGE_KEY),
    avatarColor: localStorage.getItem(AVATAR_COLOR_STORAGE_KEY),
  };
}

export function clearLoggedInUser() {
  localStorage.removeItem(USER_STORAGE_KEY);
  localStorage.removeItem(ID_STORAGE_KEY);
  localStorage.removeItem(ROLE_STORAGE_KEY);
  localStorage.removeItem(AVATAR_STORAGE_KEY);
  localStorage.removeItem(AVATAR_COLOR_STORAGE_KEY);
  localStorage.removeItem(TOKEN_STORAGE_KEY);
}

// Ismeretlen szerepkör esetén a diák felület a biztonságos alapértelmezés
export function getHomeUrlForRole(role) {
  return pageUrl(HOME_PAGE_BY_ROLE[role] ?? HOME_PAGE_BY_ROLE.DIAK);
}

// Védett oldalakon hívjuk: bejelentkezés nélkül a belépő oldalra küld, különben visszaadja a felhasználót.
// allowedRoles: ha meg van adva, más szerepkörű felhasználót a saját főoldalára küld (pl. diák a tanári oldalról).
// Ez csak az oldal védelme, a valódi védelem a szerveré (token nélkül minden /api hívás 401-et kap).
export function requireLoggedInUser(allowedRoles = null) {
  const user = getLoggedInUser();
  if (user === null) {
    window.location.replace(pageUrl('login'));
    return null;
  }
  if (allowedRoles !== null && !allowedRoles.includes(user.role)) {
    window.location.replace(getHomeUrlForRole(user.role));
    return null;
  }
  return user;
}

export function logOut() {
  clearLoggedInUser();
  window.location.assign(pageUrl('login'));
}
