// stats-clubs.js – a "Szakkörök" statisztikai oldal: létszám, telítettség, kategóriák.

import { startStatsPage } from './stats-page.js';
import { getTeacherApplications, getTeacherClubs } from './api.js';
import {
  getAverageFill, getCapacityTotals, getCategoryShare, getClubTableRows, getFillBars,
} from './stats-data.js';
import { renderBarList, renderDonutPanel, renderTableRows } from './stats-views.js';

startStatsPage({
  sources: { clubs: getTeacherClubs, applications: getTeacherApplications },

  tiles: ({ clubs }) => {
    if (clubs === null) {
      return {};
    }
    const { capacity, occupied } = getCapacityTotals(clubs);
    const averageFill = getAverageFill(clubs);
    return {
      clubCount: clubs.length,
      capacity,
      occupied,
      averageFill: averageFill === null ? null : `${averageFill}%`,
    };
  },

  panels: [
    {
      selector: '#clubs-panel',
      needs: ['clubs', 'applications'],
      render: ({ clubs, applications }, panel) => {
        renderTableRows(panel.querySelector('#clubs-rows'), getClubTableRows(clubs, applications));
        return clubs.length > 0;
      },
    },
    {
      selector: '#fill-panel',
      needs: ['clubs'],
      render: ({ clubs }, panel) => {
        renderBarList(panel.querySelector('#fill-list'), getFillBars(clubs));
        return clubs.length > 0;
      },
    },
    {
      selector: '#category-panel',
      needs: ['clubs'],
      render: ({ clubs }, panel) => {
        const share = getCategoryShare(clubs);
        renderDonutPanel(panel, share);
        return share.total > 0;
      },
    },
  ],
});
