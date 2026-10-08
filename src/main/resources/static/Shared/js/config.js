// config.js – az egész projekt közös beállításai (egy helyen, hogy ne kelljen oldalanként átírni).

// true: kitalált (fake) adatok, back-end nélkül is kipróbálható az oldal.
// false: az igazi Spring Boot szerver (és az adatbázis) adatait használja.
export const USE_FAKE_BACKEND = false;

// A Spring Boot szerver címe (application.properties: server.port = 8081).
// A back-end WebConfig osztálya engedélyezi a localhost-os (pl. Live Server, 5500-as port) hívásokat.
export const API_BASE_URL = 'http://localhost:8081/api';
