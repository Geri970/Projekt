// stats-students.js – a "Diákok" statisztikai oldal: hányan jelentkeztek, mennyire aktívak, új regisztrációk.

import { startStatsPage } from './stats-page.js';
import { getTeacherApplications, getUsers } from './api.js';
import {
  getApplicationCountBars, getMonthlyRegistrations, getStudentTotals, getStudents, getTopStudentRows,
} from './stats-data-students.js';
import { renderBarList, SINGLE_TONE, renderTableRows, renderTrend } from './stats-views.js';

const REGISTRATION_SERIES = [{ key: 'registered', label: 'Regisztrált diák', modifier: '1' }];

startStatsPage({
  sources: { users: getUsers, applications: getTeacherApplications },

  // A csempékhez mindkét adat kell (a "jelentkezett" szám a jelentkezésekből jön)
  tiles: ({ users, applications }) => (users === null || applications === null ? {} : getStudentTotals(users, applications)),

  panels: [
    {
      selector: '#registration-panel',
      needs: ['users'],
      render: ({ users }, panel, { onResize }) => {
        if (getStudents(users).length === 0) {
          return false;
        }
        onResize(renderTrend(panel, getMonthlyRegistrations(users), REGISTRATION_SERIES));
        return true;
      },
    },
    {
      selector: '#counts-panel',
      needs: ['users', 'applications'],
      render: ({ users, applications }, panel) => {
        renderBarList(panel.querySelector('#counts-list'), getApplicationCountBars(users, applications), { tone: SINGLE_TONE });
        return getStudents(users).length > 0;
      },
    },
    {
      selector: '#top-panel',
      needs: ['users', 'applications'],
      render: ({ users, applications }, panel) => {
        const rows = getTopStudentRows(users, applications);
        renderTableRows(panel.querySelector('#top-rows'), rows);
        return rows.length > 0;
      },
    },
  ],
});
