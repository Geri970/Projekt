// club-actions.js – a szakkörkártyák "Jelentkezem" gombjának működése (főoldal és Szakkörök oldal közös).

import { applyToClub } from './api.js';
import { describeError, showFeedback } from '../../Shared/js/feedback.js';

// container: a kártyák tartója (eseménydelegálás: egy figyelő kezeli az összes gombot)
// findClub(id): a szakkör az oldal adataiból
// reload(): újratölti és kirajzolja az adatokat (a jelentkezés a létszámot is változtatja)
// rerender(): csak újrarajzol (hiba esetén a gomb visszaáll az eredeti állapotába)
export function bindApplyButtons(container, { userId, feedbackElement, findClub, reload, rerender }) {
  container.addEventListener('click', async (event) => {
    const button = event.target.closest('[data-apply]');
    if (button === null) {
      return;
    }

    const club = findClub(Number(button.dataset.clubId));
    button.disabled = true;
    button.textContent = 'Küldés...';

    try {
      await applyToClub({ userId, clubId: club.id });
      await reload();
      showFeedback(feedbackElement, `Sikeres jelentkezés: ${club.name}`, 'success');
    } catch (error) {
      rerender();
      showFeedback(feedbackElement, describeError(error), 'error');
    }
  });
}
