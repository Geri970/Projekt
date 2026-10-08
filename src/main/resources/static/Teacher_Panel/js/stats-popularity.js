// stats-popularity.js – a "Népszerűség" statisztikai oldal: melyik szakkör iránt mekkora a kereslet.

import { formatRating } from '../../Shared/js/format.js';
import { startStatsPage } from './stats-page.js';
import { getTeacherApplications, getTeacherClubs } from './api.js';
import {
  getClubsWithoutApplicants, getDemandBars, getDemandRows, getPopularityTotals,
} from './stats-data-popularity.js';
import { renderBarList, renderNameList, renderTableRows } from './stats-views.js';

startStatsPage({
  sources: { clubs: getTeacherClubs, applications: getTeacherApplications },

  tiles: ({ clubs, applications }) => {
    if (clubs === null || applications === null) {
      return {};
    }
    const totals = getPopularityTotals(clubs, applications);
    return {
      total: totals.total,
      average: totals.average === null ? null : formatRating(totals.average),
      withoutApplicants: totals.withoutApplicants,
      full: totals.full,
    };
  },

  panels: [
    {
      selector: '#demand-panel',
      needs: ['clubs', 'applications'],
      render: ({ clubs, applications }, panel) => {
        renderBarList(panel.querySelector('#demand-list'), getDemandBars(clubs, applications));
        return clubs.length > 0;
      },
    },
    {
      selector: '#ranking-panel',
      needs: ['clubs', 'applications'],
      render: ({ clubs, applications }, panel) => {
        renderTableRows(panel.querySelector('#ranking-rows'), getDemandRows(clubs, applications));
        return clubs.length > 0;
      },
    },
    {
      selector: '#empty-panel',
      needs: ['clubs', 'applications'],
      render: ({ clubs, applications }, panel) => {
        const names = getClubsWithoutApplicants(clubs, applications);
        renderNameList(panel.querySelector('#no-applicant-list'), names);
        return names.length > 0;
      },
    },
  ],
});
