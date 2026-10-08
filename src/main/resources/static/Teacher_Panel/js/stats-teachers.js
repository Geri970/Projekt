// stats-teachers.js – a "Tanárok" statisztikai oldal: ki hány szakkört vezet, és milyen eredménnyel.

import { formatRating } from '../../Shared/js/format.js';
import { startStatsPage } from './stats-page.js';
import { getAllClubs } from './api.js';
import { getClubCountBars, getRatingBars, getTeacherRows, getTeacherTotals } from './stats-data-teachers.js';
import { renderBarList, renderTableRows, SINGLE_TONE } from './stats-views.js';

startStatsPage({
  sources: { clubs: getAllClubs },

  tiles: ({ clubs }) => {
    if (clubs === null) {
      return {};
    }
    const totals = getTeacherTotals(clubs);
    return { ...totals, average: totals.average === null ? null : formatRating(totals.average) };
  },

  panels: [
    {
      selector: '#count-panel',
      needs: ['clubs'],
      render: ({ clubs }, panel) => {
        renderBarList(panel.querySelector('#count-list'), getClubCountBars(clubs), { tone: SINGLE_TONE });
        return clubs.length > 0;
      },
    },
    {
      selector: '#rating-panel',
      needs: ['clubs'],
      render: ({ clubs }, panel) => {
        const bars = getRatingBars(clubs);
        renderBarList(panel.querySelector('#rating-list'), bars, { tone: SINGLE_TONE });
        return bars.length > 0;
      },
    },
    {
      selector: '#teachers-panel',
      needs: ['clubs'],
      render: ({ clubs }, panel) => {
        renderTableRows(panel.querySelector('#teacher-rows'), getTeacherRows(clubs));
        return clubs.length > 0;
      },
    },
  ],
});
