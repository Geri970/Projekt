// theme.js – világos/sötét mód kezelése.
// Klasszikus (nem modul) szkript, és a <head>-ben fut, hogy a mentett téma még az első
// kirajzolás előtt érvényesüljön. A CSS a <html data-theme="..."> attribútum alapján vált (lásd base.css).
(function () {
  const STORAGE_KEY = 'theme';

  // A localStorage kivételt dobhat (pl. privát böngészés), ilyenkor a téma csak az oldal bezárásáig él
  function readSavedTheme() {
    try {
      return localStorage.getItem(STORAGE_KEY);
    } catch (error) {
      return null;
    }
  }

  function saveTheme(theme) {
    try {
      localStorage.setItem(STORAGE_KEY, theme);
    } catch (error) {
      // a mentés nem kritikus, a téma így is érvényesül
    }
  }

  // Ha a felhasználó még nem választott, a rendszer beállítását követjük
  function getInitialTheme() {
    const saved = readSavedTheme();
    if (saved === 'light' || saved === 'dark') {
      return saved;
    }
    return window.matchMedia('(prefers-color-scheme: dark)').matches ? 'dark' : 'light';
  }

  // Beállítja a témát, és jelzi a kapcsolón, melyik gomb az aktív (aria-pressed)
  function applyTheme(theme) {
    document.documentElement.dataset.theme = theme;
    document.querySelectorAll('.theme-toggle__button').forEach(function (button) {
      button.setAttribute('aria-pressed', String(button.dataset.theme === theme));
    });
  }

  applyTheme(getInitialTheme()); // azonnal, a <head>-ben

  // A gombok csak az oldal betöltődése után léteznek, ezért itt kötjük rájuk a kattintást
  document.addEventListener('DOMContentLoaded', function () {
    applyTheme(document.documentElement.dataset.theme);

    document.querySelectorAll('.theme-toggle__button').forEach(function (button) {
      button.addEventListener('click', function () {
        applyTheme(button.dataset.theme);
        saveTheme(button.dataset.theme);
      });
    });
  });
})();
