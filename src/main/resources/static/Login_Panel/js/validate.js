// validate.js – a bejelentkezési űrlap ellenőrzése.
// Ez csak gyors visszajelzés a felhasználónak. A valódi ellenőrzést a szerver (Spring Boot) végzi,
// mert a böngészős kód megkerülhető.

// Bejelentkezésnél csak azt nézzük, hogy ki van-e töltve a két mező.
// A hossz- és formátumszabályokat a regisztráció ellenőrzi, a belépésnél azt a szerver dönti el.
// Hibás érték esetén a hibaüzeneteket tartalmazó objektumot adja vissza, üres objektum = minden rendben.
export function validateLogin({ username, password }) {
  const errors = {};
  if (username === '') {
    errors.username = 'Add meg a felhasználónevedet';
  }
  if (password === '') {
    errors.password = 'Add meg a jelszavadat';
  }
  return errors;
}

// A kétlépcsős belépés kódja: pontosan 6 számjegy (a szóközöket a hívó már eltávolította)
export function validateTwoFactorCode(code) {
  return /^\d{6}$/.test(code) ? null : 'A kód 6 számjegyből áll';
}
