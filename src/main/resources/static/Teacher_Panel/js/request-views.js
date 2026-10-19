// request-views.js – a csatlakozási kérelmek kirajzolása (sablonból, textContent-tel: a nevek nem tudnak HTML-t becsempészni).

import { formatTimeAgo } from '../../Shared/js/format.js';
import { fillAvatar } from '../../Shared/js/person-avatar.js';

export function renderRequests(list, requests) {
  const template = document.querySelector('#request-template');
  list.replaceChildren(...requests.map((request) => createCard(template, request)));
  document.querySelector('#requests-empty').hidden = requests.length > 0;
}

function createCard(template, request) {
  const card = template.content.firstElementChild.cloneNode(true);

  fillAvatar(card.querySelector('[data-avatar]'), request.userName, request.userId);
  card.querySelector('[data-name]').textContent = request.userName;
  card.querySelector('[data-meta]').textContent = `${request.userEmail} · ${formatTimeAgo(request.requestedAt)}`;
  setDecision(card.querySelector('[data-approve]'), request, 'approve', `${request.userName} kérelmének elfogadása`);
  setDecision(card.querySelector('[data-reject]'), request, 'reject', `${request.userName} kérelmének elutasítása`);

  return card;
}

function setDecision(button, request, decision, label) {
  button.dataset.decision = decision;
  button.dataset.membershipId = request.id;
  button.setAttribute('aria-label', label);
}

// A fül melletti darabszám; 0 esetén nem látszik
export function renderRequestCount(count) {
  const badge = document.querySelector('#requests-count');
  badge.textContent = String(count);
  badge.hidden = count === 0;
}
