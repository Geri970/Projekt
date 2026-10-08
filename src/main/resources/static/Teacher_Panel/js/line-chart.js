// line-chart.js – egyszerű SVG vonaldiagram (külső könyvtár nélkül).
// A méretét a konténer szélességéhez igazítja, így a betűméret telefonon sem zsugorodik.
// Az elemeket createElementNS-sel építjük, a szöveget textContent-tel írjuk be.

const SVG_NS = 'http://www.w3.org/2000/svg';
const MARGIN = { top: 12, right: 16, bottom: 28, left: 34 };
const GRID_LINE_COUNT = 4;
const NICE_STEPS = [1, 2, 5];

function createSvgElement(name, attributes = {}) {
  const element = document.createElementNS(SVG_NS, name);
  Object.entries(attributes).forEach(([key, value]) => element.setAttribute(key, value));
  return element;
}

// A függőleges tengely "kerek" lépésköze: 1, 2, 5, 10, 20, 50... (legalább 1)
function getNiceStep(maxValue) {
  const rough = Math.max(1, maxValue / GRID_LINE_COUNT);
  const magnitude = 10 ** Math.floor(Math.log10(rough));
  const step = NICE_STEPS.map((factor) => factor * magnitude).find((candidate) => candidate >= rough);
  return step ?? 10 * magnitude;
}

// data: { labels: ['Szep', ...], series: [{ values: [..], modifier: '1' }] }
// tooltip: a lebegő magyarázó elem; getTooltipLines(index) adja a sorait
export function renderLineChart(svg, data, { tooltip, getTooltipLines }) {
  const width = svg.getBoundingClientRect().width || 600;
  const height = width < 500 ? 220 : 280;
  const plotWidth = width - MARGIN.left - MARGIN.right;
  const plotHeight = height - MARGIN.top - MARGIN.bottom;

  const maxValue = Math.max(0, ...data.series.flatMap(({ values }) => values));
  const step = getNiceStep(maxValue);
  const axisMax = step * GRID_LINE_COUNT;

  // A pontok a sávok közepén állnak, így az első és az utolsó nem lóg a szélre
  const bandWidth = plotWidth / data.labels.length;
  const getX = (index) => MARGIN.left + bandWidth * (index + 0.5);
  const getY = (value) => MARGIN.top + plotHeight * (1 - value / axisMax);

  svg.setAttribute('viewBox', `0 0 ${width} ${height}`);
  svg.setAttribute('height', height);
  svg.replaceChildren();

  // Rácsvonalak és a függőleges tengely számai
  for (let line = 0; line <= GRID_LINE_COUNT; line += 1) {
    const y = getY(step * line);
    svg.append(createSvgElement('line', { class: 'line-chart__grid', x1: MARGIN.left, x2: width - MARGIN.right, y1: y, y2: y }));

    const label = createSvgElement('text', { class: 'line-chart__axis-label', x: MARGIN.left - 8, y: y + 4, 'text-anchor': 'end' });
    label.textContent = step * line;
    svg.append(label);
  }

  // Vízszintes tengely: a hónapok nevei
  data.labels.forEach((text, index) => {
    const label = createSvgElement('text', { class: 'line-chart__axis-label', x: getX(index), y: height - 8, 'text-anchor': 'middle' });
    label.textContent = text;
    svg.append(label);
  });

  const crosshair = createSvgElement('line', { class: 'line-chart__crosshair', y1: MARGIN.top, y2: MARGIN.top + plotHeight });
  crosshair.setAttribute('visibility', 'hidden');
  svg.append(crosshair);

  data.series.forEach(({ values, modifier }) => {
    const points = values.map((value, index) => `${getX(index)},${getY(value)}`).join(' ');
    svg.append(createSvgElement('polyline', { class: `line-chart__line line-chart__line--${modifier}`, points }));

    values.forEach((value, index) => {
      svg.append(createSvgElement('circle', { class: `line-chart__dot line-chart__dot--${modifier}`, cx: getX(index), cy: getY(value), r: 4 }));
    });
  });

  // Az egérrel / ujjal érintett hónap kiemelése: egy-egy láthatatlan oszlop minden hónaphoz
  data.labels.forEach((text, index) => {
    const hitArea = createSvgElement('rect', {
      class: 'line-chart__hit', x: MARGIN.left + bandWidth * index, y: MARGIN.top, width: bandWidth, height: plotHeight,
    });
    hitArea.addEventListener('pointerenter', () => showTooltip(index));
    hitArea.addEventListener('pointerleave', hideTooltip);
    svg.append(hitArea);
  });

  function showTooltip(index) {
    crosshair.setAttribute('x1', getX(index));
    crosshair.setAttribute('x2', getX(index));
    crosshair.setAttribute('visibility', 'visible');

    tooltip.replaceChildren(...getTooltipLines(index).map((line) => {
      const row = document.createElement('p');
      row.textContent = line;
      return row;
    }));
    tooltip.hidden = false;

    // A magyarázó a pont mellett áll, de nem lóg ki a diagramból
    const left = Math.min(Math.max(getX(index) - tooltip.offsetWidth / 2, 0), width - tooltip.offsetWidth);
    tooltip.style.left = `${left}px`;
  }

  function hideTooltip() {
    crosshair.setAttribute('visibility', 'hidden');
    tooltip.hidden = true;
  }
}
