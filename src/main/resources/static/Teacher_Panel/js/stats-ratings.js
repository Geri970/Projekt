// stats-ratings.js – az "Értékelések" statisztikai oldal: csillageloszlás, vélemények, legjobb és leggyengébb szakkörök.

import { formatRating } from '../../Shared/js/format.js';
import { startStatsPage } from './stats-page.js';
import { getTeacherApplications, getTeacherClubs, getTeacherRatings } from './api.js';
import { getRatedClubRows } from './stats-data.js';
import {
  getAverageStars, getFiveStarPercent, getLatestOpinions, getRatedClubCount, getStarBars,
} from './stats-data-ratings.js';
import { renderBarList, SINGLE_TONE, renderOpinions, renderTableRows } from './stats-views.js';

startStatsPage({
  sources: { ratings: getTeacherRatings, clubs: getTeacherClubs, applications: getTeacherApplications },

  tiles: ({ ratings, clubs }) => {
    const fiveStar = ratings === null ? null : getFiveStarPercent(ratings);
    const clubCount = ratings !== null && clubs !== null ? getRatedClubCount(clubs, ratings) : null;
    return {
      ratingCount: ratings === null ? null : ratings.length,
      averageRating: ratings === null ? null : formatRating(getAverageStars(ratings)),
      fiveStar: fiveStar === null ? null : `${fiveStar}%`,
      ratedClubs: clubCount === null ? null : `${clubCount.rated} / ${clubCount.total}`,
    };
  },

  panels: [
    {
      selector: '#stars-panel',
      needs: ['ratings'],
      render: ({ ratings }, panel) => {
        renderBarList(panel.querySelector('#stars-list'), getStarBars(ratings), { tone: SINGLE_TONE });
        return ratings.length > 0;
      },
    },
    {
      selector: '#opinions-panel',
      needs: ['ratings'],
      render: ({ ratings }, panel) => {
        renderOpinions(panel.querySelector('#opinion-list'), getLatestOpinions(ratings));
        return ratings.length > 0;
      },
    },
    rankedPanel('#best-panel', '#best-rows', 'best'),
    rankedPanel('#worst-panel', '#worst-rows', 'worst'),
  ],
});

// A legjobban és a leggyengébben értékelt szakkörök táblája csak az irány miatt különbözik
function rankedPanel(selector, rowsSelector, direction) {
  return {
    selector,
    needs: ['clubs', 'applications'],
    render: ({ clubs, applications }, panel) => {
      const rows = getRatedClubRows(clubs, applications, direction);
      renderTableRows(panel.querySelector(rowsSelector), rows);
      return rows.length > 0;
    },
  };
}
