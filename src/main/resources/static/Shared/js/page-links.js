// page-links.js – az oldalak közti hivatkozások bekötése.
// A HTML-ben a link célja a data-page-link="oldalKulcs" attribútumban van (lásd paths.js).
// Opcionálisan a data-page-query attribútum a cím végére kerülő lekérdezést adja (pl. id=3).
// Ha az oldal már elkészült, a link működik; ha még nem, "hamarosan" állapotú (nem kattintható) lesz,
// így nem vezet 404-es oldalra.

import { hasPage, pageUrl } from './paths.js';

export function wirePageLinks(root = document) {
  root.querySelectorAll('[data-page-link]').forEach((link) => {
    const pageKey = link.dataset.pageLink;

    if (hasPage(pageKey)) {
      // data-page-query="id=3" -> a cím végére kerül: ...?id=3
      const query = link.dataset.pageQuery;
      link.href = query ? `${pageUrl(pageKey)}?${query}` : pageUrl(pageKey);
      link.removeAttribute('aria-disabled');
    } else {
      link.removeAttribute('href');
      link.setAttribute('aria-disabled', 'true');
      link.title = 'Hamarosan';
    }
  });
}
