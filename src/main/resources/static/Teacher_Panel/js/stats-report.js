// stats-report.js – az "Összesítő riport" oldal: a legfontosabb mutatók egy helyen, CSV-exporttal.

import { formatRating } from '../../Shared/js/format.js';
import { startStatsPage } from './stats-page.js';
import { getTeacherApplications, getTeacherClubs, getTeacherNotices, getUsers } from './api.js';
import { getAverageRating, getClubRows, getFillPercent, isSport } from './stats-data.js';
import { getReportRows } from './stats-data-report.js';
import { getStudents } from './stats-data-students.js';
import { buildCsv, downloadCsv } from './stats-export.js';
import { renderTableRows, setPanelState } from './stats-views.js';

const exportButton = document.querySelector('#export-button');
let loaded = { clubs: null, applications: null };

function exportCsv() {
  const today = new Date().toISOString().slice(0, 10);
  downloadCsv(`statisztika-${today}.csv`, buildCsv(getClubRows(loaded.clubs, loaded.applications)));
}

exportButton.addEventListener('click', exportCsv);

startStatsPage({
  sources: { clubs: getTeacherClubs, applications: getTeacherApplications, users: getUsers, notices: getTeacherNotices },

  // Ahol az adat nem töltődött be, a csempén "–" áll (nem 0, mert az hamis szám lenne)
  tiles: ({ clubs, applications, users }) => {
    const averageRating = clubs === null ? null : getAverageRating(clubs);
    return {
      studentCount: users === null ? null : getStudents(users).length,
      clubCount: clubs === null ? null : clubs.length,
      applicationCount: applications === null ? null : applications.length,
      averageRating: averageRating === null ? null : formatRating(averageRating),
    };
  },

  panels: [
    {
      selector: '#clubs-panel',
      needs: ['clubs'],
      render: ({ clubs }, panel) => {
        renderTableRows(panel.querySelector('#club-rows'), clubs.map((club) => [
          { text: club.name, header: true },
          isSport(club) ? 'Sport' : 'Szakkör',
          `${club.jelentkezokSzama} / ${club.maxLetszam}`,
          `${getFillPercent(club)}%`,
          club.ertekelesekSzama > 0 ? formatRating(club.atlagErtekeles) : '–',
        ]));
        return clubs.length > 0;
      },
    },
  ],

  onLoaded: (data) => {
    // Az összesítő a betöltődött adatokból áll össze: a hiányzó forrás sorai kimaradnak
    const summaryPanel = document.querySelector('#summary-panel');
    const rows = getReportRows(data);
    renderTableRows(summaryPanel.querySelector('#summary-rows'), rows);
    setPanelState(summaryPanel, rows.length > 0 ? 'content' : 'empty');

    // Exportálni csak teljes adatból érdemes (különben hiányos számok kerülnének a fájlba)
    loaded = data;
    exportButton.disabled = data.clubs === null || data.applications === null;
  },
});
