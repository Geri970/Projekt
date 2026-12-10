// pagination.js – lapozás: az oldalra eső elemek kiválasztása és a lapozógombok kirajzolása.

// Az adott oldal elemei (az oldalak számozása 1-től indul)
export function getPageItems(items, page, pageSize) {
  const start = (page - 1) * pageSize;
  return items.slice(start, start + pageSize);
}

export function getPageCount(itemCount, pageSize) {
  return Math.max(1, Math.ceil(itemCount / pageSize));
}

// Kirajzolja a gombokat a nav elembe; egy oldal esetén elrejti. A kattintást az onPageSelect(oldal) kapja.
export function renderPagination(nav, { page, pageCount, onPageSelect }) {
  nav.hidden = pageCount <= 1;

  const buttons = Array.from({ length: pageCount }, (_, index) => {
    const pageNumber = index + 1;
    const button = document.createElement('button');
    button.type = 'button';
    button.className = 'pagination__button';
    button.textContent = pageNumber;
    button.setAttribute('aria-label', `${pageNumber}. oldal`);
    if (pageNumber === page) {
      button.setAttribute('aria-current', 'page');
    }
    button.addEventListener('click', () => onPageSelect(pageNumber));
    return button;
  });

  nav.replaceChildren(...buttons);
}

// A lapozó melletti "1–8 megjelenítve, összesen 40" felirat. element: a feliratot hordozó elem.
export function renderRange(element, { page, pageSize, shownCount, totalCount }) {
  const first = shownCount === 0 ? 0 : (page - 1) * pageSize + 1;
  const last = shownCount === 0 ? 0 : first + shownCount - 1;
  element.textContent = `${first}–${last} megjelenítve, összesen ${totalCount}`;
}
