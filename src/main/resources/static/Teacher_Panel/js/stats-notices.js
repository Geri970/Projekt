// stats-notices.js – a "Hirdetmények" statisztikai oldal: típus és időbeli alakulás.

import { startStatsPage } from './stats-page.js';
import { getTeacherNotices } from './api.js';
import {
  getLatestNoticeRows, getMonthlyNotices, getNoticeTotals, getNoticeTypeShare,
} from './stats-data-notices.js';
import { renderDonutPanel, renderTableRows, renderTrend } from './stats-views.js';

const TREND_SERIES = [{ key: 'published', label: 'Közzétett hirdetmény', modifier: '1' }];

startStatsPage({
  sources: { notices: getTeacherNotices },

  tiles: ({ notices }) => (notices === null ? {} : getNoticeTotals(notices)),

  panels: [
    {
      selector: '#type-panel',
      needs: ['notices'],
      render: ({ notices }, panel) => {
        const share = getNoticeTypeShare(notices);
        renderDonutPanel(panel, share);
        return share.total > 0;
      },
    },
    {
      selector: '#trend-panel',
      needs: ['notices'],
      render: ({ notices }, panel, { onResize }) => {
        if (notices.length === 0) {
          return false;
        }
        onResize(renderTrend(panel, getMonthlyNotices(notices), TREND_SERIES));
        return true;
      },
    },
    {
      selector: '#latest-panel',
      needs: ['notices'],
      render: ({ notices }, panel) => {
        renderTableRows(panel.querySelector('#latest-rows'), getLatestNoticeRows(notices));
        return notices.length > 0;
      },
    },
  ],
});
