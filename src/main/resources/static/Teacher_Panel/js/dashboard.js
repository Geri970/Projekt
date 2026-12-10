// dashboard.js – a tanári Dashboard vezérlője: négy adatforrást tölt be egyszerre,
// és minden panel külön kapja meg a saját adatát (vagy a saját hibaüzenetét).

import { requireLoggedInUser } from '../../Shared/js/session.js';
import { initAppShell } from '../../Shared/js/shell.js';
import { wirePageLinks } from '../../Shared/js/page-links.js';
import { describeError } from '../../Shared/js/feedback.js';
import { getTeacherApplications, getTeacherClubs, getTeacherNotices, getUsers } from './api.js';
import {
  countActiveApplications, countClubsByCategory, getApplicationShare, getLatestNotices,
  getNewestUsers, getPopularClubs, getRecentApplications,
} from './dashboard-data.js';
import {
  renderNotices, renderPopularClubs, renderRecentApplications, renderStats,
  renderUsers, setPanelState,
} from './dashboard-views.js';
import { renderDonut } from './donut-chart.js';

const LIST_COUNT = 5;
const NOTICE_COUNT = 3;
const STUDENT_ROLE = 'DIAK';

const user = requireLoggedInUser(['TANAR']);

const page = document.querySelector('#teacher-page');
const pageError = document.querySelector('#page-error');
const panels = {
  popular: document.querySelector('#popular-panel'),
  recent: document.querySelector('#recent-panel'),
  users: document.querySelector('#users-panel'),
  notices: document.querySelector('#notices-panel'),
  share: document.querySelector('#share-panel'),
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

  const [clubs, applications, users, notices] = await Promise.allSettled([
    getTeacherClubs(user.id),
    getTeacherApplications(user.id),
    getUsers(user.id),
    getTeacherNotices(user.id),
  ]);

  showClubPanels(clubs);
  showApplicationPanel(applications);
  showUserPanel(users);
  showNoticePanel(notices);
  showStats({ clubs, applications, users });

  const results = [clubs, applications, users, notices];
  if (results.every(({ status }) => status === 'rejected')) {
    document.querySelector('#page-error-text').textContent = describeError(clubs.reason);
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
  const hasContent = render(result.value);
  setPanelState(panel, hasContent ? 'content' : 'empty');
}

function showClubPanels(result) {
  showPanel(panels.popular, result, (clubs) => {
    const popular = getPopularClubs(clubs);
    renderPopularClubs(panels.popular.querySelector('[data-panel-content]'), popular);
    return popular.length > 0;
  });

  showPanel(panels.share, result, (clubs) => {
    const slices = getApplicationShare(clubs);
    renderDonut(panels.share.querySelector('#share-donut'), panels.share.querySelector('#share-legend'), slices);
    return slices.length > 0;
  });
}

function showApplicationPanel(result) {
  showPanel(panels.recent, result, (applications) => {
    const recent = getRecentApplications(applications);
    renderRecentApplications(panels.recent.querySelector('[data-panel-content]'), recent);
    return recent.length > 0;
  });
}

function showUserPanel(result) {
  showPanel(panels.users, result, (users) => {
    const newest = getNewestUsers(users, LIST_COUNT);
    renderUsers(panels.users.querySelector('[data-panel-content]'), newest);
    return newest.length > 0;
  });
}

function showNoticePanel(result) {
  showPanel(panels.notices, result, (notices) => {
    const latest = getLatestNotices(notices, NOTICE_COUNT);
    renderNotices(panels.notices.querySelector('[data-panel-content]'), latest);
    return latest.length > 0;
  });
}

// Ahol az adat nem töltődött be, a csempén "–" áll (nem 0, mert az hamis szám lenne)
function showStats({ clubs, applications, users }) {
  const categories = clubs.status === 'fulfilled' ? countClubsByCategory(clubs.value) : {};

  renderStats({
    clubs: categories.clubs,
    sports: categories.sports,
    students: users.status === 'fulfilled'
      ? users.value.filter(({ role }) => role === STUDENT_ROLE).length
      : null,
    activeApplications: applications.status === 'fulfilled'
      ? countActiveApplications(applications.value)
      : null,
  });
}

if (user !== null) {
  start();
}
