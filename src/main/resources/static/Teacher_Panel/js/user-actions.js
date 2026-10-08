// user-actions.js – a felhasználókon végezhető műveletek leírása: megerősítő szöveg és sikerüzenet.
// A művelet kulcsa megegyezik a szerver végpontjának végével (tanar, diak, tiltas, feloldas) és a törléssel (delete).
// confirm: null, ha nem kell megerősítés (a visszaállító műveletnél).

export const USER_ACTIONS = {
  tanar: {
    confirm: {
      title: 'Tanárrá teszed?',
      text: (name) => `${name} tanári jogosultságot kap: szakköröket hozhat létre, és kezelheti a jelentkezéseket.`,
      button: 'Tanárrá teszem',
      isDanger: false,
    },
    success: (name) => `${name} mostantól tanár.`,
  },
  diak: {
    confirm: {
      title: 'Diákká teszed?',
      text: (name) => `${name} elveszíti a tanári jogosultságát.`,
      button: 'Diákká teszem',
      isDanger: true,
    },
    success: (name) => `${name} mostantól diák.`,
  },
  tiltas: {
    confirm: {
      title: 'Letiltod a felhasználót?',
      text: (name) => `${name} nem tud majd belépni, amíg fel nem oldod a tiltást.`,
      button: 'Letiltom',
      isDanger: true,
    },
    success: (name) => `${name} letiltva.`,
  },
  feloldas: {
    confirm: null,
    success: (name) => `${name} tiltása feloldva.`,
  },
  delete: {
    confirm: {
      title: 'Törlöd a fiókot?',
      text: (name) => `${name} fiókja törlődik, a felhasználó nem tud többé belépni. Ez a művelet nem vonható vissza.`,
      button: 'Törlés',
      isDanger: true,
    },
    success: (name) => `${name} fiókja törölve.`,
  },
};
