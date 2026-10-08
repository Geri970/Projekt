// stats-categories.js – a "Kategóriák" statisztikai oldal: szakkörök és sportok összehasonlítása.

import { startStatsPage } from './stats-page.js';
import { getTeacherApplications, getTeacherClubs } from './api.js';
import {
  getCategoryFillBars, getCategoryRows, getCategoryTotals, getClubCountShare, getMonthlyByCategory,
} from './stats-data-categories.js';
import { renderBarList, renderDonutPanel, renderTableRows, renderTrend } from './stats-views.js';

const TREND_SERIES = [
  { key: 'clubs', label: 'Szakkörök', modifier: '1' },
  { key: 'sports', label: 'Sportok', modifier: '2' },
];

const toPercent = (value) => (value === null ? null : `${value}%`);

startStatsPage({
  sources: { clubs: getTeacherClubs, applications: getTeacherApplications },

  tiles: ({ clubs }) => {
    if (clubs === null) {
      return {};
    }
    const totals = getCategoryTotals(clubs);
    return {
      clubCount: totals.clubCount,
      sportCount: totals.sportCount,
      clubFill: toPercent(totals.clubFill),
      sportFill: toPercent(totals.sportFill),
    };
  },

  panels: [
    {
      selector: '#compare-panel',
      needs: ['clubs', 'applications'],
      render: ({ clubs, applications }, panel) => {
        renderTableRows(panel.querySelector('#compare-rows'), getCategoryRows(clubs, applications));
        return clubs.length > 0;
      },
    },
    {
      selector: '#trend-panel',
      needs: ['clubs', 'applications'],
      render: ({ clubs, applications }, panel, { onResize }) => {
        if (applications.length === 0) {
          return false;
        }
        onResize(renderTrend(panel, getMonthlyByCategory(clubs, applications), TREND_SERIES));
        return true;
      },
    },
    {
      selector: '#share-panel',
      needs: ['clubs'],
      render: ({ clubs }, panel) => {
        const share = getClubCountShare(clubs);
        renderDonutPanel(panel, share);
        return share.total > 0;
      },
    },
    {
      selector: '#fill-panel',
      needs: ['clubs'],
      render: ({ clubs }, panel) => {
        renderBarList(panel.querySelector('#fill-list'), getCategoryFillBars(clubs));
        return clubs.length > 0;
      },
    },
  ],
});
