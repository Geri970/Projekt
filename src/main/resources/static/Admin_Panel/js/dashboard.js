// dashboard.js (Admin_Panel) – az admin Dashboard vezérlője: az adatforrásokat tölti be egyszerre
// (összesítők, kérelmek, felhasználók, napló, saját 2FA-állapot), és minden panel külön kapja meg a saját adatát vagy a saját hibaüzenetét.

import { requireLoggedInUser } from '../../Shared/js/session.js';
import { initAppShell } from '../../Shared/js/shell.js';
import { wirePageLinks } from '../../Shared/js/page-links.js';
import { describeError } from '../../Shared/js/feedback.js';
import { renderStats, setPanelState } from '../../Shared/js/panel-views.js';
import { getAdminStats, getAuditLog, getSchoolRequests, getTwoFactorStatus, getUsers } from './api.js';
import {
  countRegistrationsByDay, describeTeacherlessSchools, getPendingRequests, toActivityEvents,
} from './dashboard-data.js';
import {
  renderActivity, renderPending, renderTeacherlessBanner, renderTwoFactorBanner, renderWeekChart,
} from './dashboard-views.js';

const PENDING_COUNT = 5;
const ACTIVITY_COUNT = 6;

const user = requireLoggedInUser(['SUPERADMIN']);

const page = document.querySelector('#admin-page');
const pageError = document.querySelector('#page-error');
const panels = {
  pending: document.querySelector('#pending-panel'),
  chart: document.querySelector('#chart-panel'),
  activity: document.querySelector('#activity-panel'),
};

async function start() {
  initAppShell({ activeKey: 'dashboard', user });
  wirePageLinks();
  document.querySelector('#page-error-retry').addEventListener('click', loadDashboard);
  await loadDashboard();
}

async function loadDashboard() {
  pageError.hidden = true;
  page.setAttribute('aria-busy', 'true');

  const [stats, requests, users, log, twoFactor] = await Promise.allSettled([
    getAdminStats(user.id),
    getSchoolRequests(user.id),
    getUsers(user.id),
    getAuditLog(user.id),
    getTwoFactorStatus(user.id),
  ]);

  showStats(stats);
  showPanel(panels.pending, requests, (list) => {
    const pending = getPendingRequests(list, PENDING_COUNT);
    renderPending(panels.pending.querySelector('[data-panel-content]'), pending);
    return pending.length > 0;
  });
  showPanel(panels.activity, log, (entries) => {
    const events = toActivityEvents(entries, ACTIVITY_COUNT);
    renderActivity(panels.activity.querySelector('[data-panel-content]'), events);
    return events.length > 0;
  });
  showPanel(panels.chart, users, (list) => {
    renderWeekChart(panels.chart.querySelector('[data-panel-content]'), countRegistrationsByDay(list));
    return true;
  });

  // Ha nem sikerült lekérdezni, nem mutatunk hamis figyelmeztetést
  renderTwoFactorBanner(twoFactor.status === 'fulfilled' && !twoFactor.value.enabled);

  if ([stats, requests, users, log].every(({ status }) => status === 'rejected')) {
    document.querySelector('#page-error-text').textContent = describeError(stats.reason);
    pageError.hidden = false;
  }
  page.setAttribute('aria-busy', 'false');
}

// Egy panel kirajzolása egy betöltési eredményből: hiba / üres / tartalom
function showPanel(panel, result, render) {
  if (result.status === 'rejected') {
    setPanelState(panel, 'error');
    return;
  }
  setPanelState(panel, render(result.value) ? 'content' : 'empty');
}

// Ahol az adat nem töltődött be, a csempén "–" áll (nem 0, mert az hamis szám lenne)
function showStats(result) {
  if (result.status === 'rejected') {
    renderStats({});
    renderTeacherlessBanner('');
    return;
  }
  renderStats(result.value);
  renderTeacherlessBanner(describeTeacherlessSchools(result.value.schoolsWithoutTeacher));
}

if (user !== null) {
  start();
}
