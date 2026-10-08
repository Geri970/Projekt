// table-rows.js – táblázatsorok kirajzolása adatból (a statisztikai táblák közös része).
// A szöveget textContent-tel írjuk be, ezért a szerverről érkező nevek nem tudnak HTML-t becsempészni.

// rows: [[cella, cella, ...]]; egy cella lehet szám/szöveg, vagy { text, header: true } (sorfejléc),
// vagy { text, pill: 'success' | 'warning' | 'danger' | 'neutral' } (állapotjelző pirula).
export function renderTableRows(tbody, rows) {
  tbody.replaceChildren(...rows.map((cells) => {
    const row = document.createElement('tr');
    cells.forEach((cell) => row.append(createCell(typeof cell === 'object' ? cell : { text: cell })));
    return row;
  }));
}

function createCell({ text, header = false, pill = null }) {
  const cell = document.createElement(header ? 'th' : 'td');
  if (header) {
    cell.scope = 'row';
    cell.className = 'stat-table__name';
  }

  if (pill === null) {
    cell.textContent = text;
    return cell;
  }
  const pillElement = document.createElement('span');
  pillElement.className = `status-pill status-pill--${pill}`;
  pillElement.textContent = text;
  cell.append(pillElement);
  return cell;
}
