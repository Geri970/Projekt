// shell.js – az alkalmazás közös kerete a bejelentkezés utáni oldalakon:
// oldalsáv (számítógép), felső sáv és alsó menü (telefon).
// Az oldal csak három üres elemet ad (#app-sidebar, #app-topbar, #app-tabbar), a tartalmukat innen kapják.
//
// Biztonság: az innerHTML-be csak a lenti, fix (saját) szövegek kerülnek.
// A felhasználótól vagy a szervertől érkező szöveget (név stb.) mindig textContent-tel írjuk be.

import { iconUrl, assetUrl } from './paths.js';
import { wirePageLinks } from './page-links.js';
import { logOut } from './session.js';
import { fillPersonAvatar } from './person-avatar.js';
import { getShellCounters } from './shell-api.js';

// --- Menüpontok szerepkörönként ---
// page: az oldal kulcsa a paths.js-ben (amíg nincs ott, a pont "hamarosan" állapotú)
// tab: megjelenik-e a telefonos alsó menüben (tabLabel: rövidebb felirat ott)
// counter: melyik számláló jelenik meg mellette
const STUDENT_NAV = [
  { key: 'home', label: 'Főoldal', icon: 'home', page: 'studentHome', tab: true },
  { key: 'clubs', label: 'Szakkörök', icon: 'book', page: 'studentClubs', tab: true },
  { key: 'applications', label: 'Saját jelentkezéseim', tabLabel: 'Jelentkezés', icon: 'clipboard', page: 'studentApplications', tab: true },
  { key: 'ratings', label: 'Értékeléseim', icon: 'star', page: 'studentRatings' },
  { key: 'messages', label: 'Üzenetek', icon: 'message', page: 'studentMessages', tab: true, counter: 'messages' },
  { key: 'profile', label: 'Profil', icon: 'user', page: 'studentProfile', tab: true },
  { key: 'createSchool', label: 'Iskola létrehozása', icon: 'school', page: 'schoolForm', highlighted: true },
];

// Tanári menü (Figma: TApps oldalsáv). A page nélküli pontok az oldalaik elkészültéig "hamarosan" állapotúak.
const TEACHER_NAV = [
  { key: 'dashboard', label: 'Dashboard', icon: 'grid', page: 'teacherDashboard', tab: true },
  { key: 'clubs', label: 'Szakkörök', icon: 'book', page: 'teacherClubs', tab: true },
  { key: 'applications', label: 'Jelentkezések', icon: 'clipboard', page: 'teacherApplications', tab: true },
  { key: 'users', label: 'Diákok / Felhasználók', icon: 'users', page: 'teacherUsers' },
  { key: 'notices', label: 'Hirdetmények', icon: 'megaphone', page: 'teacherNotices' },
  { key: 'messages', label: 'Üzenetek', icon: 'message', page: 'teacherMessages', tab: true, counter: 'messages' },
  { key: 'stats', label: 'Statisztikák', icon: 'bar-chart', page: 'teacherStats' },
  { key: 'profile', label: 'Profil', icon: 'user', page: 'teacherProfile', tab: true },
];

// Admin menü (Figma: Sidebar, role=admin). A "Napló" az oldala elkészültéig "hamarosan" állapotú.
// logout: a telefonos alsó menüben "Kilépés" gomb (az adminnak nincs Profil oldala, ahová a kilépés elférne).
const ADMIN_NAV = [
  { key: 'dashboard', label: 'Dashboard', icon: 'grid', page: 'adminDashboard', tab: true },
  { key: 'requests', label: 'Iskolakérelmek', tabLabel: 'Kérelmek', icon: 'clipboard', page: 'adminRequests', tab: true, counter: 'pendingRequests' },
  { key: 'schools', label: 'Iskolák', icon: 'school', page: 'adminSchools', tab: true, counter: 'schoolAlerts' },
  { key: 'users', label: 'Felhasználók', icon: 'users', page: 'adminUsers', tab: true },
  { key: 'log', label: 'Napló', icon: 'clipboard', page: 'adminLog' },
  { key: 'security', label: 'Biztonság', icon: 'shield-check', page: 'adminSecurity' },
  { key: 'logout', label: 'Kilépés', icon: 'logout', tab: true, tabOnly: true, logout: true },
];

// A márkajelre és a profilra kattintva ide kerül a felhasználó (a menü page-kulcsaival egyezik)
const SHELL_LINKS_BY_ROLE = {
  DIAK: { home: 'studentHome', messages: 'studentMessages', profile: 'studentProfile' },
  TANAR: { home: 'teacherDashboard', messages: 'teacherMessages', profile: 'teacherProfile' },
  SUPERADMIN: { home: 'adminDashboard', messages: 'adminMessages', profile: 'adminSecurity' }, // az utóbbi kettő még nem létezik: "hamarosan"
};

const NAV_BY_ROLE = {
  DIAK: STUDENT_NAV,
  TANAR: TEACHER_NAV,
  SUPERADMIN: ADMIN_NAV,
};

const ROLE_LABELS = {
  DIAK: { text: 'Diák', modifier: 'student' },
  TANAR: { text: 'Tanár', modifier: 'teacher' },
  SUPERADMIN: { text: 'Admin', modifier: 'admin' },
};

// --- Nyilvános függvény ---

// activeKey: a menüpont kulcsa, amelyik az aktuális oldalt jelöli
// user: { id, username, role, avatar, avatarColor } (a session.js adja)
export function initAppShell({ activeKey, user, searchPlaceholder = 'Keresés...' }) {
  const navItems = NAV_BY_ROLE[user.role] ?? STUDENT_NAV;
  const links = SHELL_LINKS_BY_ROLE[user.role] ?? SHELL_LINKS_BY_ROLE.DIAK;

  document.querySelector('#app-sidebar').innerHTML = buildSidebar(navItems, activeKey, links);
  document.querySelector('#app-topbar').innerHTML = buildTopbar(searchPlaceholder, links);
  document.querySelector('#app-tabbar').innerHTML = buildTabbar(navItems, activeKey);

  fillUserDetails(user);
  wirePageLinks();
  initLogoutButton();
  initSearch();
  loadCounters(user);
}

// --- Felépítés (fix HTML sablonok) ---

function icon(name, extraClass = '') {
  return `<svg class="icon ${extraClass}" aria-hidden="true"><use href="${iconUrl(name)}"></use></svg>`;
}

function buildSidebar(navItems, activeKey, links) {
  const navLinks = navItems.filter((item) => !item.tabOnly).map((item) => `
      <a class="nav-link${item.highlighted ? ' nav-link--highlighted' : ''}" data-page-link="${item.page}"${currentAttribute(item, activeKey)}>
        ${icon(item.icon)}
        <span class="nav-link__label">${item.label}</span>
        ${item.counter ? `<span class="badge" data-counter="${item.counter}" hidden></span>` : ''}
        ${item.highlighted ? '<span class="nav-link__new">ÚJ</span>' : ''}
      </a>`).join('');

  return `
    <a class="sidebar__brand" data-page-link="${links.home}">
      <img class="sidebar__logo" src="${assetUrl('img/logo.svg')}" alt="">
      <span>
        <span class="sidebar__name">EduSphere</span>
        <span class="sidebar__slogan">Tanulj. Csatlakozz. Fejlődj!</span>
      </span>
    </a>
    <nav class="sidebar__nav" aria-label="Főmenü">${navLinks}
    </nav>
    <button class="sidebar__logout" type="button" data-logout>
      ${icon('logout')}Kijelentkezés
    </button>`;
}

function buildTopbar(searchPlaceholder, links) {
  return `
    <a class="topbar__logo" data-page-link="${links.home}" aria-label="EduSphere főoldal">
      <img src="${assetUrl('img/logo.svg')}" alt="" width="32" height="32">
      <span class="topbar__logo-name">Edu<span>Sphere</span></span>
    </a>

    <form class="topbar__search" id="topbar-search" role="search">
      ${icon('search')}
      <input type="search" name="query" aria-label="Keresés" placeholder="${searchPlaceholder}" autocomplete="off">
    </form>

    <button class="icon-button topbar__search-toggle" type="button" aria-label="Keresés megnyitása" aria-expanded="false" aria-controls="topbar-search">
      ${icon('search')}
    </button>

    <div class="topbar__spacer"></div>

    <div class="theme-toggle" role="group" aria-label="Megjelenítési mód">
      <button class="theme-toggle__button" type="button" data-theme="light" aria-label="Világos mód" aria-pressed="true">${icon('sun')}</button>
      <button class="theme-toggle__button" type="button" data-theme="dark" aria-label="Sötét mód" aria-pressed="false">${icon('moon')}</button>
    </div>

    <a class="icon-button" data-page-link="${links.messages}" aria-label="Értesítések">
      ${icon('bell')}
      <span class="badge badge--corner" data-counter="notifications" hidden></span>
    </a>
    <a class="icon-button topbar__messages" data-page-link="${links.messages}" aria-label="Üzenetek">
      ${icon('mail')}
    </a>

    <span class="topbar__divider" aria-hidden="true"></span>

    <div class="topbar__user">
      <p class="topbar__greeting" data-user-greeting></p>
      <span class="role-pill" data-user-role></span>
    </div>
    <a class="topbar__avatar-link" data-page-link="${links.profile}" aria-label="Profilom">
      <span class="avatar" data-user-initial aria-hidden="true"></span>
      ${icon('chevron-down', 'topbar__chevron')}
    </a>`;
}

function buildTabbar(navItems, activeKey) {
 const tabs = navItems.filter((item) => item.tab).map((item) => item.logout ? buildLogoutTab(item) : `
      <a class="tab" data-page-link="${item.page}"${currentAttribute(item, activeKey)}>
        <span class="tab__icon">
          ${icon(item.icon)}
          ${item.counter ? `<span class="badge badge--corner" data-counter="${item.counter}" hidden></span>` : ''}
        </span>
        <span>${item.tabLabel ?? item.label}</span>
      </a>`).join('');

  return `<div class="tabbar__list">${tabs}</div>`;
}

function buildLogoutTab(item) {
  return `
      <button class="tab" type="button" data-logout>
        <span class="tab__icon">${icon(item.icon)}</span>
        <span>${item.label}</span>
      </button>`;
}

// aria-current jelzi a képernyőolvasónak (és a CSS-nek), melyik az aktuális oldal
function currentAttribute(item, activeKey) {
  return item.key === activeKey ? ' aria-current="page"' : '';
}

// --- Működés ---

function fillUserDetails(user) {
  const role = ROLE_LABELS[user.role] ?? ROLE_LABELS.DIAK;
  const isStudent = user.role === 'DIAK';

  document.querySelector('[data-user-greeting]').textContent = isStudent ? `Szia, ${user.username}!` : user.username;
  fillPersonAvatar(document.querySelector('[data-user-initial]'), { name: user.username, ...user });

  const rolePill = document.querySelector('[data-user-role]');
  rolePill.textContent = role.text;
  rolePill.classList.add(`role-pill--${role.modifier}`);
}

function initLogoutButton() {
  document.querySelectorAll('[data-logout]').forEach((button) => button.addEventListener('click', logOut));
}

// A keresőmező nem szűr maga: "shell:search" eseményt küld, amit az oldal tetszése szerint kezel.
// Így a keret nem függ az oldal tartalmától.
function initSearch() {
  const form = document.querySelector('#topbar-search');
  const input = form.elements.query;
  const toggle = document.querySelector('.topbar__search-toggle');
  const topbar = document.querySelector('#app-topbar');

  input.addEventListener('input', () => {
    document.dispatchEvent(new CustomEvent('shell:search', { detail: input.value.trim() }));
  });
  form.addEventListener('submit', (event) => event.preventDefault());

  // Telefonon a keresőmező alapból rejtett, a nagyító gomb nyitja és zárja
  toggle.addEventListener('click', () => {
    const isOpen = topbar.classList.toggle('is-search-open');
    toggle.setAttribute('aria-expanded', String(isOpen));
    if (isOpen) {
      input.focus();
    }
  });
}

async function loadCounters(user) {
  let counters;
  try {
    counters = await getShellCounters(user);
  } catch (error) {
    return; // a számlálók nem létfontosságúak
  }

  document.querySelectorAll('[data-counter]').forEach((badge) => {
    const count = counters[badge.dataset.counter] ?? 0;
    badge.textContent = count;
    badge.hidden = count === 0;
  });
}

