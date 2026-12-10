// stats-page.js – a Statisztikák hub és az összes statisztikai aloldal közös vezérlője.
// Az oldal csak azt írja le (config), hogy milyen adatforrásokra van szüksége és melyik panelt hogyan rajzolja ki;
// a belépés, a menü, a párhuzamos betöltés, a panelenkénti hiba/üres állapot és az újrapróbálás itt van, egyszer.
//
// config:
//   sources:  { név: (user) => Promise }          – az oldal adatforrásai
//   panels:   [{ selector, needs: ['név'], render(data, panel, { onResize }) -> van-e tartalom }]
//   tiles:    (data) => csempék értékei (a [data-stat] elemek), a hiányzó adat null
//   onLoaded: (data) => void                      – opcionális, minden sikeres/részleges betöltés után

import { requireLoggedInUser } from '../../Shared/js/session.js';
import { initAppShell } from '../../Shared/js/shell.js';
import { wirePageLinks } from '../../Shared/js/page-links.js';
import { describeError } from '../../Shared/js/feedback.js';
import { renderStats, setPanelState } from './stats-views.js';

export async function startStatsPage({ sources, panels, tiles, onLoaded }) {
  const user = requireLoggedInUser(['TANAR']);
  if (user === null) {
    return; // átirányítás folyamatban
  }
  const page = document.querySelector('#teacher-page');
  const pageError = document.querySelector('#page-error');
  const redrawCallbacks = new Map();

  initAppShell({ activeKey: 'stats', user });
  wirePageLinks();
  document.querySelector('#page-error-retry').addEventListener('click', load);
  window.addEventListener('resize', () => redrawCallbacks.forEach((redraw) => redraw()));

  async function load() {
    pageError.hidden = true;
    page.setAttribute('aria-busy', 'true');

    // Minden forrás külön sikerülhet vagy hibázhat: az oldal így részleges adattal is megjelenik
    const names = Object.keys(sources);
    const settled = await Promise.allSettled(names.map((name) => sources[name](user.id)));
    const results = Object.fromEntries(names.map((name, index) => [name, settled[index]]));
    const data = Object.fromEntries(names.map((name) => [name, results[name].value ?? null]));

    panels.forEach((config) => showPanel(config, results));
    renderStats(tiles(data));
    onLoaded?.(data);

    if (settled.every(({ status }) => status === 'rejected')) {
      document.querySelector('#page-error-text').textContent = describeError(settled[0].reason);
      pageError.hidden = false;
    }
    page.setAttribute('aria-busy', 'false');
  }

  // Egy panel kirajzolása: ha bármelyik szükséges forrás hibás -> hiba, ha nincs mit mutatni -> üres állapot
  function showPanel({ selector, needs, render }, results) {
    const panel = document.querySelector(selector);
    if (needs.some((name) => results[name].status === 'rejected')) {
      setPanelState(panel, 'error');
      return;
    }
    // A diagram méretét csak látható állapotban lehet megmérni, ezért előbb megmutatjuk a tartalmat
    setPanelState(panel, 'content');
    const onResize = (redraw) => redrawCallbacks.set(selector, redraw);
    const hasContent = render(Object.fromEntries(needs.map((name) => [name, results[name].value])), panel, { onResize });
    setPanelState(panel, hasContent ? 'content' : 'empty');
  }

  await load();
  return user;
}
