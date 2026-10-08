// view-helpers.js – a School_Panel kirajzoló fájljainak közös apró segédei.

export const setText = (root, selector, text) => {
  root.querySelector(selector).textContent = text;
};

// Állapotpirula: szöveg és szín ({ label, modifier }; lásd school-situation.js)
export function setPill(pill, { label, modifier }) {
  pill.textContent = label;
  pill.className = `status-pill status-pill--${modifier}`;
}

// Gomb vagy link az állapotképernyőkhöz. action: { label, kind: 'primary' | 'outline' | 'danger' | 'success', page?, href?, id? }
// page: az oldal kulcsa (paths.js), href: kész cím – mindkettő linket ad; egyébként gomb, amelynek data-action attribútumát (id) a vezérlő figyeli.
export function createActionButton({ label, kind, page, href, id }) {
  const isLink = page !== undefined || href !== undefined;
  const element = document.createElement(isLink ? 'a' : 'button');
  element.className = `btn state-action state-action--${kind}`;
  element.textContent = label;
  if (!isLink) {
    element.type = 'button';
    element.dataset.action = id;
  } else if (href !== undefined) {
    element.href = href;
  } else {
    element.dataset.pageLink = page;
  }
  return element;
}
