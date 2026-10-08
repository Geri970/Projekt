// stats-applications.js – a "Jelentkezések" statisztikai oldal: állapot, időbeli alakulás, elutasítások.

import { APPLICATION_STATUS } from '../../Shared/js/application-status.js';
import { startStatsPage } from './stats-page.js';
import { getTeacherApplications, getTeacherClubs } from './api.js';
import { countByStatus, getMonthlyApplications } from './stats-data.js';
import { getRejectionBars, getStatusShare, getWeekdayBars } from './stats-data-applications.js';
import { renderBarList, SINGLE_TONE, renderDonutPanel, renderTrend } from './stats-views.js';

const TREND_SERIES = [
  { key: 'total', label: 'Beérkezett', modifier: '1' },
  { key: 'approved', label: 'Jóváhagyott', modifier: '2' },
];

startStatsPage({
  sources: { applications: getTeacherApplications, clubs: getTeacherClubs },

  tiles: ({ applications }) => (applications === null ? {} : {
    total: applications.length,
    pending: countByStatus(applications, APPLICATION_STATUS.PENDING),
    approved: countByStatus(applications, APPLICATION_STATUS.APPROVED),
    rejected: countByStatus(applications, APPLICATION_STATUS.REJECTED),
  }),

  panels: [
    {
      selector: '#trend-panel',
      needs: ['applications'],
      render: ({ applications }, panel, { onResize }) => {
        if (applications.length === 0) {
          return false;
        }
        onResize(renderTrend(panel, getMonthlyApplications(applications), TREND_SERIES));
        return true;
      },
    },
    {
      selector: '#status-panel',
      needs: ['applications'],
      render: ({ applications }, panel) => {
        const share = getStatusShare(applications);
        renderDonutPanel(panel, share);
        return share.total > 0;
      },
    },
    {
      selector: '#rejection-panel',
      needs: ['clubs', 'applications'],
      render: ({ clubs, applications }, panel) => {
        const bars = getRejectionBars(clubs, applications);
        renderBarList(panel.querySelector('#rejection-list'), bars, { tone: SINGLE_TONE });
        return bars.length > 0;
      },
    },
    {
      selector: '#weekday-panel',
      needs: ['applications'],
      render: ({ applications }, panel) => {
        renderBarList(panel.querySelector('#weekday-list'), getWeekdayBars(applications), { tone: SINGLE_TONE });
        return applications.length > 0;
      },
    },
  ],
});
