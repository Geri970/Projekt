// club-validate.js – a szakkör-űrlap ellenőrzése. Nem nyúl a DOM-hoz, csak a hibákat adja vissza.
// A szabályok megegyeznek a szerveréval (ClubService), így a szerver ritkán fog hibát jelezni.

export const LIMITS = { name: 100, description: 255, place: 100, minCapacity: 1, maxCapacity: 500 };

// values: { name, description, day, start, end, place, capacity }
// minCapacity: szerkesztésnél a jelenlegi jelentkezők száma (alá nem csökkenthető a létszám)
// Visszaad: { mezőNév: "hibaüzenet" } – üres objektum, ha minden rendben
export function validateClub(values, { minCapacity = LIMITS.minCapacity } = {}) {
  const errors = {};

  checkText(errors, 'name', values.name, LIMITS.name, 'A szakkör neve');
  checkText(errors, 'description', values.description, LIMITS.description, 'A szakkör leírása');
  checkText(errors, 'place', values.place, LIMITS.place, 'A szakkör helyszíne');

  if (values.day === '') {
    errors.day = 'Válassz napot!';
  }
  if (values.start === '') {
    errors.start = 'Add meg a kezdést!';
  }
  if (values.end === '') {
    errors.end = 'Add meg a befejezést!';
  } else if (values.start !== '' && values.end <= values.start) {
    errors.end = 'A vége legyen a kezdés után!'; // "HH:MM" szövegként is helyesen összehasonlítható
  }

  checkCapacity(errors, values.capacity, minCapacity);
  return errors;
}

function checkText(errors, field, value, maxLength, label) {
  if (value.trim() === '') {
    errors[field] = `${label} kötelező!`;
  } else if (value.trim().length > maxLength) {
    errors[field] = `${label} legfeljebb ${maxLength} karakter lehet!`;
  }
}

function checkCapacity(errors, rawValue, minCapacity) {
  const capacity = Number(rawValue);

  if (rawValue.trim() === '' || !Number.isInteger(capacity)
    || capacity < LIMITS.minCapacity || capacity > LIMITS.maxCapacity) {
    errors.capacity = `A maximális létszám ${LIMITS.minCapacity} és ${LIMITS.maxCapacity} között lehet!`;
  } else if (capacity < minCapacity) {
    errors.capacity = `A létszám nem lehet kevesebb a jelenlegi jelentkezők számánál (${minCapacity})!`;
  }
}
