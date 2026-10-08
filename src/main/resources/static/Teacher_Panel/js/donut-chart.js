// donut-chart.js – kördiagram és jelmagyarázata (a Dashboard és a Statisztikák oldal közös része).
// A kört CSS conic-gradient rajzolja, a jelmagyarázat elemeit a HTML-ben lévő #share-item-template-ből másoljuk
// (a szöveget textContent-tel írjuk be).

// A grafikonok színei sorrendben; minden kördiagram-szelet és sáv ugyanebből veszi a sajátját
export const CHART_COLORS = ['#3654f0', '#4bc4e6', '#e58a2f', '#e2405e', '#f2b13a'];

// slices: [{ name, percent }], a százalékok összege 100
export function renderDonut(chart, legend, slices) {
  let start = 0;
  const gradientParts = slices.map(({ percent }, index) => {
    const part = `${CHART_COLORS[index % CHART_COLORS.length]} ${start}% ${start + percent}%`;
    start += percent;
    return part;
  });
  chart.style.setProperty('--donut', `conic-gradient(${gradientParts.join(', ')})`);

  const template = document.querySelector('#share-item-template');
  legend.replaceChildren(...slices.map(({ name, percent }, index) => {
    const item = template.content.firstElementChild.cloneNode(true);
    item.style.setProperty('--tone', CHART_COLORS[index % CHART_COLORS.length]);
    item.querySelector('[data-name]').textContent = name;
    item.querySelector('[data-percent]').textContent = `${percent}%`;
    return item;
  }));
}
