// flash-message.js – egyszeri üzenet két oldal között (pl. "Szakkör létrehozva" az űrlap után a listán).
// A sessionStorage a böngészőlap bezárásáig él; az üzenet egyszer olvasható ki.

const FLASH_KEY = 'flashMessage';

export function setFlashMessage(message) {
  try {
    sessionStorage.setItem(FLASH_KEY, message);
  } catch (error) {
    // Ha a tárolás tiltott, az üzenet kimarad, a mentés ettől még sikeres
  }
}

// Null, ha nincs üzenet
export function consumeFlashMessage() {
  try {
    const message = sessionStorage.getItem(FLASH_KEY);
    sessionStorage.removeItem(FLASH_KEY);
    return message;
  } catch (error) {
    return null;
  }
}
