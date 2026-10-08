// stats-schedule.js – az "Időpontok" statisztikai oldal: mikor és hol vannak a foglalkozások.

import { startStatsPage } from './stats-page.js';
import { getTeacherClubs } from './api.js';
import {
  getClubsPerDayBars, getScheduleTotals, getSeatsPerDayBars, getTimeSlotBars, getTimetableRows,
} from './stats-data-schedule.js';
import { renderBarList, renderTableRows, SINGLE_TONE } from './stats-views.js';

// Egy sávlistás panel: a lista azonosítója és a sávokat adó függvény különbözteti meg a többitől
function barPanel(selector, listSelector, getBars) {
  return {
    selector,
    needs: ['clubs'],
    render: ({ clubs }, panel) => {
      renderBarList(panel.querySelector(listSelector), getBars(clubs), { tone: SINGLE_TONE });
      return clubs.length > 0;
    },
  };
}

startStatsPage({
  sources: { clubs: getTeacherClubs },

  tiles: ({ clubs }) => (clubs === null ? {} : getScheduleTotals(clubs)),

  panels: [
    barPanel('#days-panel', '#days-list', getClubsPerDayBars),
    barPanel('#seats-panel', '#seats-list', getSeatsPerDayBars),
    barPanel('#slots-panel', '#slots-list', getTimeSlotBars),
    {
      selector: '#timetable-panel',
      needs: ['clubs'],
      render: ({ clubs }, panel) => {
        renderTableRows(panel.querySelector('#timetable-rows'), getTimetableRows(clubs));
        return clubs.length > 0;
      },
    },
  ],
});
