// rating-validate.js – az értékelő űrlap ellenőrzése.
// Csak gyors visszajelzés a felhasználónak: a megbízható ellenőrzést a szerver végzi.

// Az adatbázisban: ratings.opinion VARCHAR(255). A textarea maxlength attribútuma is ezt korlátozza.
export const OPINION_MAX_LENGTH = 255;

// Visszaadja a hibás mezők üzeneteit: { club?, star?, opinion? }. Üres objektum = minden rendben.
export function validateRating({ clubId, star, opinion }) {
  const errors = {};

  if (clubId === '') {
    errors.club = 'Válassz egy szakkört';
  }
  if (star === null) {
    errors.star = 'Adj meg legalább egy csillagot';
  }
  if (opinion === '') {
    errors.opinion = 'Írj egy rövid véleményt';
  } else if (opinion.length > OPINION_MAX_LENGTH) {
    errors.opinion = `A vélemény legfeljebb ${OPINION_MAX_LENGTH} karakter lehet`;
  }
  return errors;
}
