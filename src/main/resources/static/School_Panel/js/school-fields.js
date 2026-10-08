// school-fields.js – az iskola-alapítási űrlap mezői egy helyen (a Figma-terv 1-4. szekciója).
// Ebből épül fel az űrlap (form-views.js) és ebből számol az ellenőrzés (school-validate.js), így a mezők szabályai nincsenek kétszer leírva.
// A mezők nevei a szerver kérésének mezőnevei. Mezők:
//   label, placeholder, hint – feliratok; required – kötelező; maxLength; pattern + patternMessage – formai ellenőrzés;
//   type – 'select' (az options a school-labels.js-ből), egyébként szöveg; wide – a teljes sort kitölti; inputMode, autocomplete – a böngészőnek

import { POSITIONS, SCHOOL_TYPES } from './school-labels.js';

const PHONE = /^\+?[0-9 ()/-]{7,20}$/;
const EMAIL = /^[^@\s]+@[^@\s]+\.[^@\s]+$/;

export const SECTIONS = [
  {
    title: 'Az iskola adatai',
    fields: [
      { name: 'name', label: 'Iskola neve', required: true, wide: true, maxLength: 120, autocomplete: 'off',
        placeholder: 'pl. Kossuth Lajos Gimnázium', hint: 'A hivatalos, teljes név', requiredMessage: 'Add meg az iskola nevét' },
      { name: 'omAzonosito', label: 'OM azonosító', required: true, maxLength: 6, inputMode: 'numeric', autocomplete: 'off',
        placeholder: '6 számjegy, pl. 035234', hint: 'Az Oktatási Hivatal azonosítója',
        pattern: /^\d{6}$/, patternMessage: 'Az OM azonosító 6 számjegy' },
      { name: 'intezmenyTipus', label: 'Intézménytípus', required: true, type: 'select', options: SCHOOL_TYPES,
        placeholder: 'Válassz típust', hint: 'Általános iskola, gimnázium, technikum stb.', requiredMessage: 'Válassz intézménytípust' },
      { name: 'fenntarto', label: 'Fenntartó', maxLength: 120, autocomplete: 'off',
        placeholder: 'pl. Debreceni Tankerületi Központ', hint: 'Nem kötelező' },
      { name: 'weboldal', label: 'Weboldal', maxLength: 255, inputMode: 'url', autocomplete: 'off',
        placeholder: 'https://', hint: 'Az iskola hivatalos oldala',
        pattern: /^https?:\/\/\S+$/, patternMessage: 'A weboldal címe http:// vagy https:// kezdetű legyen' },
    ],
  },
  {
    title: 'Cím és elérhetőség',
    fields: [
      { name: 'iranyitoszam', label: 'Irányítószám', required: true, maxLength: 4, inputMode: 'numeric', autocomplete: 'postal-code',
        placeholder: 'pl. 4024', pattern: /^\d{4}$/, patternMessage: 'Az irányítószám 4 számjegy' },
      { name: 'varos', label: 'Település', required: true, maxLength: 80, autocomplete: 'address-level2',
        placeholder: 'pl. Debrecen', requiredMessage: 'Add meg a települést' },
      { name: 'utca', label: 'Utca, házszám', required: true, wide: true, maxLength: 120, autocomplete: 'street-address',
        placeholder: 'pl. Kossuth utca 12.', requiredMessage: 'Add meg az utcát és a házszámot' },
      { name: 'titkarsagTelefon', label: 'Titkárság telefonszáma', required: true, maxLength: 20, inputMode: 'tel', autocomplete: 'off',
        placeholder: '+36 52 123 456', hint: 'Az iskolatitkárság hivatalos száma',
        pattern: PHONE, patternMessage: 'Érvényes telefonszámot adj meg' },
      { name: 'iskolaEmail', label: 'Az iskola hivatalos e-mail címe', required: true, maxLength: 255, inputMode: 'email', autocomplete: 'off',
        placeholder: 'titkarsag@iskola.hu', hint: 'Ide küldünk ellenőrző üzenetet',
        pattern: EMAIL, patternMessage: 'Érvényes e-mail címet adj meg' },
    ],
  },
  {
    title: 'Az iskola vezetése',
    fields: [
      { name: 'igazgatoNev', label: 'Igazgató neve', required: true, maxLength: 100, autocomplete: 'off',
        placeholder: 'pl. Dr. Szabó Katalin', requiredMessage: 'Add meg az igazgató nevét' },
      { name: 'igazgatohelyettesNev', label: 'Igazgatóhelyettes neve', maxLength: 100, autocomplete: 'off',
        placeholder: 'Nem kötelező' },
      { name: 'igazgatoEmail', label: 'Igazgató hivatalos e-mail címe', wide: true, maxLength: 255, inputMode: 'email', autocomplete: 'off',
        placeholder: 'igazgato@iskola.hu', hint: 'Nem kötelező, gyorsítja az ellenőrzést',
        pattern: EMAIL, patternMessage: 'Érvényes e-mail címet adj meg' },
    ],
  },
  {
    title: 'Kérelmező adatai',
    fields: [
      { name: 'kerelmezoNev', label: 'Teljes név', required: true, maxLength: 100, autocomplete: 'name',
        placeholder: 'pl. Nagy Csongor', requiredMessage: 'Add meg a teljes neved' },
      { name: 'beosztas', label: 'Beosztás az iskolában', required: true, type: 'select', options: POSITIONS,
        placeholder: 'Válassz beosztást', hint: 'Tanár, igazgatóhelyettes, titkár stb.', requiredMessage: 'Válaszd ki a beosztásod' },
      { name: 'kerelmezoTelefon', label: 'Elérhető telefonszám', required: true, maxLength: 20, inputMode: 'tel', autocomplete: 'tel',
        placeholder: '+36 30 123 4567', hint: 'Csak egyeztetéshez használjuk',
        pattern: PHONE, patternMessage: 'Érvényes telefonszámot adj meg' },
      { name: 'kerelmezoEmail', label: 'Iskolai e-mail cím', maxLength: 255, inputMode: 'email', autocomplete: 'email',
        placeholder: 'nev@iskola.hu', hint: 'Nem kötelező',
        pattern: EMAIL, patternMessage: 'Érvényes e-mail címet adj meg' },
    ],
  },
];

export const TEXT_FIELDS = SECTIONS.flatMap((section) => section.fields);

// A két kötelező jelölőnégyzet (az űrlap alján); a szöveget a HTML tartalmazza
export const CONSENT_FIELDS = [
  { name: 'adatkezelesElfogadva', message: 'Az adatkezelési tájékoztató elfogadása kötelező' },
  { name: 'nyilatkozatElfogadva', message: 'A nyilatkozat megtétele kötelező' },
];
