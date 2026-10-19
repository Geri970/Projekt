// leave-dialog.js – a "Kilépés az iskolából" ablak. A kilépés után a tanár diák lesz, ezért a mentett szerepkört is frissítjük,
// és a diák felületre visszük. A szervertől érkező hibát (pl. az alapító nem léphet ki) az ablakban mutatjuk.

import { describeError, showFeedback } from '../../Shared/js/feedback.js';
import { getLoggedInUser, getHomeUrlForRole, saveLoggedInUser } from '../../Shared/js/session.js';
import { leaveSchool } from './school-api.js';

const BASE_TEXT = 'Diák leszel, és az iskola szakkörei, tanárai nem lesznek elérhetők számodra.';
const LAST_TEACHER_WARNING = 'Figyelem: te vagy az iskola egyetlen tanára. Kilépésed után senki nem fogja tudni elbírálni a csatlakozási kérelmeket!';

// isLastTeacher: függvény, hogy mindig az aktuális listából döntsön
export function initLeaveDialog({ userId, isLastTeacher }) {
  const dialog = document.querySelector('#leave-dialog');
  const error = document.querySelector('#leave-error');
  const confirmButton = document.querySelector('#leave-confirm');
  const abortButton = document.querySelector('#leave-abort');

  async function confirm() {
    confirmButton.disabled = true;
    abortButton.disabled = true;
    error.hidden = true;
    try {
      await leaveSchool(userId);
      saveLoggedInUser({ ...getLoggedInUser(), role: 'DIAK' });
      window.location.assign(getHomeUrlForRole('DIAK'));
    } catch (failure) {
      showFeedback(error, describeError(failure), 'error');
      confirmButton.disabled = false;
      abortButton.disabled = false;
    }
  }

  confirmButton.addEventListener('click', confirm);
  abortButton.addEventListener('click', () => dialog.close());

  return {
    open() {
      error.hidden = true;
      document.querySelector('#leave-text').textContent = isLastTeacher() ? `${BASE_TEXT} ${LAST_TEACHER_WARNING}` : BASE_TEXT;
      dialog.showModal();
    },
  };
}
