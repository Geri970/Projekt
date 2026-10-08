// bar-list.js – vízszintes sávlista (név, érték, sáv). A telítettség, a kereslet és az eloszlások közös megjelenítője.
// A listaelemeket a HTML-ben lévő #bar-item-template-ből másoljuk, a szöveget textContent-tel írjuk be.

import { CHART_COLORS } from './donut-chart.js';

// Az eloszlás-jellegű sávok (csillagok, napok, darabszámok) egy színt kapnak: a szín nem hordoz jelentést
export const SINGLE_TONE = 'var(--chart-series-1)';

// items: [{ name, percent (a sáv hossza, 0–100), valueText, ariaLabel }]
// tone: ha meg van adva, minden sáv ezt a színt kapja (egyébként a szakkörök sorban a grafikon-színeket)
export function renderBarList(list, items, { tone = null } = {}) {
  const template = document.querySelector('#bar-item-template');

  list.replaceChildren(...items.map((item, index) => {
    const element = template.content.firstElementChild.cloneNode(true);
    element.style.setProperty('--tone', tone ?? CHART_COLORS[index % CHART_COLORS.length]);
    element.querySelector('[data-name]').textContent = item.name;
    element.querySelector('[data-value]').textContent = item.valueText;

    const progress = element.querySelector('[data-bar]');
    progress.value = item.percent;
    progress.setAttribute('aria-label', item.ariaLabel ?? `${item.name}: ${item.valueText}`);
    return element;
  }));
}
