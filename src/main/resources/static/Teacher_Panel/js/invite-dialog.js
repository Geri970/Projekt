// invite-dialog.js – a "Meghívó link" ablak: az érvényes link megjelenítése, másolása, új készítése és visszavonása.

import { describeError, showFeedback } from '../../Shared/js/feedback.js';
import { formatDate } from '../../Shared/js/format.js';
import { buildInviteLink } from '../../Shared/js/invite-link.js';
import { createInvite, getInvite, revokeInvite } from './school-api.js';

export function initInviteDialog({ schoolId, actorId }) {
  const dialog = document.querySelector('#invite-dialog');
  const feedback = document.querySelector('#invite-feedback');
  const box = document.querySelector('#invite-box');
  const none = document.querySelector('#invite-none');
  const linkInput = document.querySelector('#invite-link');
  const createButton = document.querySelector('#invite-create');
  const revokeButton = document.querySelector('#invite-revoke');

  function show(invite) {
    const hasInvite = invite !== null;
    box.hidden = !hasInvite;
    none.hidden = hasInvite;
    revokeButton.hidden = !hasInvite;
    createButton.textContent = hasInvite ? 'Új link készítése' : 'Link készítése';

    if (hasInvite) {
      linkInput.value = buildInviteLink(invite.code);
      document.querySelector('#invite-meta').textContent =
        `Érvényes: ${formatDate(invite.expiresAt)} · Csatlakozott vele: ${invite.joinedCount} fő`;
    }
  }

  // Közös futtató: letiltja a gombokat, és a hibát az ablakban mutatja
  async function run(task, successMessage) {
    setDisabled(true);
    feedback.hidden = true;
    try {
      show(await task());
      if (successMessage) {
        showFeedback(feedback, successMessage, 'success');
      }
    } catch (error) {
      showFeedback(feedback, describeError(error), 'error');
    } finally {
      setDisabled(false);
    }
  }

  function setDisabled(isDisabled) {
    dialog.querySelectorAll('button').forEach((button) => {
      button.disabled = isDisabled;
    });
  }

  async function copyLink() {
    try {
      await navigator.clipboard.writeText(linkInput.value);
    } catch {
      linkInput.select(); // vágólap-engedély nélkül a kijelölés után kézzel másolható
      document.execCommand('copy');
    }
    showFeedback(feedback, 'A link a vágólapra került.', 'success');
  }

  createButton.addEventListener('click', () => run(() => createInvite({ schoolId, actorId }), 'Új meghívó link elkészült, a régi már nem működik.'));
  revokeButton.addEventListener('click', () => run(async () => {
    await revokeInvite({ schoolId, actorId });
    return null;
  }, 'A meghívó link visszavonva.'));
  document.querySelector('#invite-copy').addEventListener('click', copyLink);
  document.querySelector('#invite-close').addEventListener('click', () => dialog.close());

  return {
    open() {
      feedback.hidden = true;
      dialog.showModal();
      run(() => getInvite({ schoolId, actorId }));
    },
  };
}
