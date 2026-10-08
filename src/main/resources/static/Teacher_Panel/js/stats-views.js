// stats-views.js – a statisztikai oldalak közös kirajzolói (a csempék és az állapotkezelés a Dashboardéval közös).

import { formatShortDate } from '../../Shared/js/format.js';
import { renderDonut } from './donut-chart.js';
import { renderLineChart } from './line-chart.js';
import { renderTableRows } from './table-rows.js';

export { renderStats, setPanelState } from './dashboard-views.js';
export { renderBarList, SINGLE_TONE } from './bar-list.js';
export { renderTableRows };

// --- Vonaldiagram (havi bontás) ---

// months: [{ label, <kulcs>: szám }]; seriesDefs: [{ key, label, modifier }] – a diagram adatsorai
export function renderTrend(panel, months, seriesDefs) {
  const chart = panel.querySelector('[data-line-chart]');
  const tooltip = panel.querySelector('[data-line-tooltip]');
  const data = {
    labels: months.map(({ label }) => label),
    series: seriesDefs.map(({ key, modifier }) => ({ values: months.map((month) => month[key]), modifier })),
  };

  const draw = () => renderLineChart(chart, data, {
    tooltip,
    getTooltipLines: (index) => [
      months[index].label,
      ...seriesDefs.map(({ key, label }) => `${label}: ${months[index][key]}`),
    ],
  });
  draw();

  // A diagram szöveges mása képernyőolvasónak (és mindenkinek, aki a pontos számokat keresi)
  renderTableRows(
    panel.querySelector('[data-line-rows]'),
    months.map((month) => [month.label, ...seriesDefs.map(({ key }) => month[key])]),
  );

  return draw; // az ablak átméretezésekor a vezérlő újrarajzoltatja
}

// --- Kördiagram ---

export function renderDonutPanel(panel, { total, slices }) {
  renderDonut(panel.querySelector('[data-donut]'), panel.querySelector('[data-donut-legend]'), slices);
  panel.querySelector('[data-donut-total]').textContent = total;
}

// --- Csillagos értékelés ---

const MAX_STARS = 5;

// Pl. 4 -> "★★★★☆" (a szöveges mása a képernyőolvasónak a [data-stars-text] elemben van)
function formatStars(star) {
  return '★'.repeat(star) + '☆'.repeat(MAX_STARS - star);
}

// --- Névlista (pl. a jelentkező nélküli szakkörök) ---

export function renderNameList(list, names) {
  list.replaceChildren(...names.map((name) => {
    const item = document.createElement('li');
    item.textContent = name;
    return item;
  }));
}

// --- Legutóbbi vélemények ---

// ratings: [{ star, szakkorName, userName, opinion, createdAt }]; a sablon a HTML-ben van (#opinion-template)
export function renderOpinions(list, ratings) {
  const template = document.querySelector('#opinion-template');

  list.replaceChildren(...ratings.map((rating) => {
    const item = template.content.firstElementChild.cloneNode(true);
    item.querySelector('[data-stars]').textContent = formatStars(rating.star);
    item.querySelector('[data-stars-text]').textContent = `${rating.star} csillag az 5-ből`;
    item.querySelector('[data-club]').textContent = rating.szakkorName;
    item.querySelector('[data-text]').textContent = rating.opinion;
    item.querySelector('[data-meta]').textContent = `${rating.userName} · ${formatShortDate(rating.createdAt)}`;
    return item;
  }));
}
