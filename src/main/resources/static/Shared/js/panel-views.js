// panel-views.js – a Dashboard-jellegű oldalak közös elemei: a csempék számai és a panelek állapota (tartalom / üres / hiba).

// values: pl. { clubs: 4, students: 12 }; a data-stat attribútum nevű csempe kapja az értéket, hiányzó (null) értéknél "–"
export function renderStats(values) {
  document.querySelectorAll('[data-stat]').forEach((element) => {
    element.textContent = values[element.dataset.stat] ?? '–';
  });
}

// state: 'content' (lista látszik), 'empty' (üres üzenet) vagy 'error' (hiba üzenet)
export function setPanelState(panel, state) {
  panel.querySelector('[data-panel-content]').hidden = state !== 'content';
  panel.querySelector('[data-panel-empty]').hidden = state !== 'empty';
  panel.querySelector('[data-panel-error]').hidden = state !== 'error';
}
