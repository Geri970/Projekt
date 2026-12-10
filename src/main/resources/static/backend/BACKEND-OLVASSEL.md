# Regisztráció és bejelentkezés – amit a back-endnek tudnia kell

> **v30:** a JWT előtti (v27-es) állapot áll helyre. A java.zip mentés (v24) + a v25–v27 különbség az `EduSphere-backend-v30-java-fajlok.txt` fájlban
> és a kész `.java` fájlokként a `backend/java-v30/src` mappában van. A fejléc leírja az adatbázis-migrációk sorrendjét és a `User.java` javítást.

A regisztráció és a login panel front-endje ezeket a végpontokat hívja. A `src/` mappában lévő Java fájlok ezt valósítják meg,
a projekt `src/main/java` mappájába másolhatók (felülírják a régi `AuthController`, `AuthService`, `RegisterRequest` fájlokat).

## Regisztráció

`POST /api/auth/register`

Kérés (JSON): `{ "username": "diak", "email": "diak@iskola.hu", "password": "jelszo123" }`

Siker: `201 Created` + `{ "id": 1, "username": "diak", "role": "DIAK" }`. Mindenki diákként regisztrál (a `role` nem adható meg a kérésben).

| Állapotkód | Mikor | field |
|---|---|---|
| 400 | Hibás adat (üres, túl rövid/hosszú, érvénytelen e-mail) | `username`, `email` vagy `password` |
| 409 | Foglalt felhasználónév vagy e-mail | `username` vagy `email` |

A regisztráció után a front-end rögtön bejelentkezettnek tekinti a felhasználót, és a diák felületre viszi.

## Bejelentkezés

`POST /api/auth/login`

Kérés (JSON):

```json
{ "username": "diak", "password": "jelszo123" }
```

Siker: `200 OK`

```json
{ "id": 1, "username": "diak", "role": "DIAK" }
```

A `role` értéke: `DIAK`, `TANAR` vagy `SUPERADMIN`. A front-end ez alapján választ felületet.

Hiba: a megfelelő állapotkód és JSON `{ "field": ..., "message": ... }`

| Állapotkód | Mikor | field |
|---|---|---|
| 401 | Nem létező, törölt vagy rossz jelszavú fiók (ugyanaz az üzenet mindháromra) | `credentials` |
| 403 | Letiltott fiók (csak helyes jelszó után) | nincs (null) |

## Fájlok

- `AuthController` – `/api/auth/register` és `/api/auth/login`
- `AuthService` – a logika (BCrypt jelszó-ellenőrzés, hibák)
- `LoginRequest`, `RegisterRequest` – a kérések
- `AuthResponse`, `ErrorResponse` – a válaszok
- `ApiException`, `GlobalExceptionHandler` – a hibák egységes JSON-ná alakítása

Új dependency nem kell.

## Még nyitott (a bejelentkezéshez tartozik)

A szerver még nem ad tokent vagy munkamenetet, ezért a `/api/users/{id}/tiltas`, `/delete` és `/tanar`
végpontok jelenleg bárkinek elérhetők. Ehhez Spring Security vagy JWT szükséges.

---

# Diák főoldal – amit a back-endnek tudnia kell

A főoldal (`Student_Panel/home.html`) ezeket a végpontokat hívja (a hívások az `Student_Panel/js/api.js`-ben vannak, mindegyik fölött `TODO-BACKEND` komment írja le a várt formátumot).

| Végpont | Állapot | Megjegyzés |
|---|---|---|
| `GET /api/dashboard` | megvan | a banner `users`, `schools`, `clubs`, `registrations` számait használja |
| `GET /api/szakkor` | megvan, **bővítendő** | lásd lent: `kategoria`, `ertekelesekSzama` |
| `GET /api/hirdetmeny` | megvan | a front-end a legfrissebbet (`createdAt`) mutatja. Később: iskolánként szűrve |
| `GET /api/jelentkezes/user/{id}` | megvan, **bővítendő** | lásd lent: állapot (`statusz`) hiányzik |
| `POST /api/jelentkezes` | megvan, **javítandó** | lásd lent |
| `GET /api/me/counters` | **nincs** | olvasatlan üzenetek/értesítések: `{ "messages": 3, "notifications": 2 }` (üzenet funkció még nincs) |

## Mi hiányzik / mit kell javítani

1. **Szakkör kategória** (`kategoria`: `SZAKKOR` | `SPORT`) – a tervben van szűrő ("Szakkörök / Sportok") és címke. Az adatbázisban ehhez oszlop vagy a `club_categories` tábla kell. Amíg nincs, minden szakkör "Szakkör".
2. **Értékelések száma** (`ertekelesekSzama`) – a csillag mellett jelenik meg. Hiányában a front-end nem mutatja.
3. **Jelentkezés állapota** (`statusz`: `JOVAHAGYVA` | `FUGGOBEN` | `ELUTASITVA`) – a tervben a diák látja, hogy a tanár jóváhagyta-e. A `jelentkezesek` táblában nincs ilyen oszlop. Hiányában "Jelentkezve" látszik.
4. **A jelentkezések listája csak `clubId`-t ad**, a szakkör nevét a front-end a szakkörlistából párosítja. Egy külön DTO (szakkör neve + időpont) egyszerűbb lenne.
5. **`POST /api/jelentkezes` hibái**: jelenleg sima szöveg, `200 OK` ("Már jelentkeztél erre a szakkörre!", "A szakkör betelt!"). Ezeket `ApiException`-nel, `409`/`404` kóddal kell visszaadni, JSON `{ "message": "..." }` formában (mint az `AuthService`-ben). Siker: `201 Created`.
6. **Mezőnév a kérésben**: az `Application.setSzakkorId()` miatt a kérés `{ "userId": 1, "szakkorId": 5 }`, a válaszban viszont `clubId` szerepel (a getter `getCLubId`). Érdemes egységesíteni (`getClubId`).
7. A `userId`-t most a kliens küldi. Token/JWT után a szerver a bejelentkezett felhasználóból kell hogy vegye.

---

# Szakkörök oldal – újdonságok a back-endnek (v3)

- Végpontok: ugyanazok, mint a főoldalon (`GET /api/szakkor`, `GET /api/jelentkezes/user/{id}`, `POST /api/jelentkezes`). Új végpont nem kell.
- A szűrés (kategória, nap, helyszín), a rendezés és a lapozás (oldalanként 6 kártya) egyelőre a front-endben történik, mert a lista kicsi.
  Ha sok szakkör lesz, a `GET /api/szakkor` kaphat szerveroldali szűrést és lapozást (pl. `?kategoria=&nap=&helyszin=&rendezes=&oldal=`).
- A "Nap" a front-endben az `idopont` első szavából jön (pl. "Kedd 15:00–17:00" -> "Kedd"). Ha külön `nap` mező készül, azt érdemes használni.
- A terv "Versenyek" szűrője nincs benne, mert nincs hozzá adat (kategória oszlop ügye, lásd fent).

---

# Szakkör részletei oldal – a back-endnek (v4)

Az oldal a `club-detail.html?id=<szakkör azonosító>` címen nyílik. Az adatok:

| Végpont | Állapot | Megjegyzés |
|---|---|---|
| `GET /api/szakkor/{id}` | **nincs** | amíg nincs, a front-end a teljes listából keresi ki a szakkört. Hiba: `404` + `{ "message": "Nincs ilyen szakkör!" }` |
| `GET /api/rating/szakkor/{id}` | megvan | az értékelések listája (`star`, `opinion`, `userName`, `createdAt`) |
| `GET /api/jelentkezes/user/{id}` | megvan | hogy a diák jelentkezett-e már (a gomb "Jelentkeztél" lesz) |
| `POST /api/jelentkezes` | megvan, javítandó | lásd a főoldali szakaszt (hibák: 409 JSON, ne 200 + szöveg) |

A tervben szereplő, de a back-endben még nem létező adatok. A `GET /api/szakkor/{id}` válaszában érkezhetnek, **mind opcionális**: ha hiányzik, az adott rész az oldalon egyszerűen nem jelenik meg.

- `tanarNev` – vezető tanár neve
- `kezdes` – a szakkör kezdete (`2025-09-16`)
- `korosztaly` – pl. "9–12. évfolyam"
- `jelentkezesMod` – pl. "Tanári jóváhagyással"
- `feltetelek` – szöveges lista
- `kovetkezoAlkalmak` – `[ { "datum": "2025-09-30", "tema": "...", "idopont": "15:00–17:00" } ]`

Nincs hozzá végpont: "Üzenet a tanárnak" (üzenetküldés), "Mentés kedvencként" (a gomb nincs az oldalon).


---

# v5 – a front-end az igazi back-enddel és adatbázissal (a back-end ezek szerint módosult)

A teljes, módosított projekt: `EduSphere-backend-v5.zip`. Az adatbázist egyszer ki kell egészíteni: `migration_kategoria.sql`
(új `szakkorok.kategoria` oszlop, mert az `ddl-auto=validate` hibát dobna nélküle).

## Megváltozott / új végpontok
| Végpont | Mi változott |
|---|---|
| `GET /api/szakkor` | A válasz új mezői: `ertekelesekSzama`, `tanarNev`, `kategoria` (`SZAKKOR`/`SPORT`). `atlagErtekeles` `null`, ha még nincs értékelés (korábban 0.0, ami félrevezető). |
| `GET /api/szakkor/{id}` | ÚJ. Ugyanaz a forma. 404 `{message:"Nincs ilyen szakkör!"}`, ha nincs vagy törölt. |
| `POST /api/jelentkezes` | Kérés: `{ "userId", "clubId" }` (új `ApplicationRequest`; a korábbi `szakkorId` elnevezés-eltérés megszűnt). Siker: **201**. Hibák JSON-ban, `ApiException`-nel: 404 (nincs felhasználó/szakkör), 403 (tiltott), 409 (már jelentkezett / betelt). Korábban sima szöveg és 200 OK volt. |
| minden `/api/**` | `WebConfig`: CORS engedély `http://localhost:*` és `http://127.0.0.1:*` forrásokra (a Live Server más porton fut). |

## Kisebb javítások
- `Rating.setClubId(Integer szakkorId)` a saját mezőjét önmagával írta felül (`this.clubId = clubId`), ezért mentéskor a szakkör azonosítója elveszhetett. Javítva.
- `ClubService.toResponse(...)`: egy helyen áll össze a lista és a részletek válasza (nincs duplikált kód).
- A `tanarNev` csak akkor jön, ha a `teacher_id` egy nem törölt TANAR szerepű felhasználó. (Az adatbázisban a 4-es szakkör `teacher_id`-ja az 1-es felhasználó, aki törölt DIAK. Érdemes javítani.)

## Amit a front-end még NEM kap meg (nincs az adatbázisban, a front-end elrejti)
`kezdes`, `korosztaly`, `jelentkezesMod`, `feltetelek`, `kovetkezoAlkalmak`; jelentkezés-állapot (`statusz`); üzenet/értesítés számlálók (`GET /api/me/counters`).

## Figyelem (nem a front-end hibája, de érdemes tudni)
- A `hirdetmenyek` táblában lévő teszt hirdetmény szövege nem megfelelő, és a főoldalon megjelenik. Cseréljétek le értelmes szövegre.
- A `ratings` tábla törölt felhasználóktól származó értékelést is tartalmaz, és az `ertekelesekSzama`/átlag ezt is számolja. A felhasználó törlésekor az értékelések soft delete-je is kellene.
- A dashboard számlálói (`users`, `clubs`...) a soft delete-elt sorokat is számolják.
- Spring Security / JWT még nincs: a `/api/users/{id}/tiltas`, `/delete`, `/tanar` végpontok bárki számára elérhetők.


---

# v6 – Saját jelentkezéseim oldal (a back-end ezek szerint módosult)

A módosított projekt: `EduSphere-backend-v6.zip` (adatbázis-módosítás nincs, a v5 migráció elég).

## Mit használ az oldal
| Végpont | Megjegyzés |
|---|---|
| `GET /api/jelentkezes/user/{userId}` | már létezik: `[ { id, userId, clubId, jelentkezesDatum } ]`. A szakkör adatait a front-end a `GET /api/szakkor` listából párosítja. |
| `DELETE /api/jelentkezes/{id}?userId={userId}` | ÚJ viselkedés. Siker: **204 No Content**. Hiba JSON-ban: 404 (nincs ilyen jelentkezés), 403 (a jelentkezés nem ennek a felhasználónak a sajátja). Korábban sima szöveget adott vissza, és bárki törölhetett bárkiét. |

## Kód
- `ApplicationService.torles(id, userId)` `ApiException`-t dob; `ApplicationController.torles` 204-et ad.

## Figyelem
- A `userId` a kérésben csak ideiglenes védelem (bárki megadhat bármilyen azonosítót). JWT bevezetése után a szerver a tokenből tudja a felhasználót, és a paraméter elhagyható.
- A jelentkezés állapota (jóváhagyva / függőben) még nincs az adatbázisban, ezért minden jelentkezés "Jelentkezve". Ha kell: `jelentkezesek.statusz` oszlop (`JOVAHAGYVA` / `FUGGOBEN` / `ELUTASITVA`), és a GET válasz kapjon `statusz` mezőt; a front-end már kezeli.
- Törölt szakkör jelentkezéseit a front-end nem mutatja. Érdemes a szakkör törlésekor a jelentkezéseket is kezelni.


---

# v7 – Értékeléseim oldal (a back-end ezek szerint módosult)

A módosított projekt: `EduSphere-backend-v7.zip` (adatbázis-módosítás nincs).

## Végpontok
| Végpont | Megjegyzés |
|---|---|
| `POST /api/rating` | ÚJ viselkedés. Kérés: `{ "userId", "clubId", "star", "opinion" }` (új `RatingRequest`). Siker: **201** + a mentett értékelés (`RatingResponse`). Hibák JSON-ban `{field, message}`: 400 (`field: "star"` ha nincs 1–5 között, `field: "opinion"` ha üres vagy 255 karakternél hosszabb), 403 (nem jelentkezett a szakkörre), 404 (nincs felhasználó / szakkör), 409 (már értékelte). Korábban sima szöveg volt 200-zal. |
| `GET /api/rating/user/{userId}` | már létezett, a válasz kapott `clubId` mezőt (a front-end ebből tudja, mit értékelt már). |
| `GET /api/rating/szakkor/{id}`, `GET /api/rating` | a válasz szintén kapott `clubId` mezőt. |

## Üzleti szabály
- Csak olyan szakkört értékelhet a diák, amire a jelentkezése jóváhagyott (`statusz` = `JOVAHAGYVA`; v14-től, korábban elég volt a jelentkezés), és csak egyszer (a törölt értékelés nem számít).
- A vélemény kötelező (`ratings.opinion` NOT NULL, VARCHAR(255)).

## Kód
- `RatingService`: egyetlen `toResponse` metódus építi a válaszokat (korábban 3 helyen másolva volt). A konstansok: `MIN_STAR`, `MAX_STAR`, `MAX_OPINION_LENGTH`.
- `RatingRepository.existsByUserIdAndClubIdAndIsDeletedFalse`: új lekérdezés.

## Figyelem
- A `userId` a kérésben most is csak a kliens szava (JWT hiányában). Bejelentkezés-védelem után a tokenből kell venni.
- Értékelés törlése/módosítása (a `DELETE /api/rating/{id}` sima szöveget ad vissza) még nincs bekötve a front-enden, de ugyanígy érdemes JSON-ra cserélni.
- A régi adatok közt üres véleményű értékelés is van (id 1): az új szabály már nem engedi.


---

# v8 – jelentkezés-állapot és tanári elfogadás / elutasítás

A módosított fájlok teljes tartalma: `EduSphere-backend-v8-java-fajlok.txt`. Adatbázis-módosítás: `migration_statusz.sql` (új `jelentkezesek.statusz` oszlop).

| Végpont | Megjegyzés |
|---|---|
| `POST /api/jelentkezes` | az új jelentkezés állapota `FUGGOBEN`; a betelt-ellenőrzés az elutasítottakat nem számolja |
| `GET /api/jelentkezes/user/{id}` | a válasz kapott `statusz` mezőt (`FUGGOBEN` / `JOVAHAGYVA` / `ELUTASITVA`); a front-end már megjeleníti |
| `GET /api/jelentkezes/teacher/{teacherId}` | ÚJ: a tanár szakköreire érkezett jelentkezések `[ { id, clubId, clubName, userId, userName, userEmail, statusz, jelentkezesDatum } ]`; 404 / 403 (nem tanár) |
| `PUT /api/jelentkezes/{id}/status` | ÚJ: `{ "teacherId", "statusz" }`; 200 + frissített jelentkezés; 400 (`field: "statusz"`), 403 (nem az ő szakköre), 404, 409 (visszaállításkor betelt) |
| `GET /api/szakkor`, `GET /api/szakkor/{id}` | a `jelentkokSzama`/`jelentkezokSzama` az elutasított jelentkezéseket nem számolja |

Figyelem: a `teacherId` JWT hiányában csak a kliens szava. Dashboard-számlálók szándékosan változatlanok.
A tanári oldal (front-end) még nem készült el; ez a szerződés neki készült.


# v10 – tanári Jelentkezések kezelése oldal (front-end)

Back-end változás nincs, az oldal a v8 végpontjait használja (`GET /api/jelentkezes/teacher/{id}`, `PUT /api/jelentkezes/{id}/status`).

Később hasznos lehet (a Figma-terv táblázatában szerepel, de az adatbázisban nincs):
- a diák osztálya (`userClass`) és a jelentkezés megjegyzése (`megjegyzes`) a `TeacherApplicationResponse`-ban; ha ezek bekerülnek, a front-end két oszlopot ad a táblához;
- jóváhagyáskor / elutasításkor értesítés a diáknak (az Üzenetek funkcióval együtt).


# v11 – tanári Szakkörök kezelése (szakkör létrehozás / módosítás / törlés)

A módosított fájlok teljes tartalma: `EduSphere-backend-v11-java-fajlok.txt`. Adatbázis-módosítás nincs.

| Végpont | Megjegyzés |
|---|---|
| `POST /api/szakkor` | törzs: `{ name, leiras, idopont, helyszin, maxLetszam, kategoria, teacherId[, schoolId] }`; 201 + szakkör; 400 / 409 `{ field, message }`, 403 (nem tanár), 404 |
| `GET /api/szakkor/teacher/{id}` | most `ClubResponse` listát ad (`jelentkezokSzama` = foglalt helyek); 404 / 403 (nem tanár) |
| `PUT /api/szakkor/{id}/update` | törzs mint a POST-nál; csak a szakkör tanára; 200 + szakkör; 409, ha a létszám a jelenlegi jelentkezők száma alá csökkenne |
| `DELETE /api/szakkor/{id}/del?teacherId=3` | csak a szakkör tanára; 204 (soft delete) |

Figyelem:
- a korábbi `POST` sima szöveget (200-zal) vagy a mentett entitást adta, hibát nem lehetett felismerni; ez változott, de más oldal nem használta;
- iskola: ha nincs `schoolId` a kérésben, a tanár eddigi szakkörének iskoláját vesszük, ennek hiányában az egyetlen jóváhagyott iskolát. Tanár–iskola kapcsolat (tagság) nincs, ezért ez közelítés;
- a hosszkorlátok (név 100, leírás 255, időpont 50, helyszín 100) varchar(255) oszlopokat feltételeznek; ha az adatbázisban rövidebbek, a `ClubService` konstansait kell igazítani;
- a `teacherId` JWT hiányában csak a kliens szava.


# v12 – tanári Diákok és felhasználók kezelése

A módosított fájlok teljes tartalma: `backend/EduSphere-backend-v12-java-fajlok.txt` (UserResponse, UserService, UserController). Adatbázis-módosítás nincs.

| Végpont | Megjegyzés |
|---|---|
| `GET /api/users?actorId=3` | felhasználók listája `UserResponse` (`id, name, email, role, banned, createdAt`) formában; csak TANAR vagy SUPERADMIN kérheti (404 / 403) |
| `PUT /api/users/{id}/tanar?actorId=3` | tanárrá tétel; 200 + `UserResponse` |
| `PUT /api/users/{id}/diak?actorId=3` | diákká tétel; 409, ha a tanárnak van (nem törölt) szakköre |
| `PUT /api/users/{id}/tiltas?actorId=3` és `/feloldas` | tiltás / feloldás; 200 + `UserResponse` |
| `DELETE /api/users/{id}/delete?actorId=3` | törlés; 204; 409, ha a tanárnak van szakköre |
| `GET /api/users/stats` | változatlan |

Szabályok: saját magát senki nem módosíthatja (400); admin fiókot csak admin módosíthat (403); a hibák `{ field, message }` alakúak.

Figyelem:
- a régi, nyers entitást adó felhasználó-végpontok szerződése megváltozott; a statikus `user.html` oldal ezért nem működik tovább;
- a `actorId` JWT hiányában csak a kliens szava (bárki küldhet tanár-azonosítót);
- az adatbázisban nincs iskola-tagság, ezért a tanár MINDEN felhasználót lát és kezelhet;
- a `/api/users/stats` továbbra is hitelesítés nélküli.


# v13 – tanári Hirdetmények (hirdetmény létrehozás / módosítás / törlés)

A fájlok teljes tartalma: `backend/EduSphere-backend-v13-java-fajlok.txt`. **Adatbázis-módosítás van:** egyszer futtasd le a `backend/migration_tipus.sql`-t (új oszlop: `hirdetmenyek.tipus`, alapértelmezés `INFORMACIO`).

| Végpont | Megjegyzés |
|---|---|
| `POST /api/hirdetmeny` | törzs: `{ title, content, tipus, teacherId[, schoolId] }`; 201 + `NoticeResponse`; 400 `{ field, message }`, 403 (nem tanár), 404 |
| `GET /api/hirdetmeny/teacher/{id}` (és a többi GET) | a válaszban új `tipus` mező (`FONTOS` / `INFORMACIO` / `ESEMENY`) |
| `PUT /api/hirdetmeny/{id}` | törzs mint a POST-nál; csak a létrehozó tanár (403 különben); 200 + `NoticeResponse` |
| `DELETE /api/hirdetmeny/{id}?teacherId=3` | csak a létrehozó tanár; 204 (soft delete) |

Figyelem:
- a korábbi `POST` / `PUT` / `DELETE` sima szöveget adott vissza (200-zal, a hibát nem lehetett felismerni); ez változott, de más oldal nem használta;
- ellenőrzések: cím ≤100, szöveg ≤1000 karakter (a `content` oszlop hosszát nem ismerem; ha rövidebb, a `NoticeService` konstansait kell igazítani);
- az iskola meghatározása új, közös `SchoolResolver` osztályba került (a `ClubService` is ezt használja, viselkedése nem változott): ha nincs `schoolId`, a tanár eddigi iskoláját, ennek hiányában az egyetlen jóváhagyott iskolát vesszük. Tanár–iskola kapcsolat híján ez közelítés;
- a Figma-terv célcsoportot, lejáratot és piszkozat állapotot is mutat; ezek az adatbázisban nincsenek, ezért a front-end nem kezeli őket;
- a `teacherId` JWT hiányában csak a kliens szava.


# v14 – értékelés csak jóváhagyott jelentkezés esetén

A módosított fájlok teljes tartalma: `backend/EduSphere-backend-v14-java-fajlok.txt` (ApplicationRepository, RatingService). Adatbázis-módosítás nincs.

- `POST /api/rating`: csak akkor fogadja el az értékelést, ha a diáknak van a szakkörre **`JOVAHAGYVA`** állapotú jelentkezése; a `FUGGOBEN` és az `ELUTASITVA` nem elég. Hiba: `403` + `{ "message": "Csak olyan szakkört értékelhetsz, amire a jelentkezésedet jóváhagyták!" }`.
- Új repository-metódus: `ApplicationRepository.existsByUserIdAndClubIdAndStatusz(userId, clubId, statusz)` (Spring Data név-származtatás: indításkor derül ki, ha elírtam).
- A már leadott értékelések megmaradnak akkor is, ha a jelentkezés állapota később megváltozik (az értékelés nem törlődik automatikusan).


# v15 – tanári Statisztikák (nincs back-end változás)

Az oldal a már meglévő végpontokból számol, új Java fájl és új adatbázis-oszlop nincs:
- `GET /api/szakkor/teacher/{teacherId}` – `ClubResponse`: `maxLetszam`, `jelentkezokSzama` (foglalt helyek), `atlagErtekeles`, `ertekelesekSzama`, `kategoria`;
- `GET /api/jelentkezes/teacher/{teacherId}` – `clubId`, `statusz`, `jelentkezesDatum`.

A számítás (havi bontás, telítettség, átlagok, toplista, megoszlás) a böngészőben történik. Figyelem:
- a Figma-terv "Átlagos részvétel" (jelenléti adat) és "Várólistán" mutatóihoz, a tanév-választóhoz és a változás-jelzésekhez ("+24 / hét") az adatbázisban nincs adat, ezért ezek kimaradtak; helyettük "Átlagos telítettség" és "Döntésre vár" (függő jelentkezések) szerepel;
- ha az adatmennyiség megnő (sok szakkör és jelentkezés), érdemes egy összesítő végpontot (`GET /api/statisztika/teacher/{id}`) készíteni, hogy ne kelljen az összes jelentkezést letölteni;
- a `teacherId` JWT hiányában csak a kliens szava.


# v16 – tanári értékelések végpont (Statisztikák / Értékelések)

A módosított fájlok teljes tartalma: `backend/EduSphere-backend-v16-java-fajlok.txt` (RatingController, RatingService, RatingRepository). Adatbázis-módosítás nincs.

| Végpont | Leírás |
|---|---|
| `GET /api/rating/teacher/{teacherId}` | a tanár (nem törölt) szakköreinek nem törölt értékelései: `[{ id, clubId, star, opinion, userName, szakkorName, createdAt }]`; üres lista, ha nincs szakköre |

- Hibák: `404` (nincs ilyen tanár), `403` + `{ "message": "Ez a lista csak tanároknak érhető el!" }` (nem `TANAR` szerepkör);
- új repository-metódus: `RatingRepository.findByClubIdInAndIsDeletedFalse(Collection<Integer>)` (Spring Data név-származtatás: indításkor derül ki, ha elírtam);
- az oldal a többi adatot a meglévő végpontokból veszi: `GET /api/users?actorId=` (diákok, regisztráció dátuma), `GET /api/szakkor/teacher/{id}`, `GET /api/jelentkezes/teacher/{id}`;
- a `teacherId` JWT hiányában csak a kliens szava.


# v17 – Statisztikák 2. rész (nincs back-end változás)

Az új oldalak a meglévő végpontokat használják: `GET /api/szakkor` (`tanarNev`, `idopont`, `helyszin`, `kategoria`, foglalt helyek, értékelés), `GET /api/hirdetmeny/teacher/{teacherId}` (`tipus`, `createdAt`), valamint a v16-ban leírtakat. Új Java fájl és adatbázis-módosítás nincs.
- A "Tanárok" oldal az összes szakkört letölti (`GET /api/szakkor`, hitelesítés nélkül elérhető, mint a diák-oldalaké);
- az "Időpontok" oldal a szabad szöveges `idopont` mezőből olvassa ki a napot és az órát; pontosabb lenne külön nap és kezdési idő oszlop (adatbázis-változás, csak ha kell).


# v18 – Profil (saját fiók)

A fájlok teljes tartalma: `backend/EduSphere-backend-v18-java-fajlok.txt` (új: `AccountController`, `AccountService`, `AccountValidator`, `ProfileUpdateRequest`, `PasswordChangeRequest`; módosított: `AuthService`, `UserRepository`). Adatbázis-módosítás nincs.

| Végpont | Leírás |
|---|---|
| `GET /api/account/{id}` | a saját fiók: `{ id, name, email, role, banned, createdAt }`; 404, ha nincs / törölt |
| `PUT /api/account/{id}/profile` | `{ username, email, currentPassword }` -> a módosított fiók; 400 / 403 (`field: currentPassword`) / 409 (`field: username` vagy `email`) |
| `PUT /api/account/{id}/password` | `{ currentPassword, newPassword }` -> 204; 400 (`field: newPassword`) / 403 (`field: currentPassword`) |

Figyelem:
- a belépés a `name` (felhasználónév) alapján történik, ezért a módosítás után az új névvel lehet belépni;
- a módosításokhoz a jelenlegi jelszó kell (JWT hiányában ez védi a fiókot); a `GET` viszont token nélkül bárkinek ad adatot, JWT-vel zárandó;
- a regisztráció szabályai az új `AccountValidator`-ba kerültek (viselkedésük nem változott), a profil is ezt használja;
- új repository-metódusok: `existsByNameAndIdNot`, `existsByEmailAndIdNot` (Spring Data név-származtatás: indításkor derül ki, ha elírtam).


# v19 – Profil bővítése (Rólam, avatar, iskola, osztály)

A fájlok teljes tartalma: `backend/EduSphere-backend-v19-java-fajlok.txt`. **Adatbázis: egyszer le kell futtatni a `backend/migration_profil.sql` fájlt** (a `user` táblán 5 új, elhagyható oszlop: `bio`, `avatar`, `avatar_color`, `school_id`, `class_name`); enélkül a szerver nem indul (`ddl-auto=validate`).
Új: `AboutUpdateRequest`, `AccountResponse`; módosított: `User`, `AuthResponse`, `AuthService`, `AccountValidator`, `AccountService`, `AccountController`.

| Végpont | Leírás |
|---|---|
| `PUT /api/account/{id}/about` | `{ bio, avatar, avatarColor, schoolId, className }` -> `AccountResponse`; jelszó nem kell; üres / null = törlés; 400 (`field`: `bio` / `avatar` / `avatarColor` / `className`), 404 (nincs fiók / iskola) |
| `GET /api/account/{id}`, `PUT .../profile` | most `AccountResponse`: `{ id, name, email, role, banned, createdAt, bio, avatar, avatarColor, schoolId, schoolName, className }` |
| `POST /api/auth/login`, `/register` | a válasz kapott `avatar`, `avatarColor` mezőt (null, ha nincs beállítva) |

- az avatar és a szín **kulcs** (pl. `rocket`, `blue`); a megengedett kulcsok az `AccountValidator`-ban és a front-end `Shared/js/avatar-options.js` fájljában vannak (két helyen kell egyezniük);
- az iskolát a meglévő `SchoolResolver` ellenőrzi (létezik, jóváhagyott), az osztály csak `DIAK` szerepkörnél adható meg;
- a `PUT .../about` jelszó nélkül hívható (a belépést nem érinti), de JWT hiányában az azonosító a kliens szava: JWT-vel zárandó;
- az iskola-választó a már meglévő `GET /api/school/APPROVED` végpontot használja;
- javasolt következő lépés: a `SchoolResolver` a tanár `school_id`-ját használja a szakkör / hirdetmény iskolájának meghatározásához (most a tanár eddigi szakköre alapján közelít).


# v20 – az avatar- és színlista bővítése

Egy fájl változik: `AccountValidator` (teljes tartalom: `backend/EduSphere-backend-v20-java-fajlok.txt`). Adatbázis-módosítás nincs.
- `AVATARS`: + `cat`, `dog`, `dumbbell`, `game`, `flask` (összesen 17); `AVATAR_COLORS`: 16 szín (a korábbi 8 megmaradt);
- a front-end `Shared/js/avatar-options.js` fájljának ugyanezt a két listát kell tartalmaznia; a mentett kulcsok visszafelé kompatibilisek.


# v21 – iskolai tagság (alapítási kérelem, csatlakozási kérelem)

A fájlok teljes tartalma: `backend/EduSphere-backend-v21-java-fajlok.txt`. **Adatbázis: egyszer le kell futtatni a `backend/migration_iskola_tagsag.sql` fájlt** (a `migration_profil.sql` után): `iskolak.founder_id` oszlop, az iskola `status` nagybetűsítése, új `iskola_tagsagok` tábla (`UNIQUE(school_id, user_id)`); enélkül a szerver nem indul (`ddl-auto=validate`).
Új: `Role`, `SchoolStatus`, `MembershipStatus`, `SchoolMember`, `SchoolMemberRepository`, `SchoolCreateRequest`, `MembershipRequest`, `MembershipResponse`, `MembershipService`, `MembershipController`;
módosított: `School`, `SchoolRepository`, `SchoolResponse`, `SchoolService`, `SchoolController`, `SchoolResolver`, `ClubService`, `NoticeService`, `AccountService`, `AboutUpdateRequest`.

**Folyamat:** mindenki diákként regisztrál. Iskola-alapítás: a diák kérelmet küld (`PENDING`), az admin jóváhagyja -> a kérelmező `TANAR` lesz, az iskola `user.school_id`-ja beállítódik, aktív alapító-tagsága létrejön. Csatlakozás: a diák kérelmet küld egy `APPROVED` iskolához, az iskola tanára jóváhagyja (`ACTIVE`) vagy elutasítja (`REJECTED`).

| Végpont | Leírás |
|---|---|
| `POST /api/school` | `{ founderId, name, varos, leiras }` -> 201 `SchoolResponse` (`statusz: PENDING`); 400 (`field`: `name` / `varos` / `leiras`), 403 (nem diák), 404, 409 (foglalt név: `field=name`; már tag / függő kérelem) |
| `GET /api/school/founder/{userId}` | a diák alapítási kérelmei (legújabb elöl) |
| `GET /api/school`, `/PENDING`, `/APPROVED`, `/REJECTED` | iskolák állapot szerint; a válasz: `{ id, name, varos, leiras, statusz, szakkorokSzama }` |
| `PUT /api/school/{id}/approve?actorId=` , `.../reject?actorId=` | csak `SUPERADMIN`; jóváhagyáskor a kérelmező tanár lesz (409, ha már elbírált) |
| `POST /api/membership` | `{ userId, schoolId }` -> 201 `MembershipResponse`; 400 (`schoolId`: nincs jóváhagyva), 403 (nem diák), 404, 409 |
| `GET /api/membership/user/{userId}` | a diák csatlakozási kérelmei és tagsága |
| `DELETE /api/membership/{id}?userId=` | a saját, függő kérelem visszavonása: 204; 403 / 409 |
| `GET /api/membership/school/{schoolId}?actorId=` | az iskola függő kérelmei (csak az iskola tanára) |
| `PUT /api/membership/{id}/approve?actorId=` , `.../reject?actorId=` | csak az iskola tanára dönthet |
| `PUT /api/account/{id}/about` | `schoolId` már nem része (figyelmen kívül marad) |

- az iskola állapota mostantól **nagybetűs**; a régi sorokat az SQL egységesíti, a vizsgálat kis-nagybetűtől független (`SchoolStatus.isApproved`). A v13-ban volt egy rejtett hiba: a `SchoolResolver` kisbetűs `approved`-ot várt, a `SchoolService` nagybetűset írt;
- a `SchoolResolver` először a tanár saját `user.school_id`-ját használja; ha a kérés másik iskolát nevez meg, 403;
- **JWT nélkül minden azonosító (`founderId`, `userId`, `actorId`) a kliens szava**: az admin és tanári műveletek védelme ezért csak addig tart, amíg senki nem hamisít azonosítót. A JWT bevezetése után az azonosítót a tokenből kell venni;
- a tanár továbbra is minden felhasználót kezel (a tagság alapú szűkítés a következő lépések egyike);
- a Spring Data származtatott lekérdezések (pl. `existsByFounderIdAndStatuszIgnoreCaseAndIsDeletedFalse`) indításkor derülnek ki, ha elírtam valamit.

---

# v22 – iskola-alapítási kérelem a Figma szerinti adatokkal

A Java fájlok: `backend/EduSphere-backend-v22-java-fajlok.txt`. **Adatbázis: egyszer le kell futtatni a `backend/migration_iskola_kerelem.sql` fájlt** (a `migration_iskola_tagsag.sql` után): `iskolak.om_id`, `iskolak.institution_type`, új `iskola_kerelmek` tábla; enélkül a szerver nem indul (`ddl-auto=validate`).
Új: `SchoolType`, `RequesterPosition`, `SchoolRequest`, `SchoolRequestRepository`, `SchoolCreateRequest` (19 mező), `SchoolRejectRequest`, `SchoolRequestResponse`, `StoredDocument`, `DocumentStorage`, `SchoolRequestValidator`, `SchoolRequestService`;
módosított: `School`, `SchoolRepository`, `SchoolMemberRepository`, `SchoolResponse`, `SchoolService`, `SchoolController`, `GlobalExceptionHandler`, `application.properties`.

| Végpont | Leírás |
|---|---|
| `POST /api/school` | **multipart/form-data**: `data` (JSON: founderId, name, omAzonosito, intezmenyTipus, fenntarto, weboldal, iranyitoszam, varos, utca, titkarsagTelefon, iskolaEmail, igazgatoNev, igazgatohelyettesNev, igazgatoEmail, kerelmezoNev, beosztas, kerelmezoTelefon, kerelmezoEmail, adatkezelesElfogadva, nyilatkozatElfogadva) + `document` (PDF/JPG/PNG, max. 5 MB) -> 201 `SchoolRequestResponse`; 400 (`field` = a hibás mező neve, a dokumentumnál `document`), 403, 404, 409 (foglalt név / OM azonosító, már van függő kérelem) |
| `GET /api/school/founder/{userId}` | a diák kérelmei (azonosító, állapot, elutasítás indoklása, beküldés ideje) |
| `PUT /api/school/{id}/reject?actorId=` | törzs: `{ "reason": "..." }` (az elutasítás indoklása) |
| `GET /api/school`, `/PENDING`, `/APPROVED`, `/REJECTED` | nyilvános mezők + `diakokSzama`, `tanarokSzama`, `szakkorokSzama` |

- a dokumentumot a **fájl első bájtjai** (PDF / JPG / PNG) alapján ellenőrzi, a mentett név UUID, az eredeti név nem kerül a lemezre;
- az ismétlődés-vizsgálat az elutasított / visszavont kérelmeket nem számítja;
- a személyes adatok (kapcsolattartó, igazgató) nem szerepelnek a nyilvános iskolalistában;
- **nincs JWT**: `founderId` / `actorId` a kliens szava; a dokumentumnak még nincs letöltő végpontja (az admin oldallal jön);
- a számlálók iskolánként külön lekérdezéssel készülnek (N+1; kis adatmennyiségnél elfogadható);
- a Spring Data lekérdezések, a multipart kezelés és a migráció csak az első valódi indításkor derül ki.

---

# v25 – iskolakezelés a tanári oldalon

A Java fájlok: `backend/EduSphere-backend-v25-java-fajlok.txt`. **Adatbázis: egyszer le kell futtatni a `backend/migration_meghivo.sql` fájlt** (új `iskola_meghivok` tábla, új `iskola_tagsagok.invite_id` oszlop); enélkül a szerver nem indul (`ddl-auto=validate`). Új, tiszta telepítésnél az `edusphere_teljes_adatbazis.sql` már tartalmazza.

| Végpont | Ki hívhatja | Leírás |
|---|---|---|
| `GET /api/invite/school/{schoolId}?actorId=` | az iskola tanára / admin | az érvényes meghívó (`code`, `expiresAt`, `joinedCount`); 404, ha nincs |
| `POST /api/invite/school/{schoolId}?actorId=` | az iskola tanára / admin | új meghívó (a régi érvénytelen lesz), 7 napig érvényes; 201 |
| `DELETE /api/invite/school/{schoolId}?actorId=` | az iskola tanára / admin | visszavonás; 204 |
| `GET /api/invite/{code}` | bárki | a fogadó oldal adatai (iskola, tanárok / diákok száma, meghívó neve); 404, ha érvénytelen / lejárt |
| `POST /api/invite/{code}/accept` `{userId}` | diák | azonnali, jóváhagyás nélküli csatlakozás; 403 nem diák, 409 már tag / függő kérelem |
| `DELETE /api/membership/leave?userId=` | tag | kilépés: `user.school_id = null`, a tanár diák lesz, a tagság sora törlődik; az alapító nem léphet ki (403) |

Módosult: `GET /api/users?actorId=` – a tanár csak a **saját iskolájának** felhasználóit látja (iskola nélküli tanár: üres lista), az admin mindenkit; a tanár csak a saját iskolája tagjait kezelheti, az **alapítót csak az admin** (403). A tanárrá / diákká tétel a `iskola_tagsagok.role` mezőt is átírja (a két szerepkör-érték szinkronban marad). Új `founder` mező a `UserResponse`-ban. A közös jogosultság-ellenőrzés a `SchoolAccess` osztályban van (a `MembershipService` és az `InviteService` is ezt használja).

Biztonsági megjegyzés (kritikus a támadáshoz): JWT nélkül az `actorId` / `userId` kliens által megadott érték. A tanári végpontok csak azt ellenőrzik, hogy az adott azonosító tanár-e az iskolában, azt nem, hogy a kérést valóban ő küldte. A meghívó kódja (12 véletlen karakter, `SecureRandom`) az egyetlen titok a csatlakozásnál. JWT / Spring Security bevezetése a következő fázisok egyike.

---

# v26 – admin panel

A Java fájlok: `backend/EduSphere-backend-v26-java-fajlok.txt` (12 fájl: 5 új, 7 módosított). **Adatbázis-változás nincs.**

| Végpont | Ki hívhatja | Leírás |
|---|---|---|
| `GET /api/school/requests?actorId=` | admin | az összes alapítási kérelem teljes adatokkal (`SchoolRequestResponse`), a legújabb elöl; 403, ha nem admin |
| `GET /api/school/request/{id}/document?actorId=` | admin | az igazoló dokumentum bájtjai (`Content-Type`: pdf / png / jpeg, `X-Content-Type-Options: nosniff`, `Content-Disposition: inline`); 403, 404 |
| `GET /api/admin/stats?actorId=` | admin | `{ pendingRequests, activeSchools, users, clubs, schoolsWithoutTeacher: [SchoolResponse] }` |

Módosult: `GET /api/users` – a `UserResponse` új `schoolName` mezőt kapott (az admin minden felhasználót lát, az iskola nevével). Az elbírálás a v22 végpontjain megy: `PUT /api/school/{id}/approve?actorId=`, `PUT /api/school/{id}/reject?actorId=` (törzs: `{ "reason": "..." }`, kötelező, legfeljebb 500 karakter, a hiba `field: "reason"`).

Szerkezet: az admin-ellenőrzés egy helyen van (`SchoolAccess.requireAdmin`), a `SchoolService` és az új szolgáltatások is ezt hívják. A `DocumentStorage.load` csak a feltöltési mappán belüli fájlt adja ki (a mentett név UUID, a mappán kívüli útvonal 404).

Biztonsági megjegyzés (kritikus a támadáshoz): JWT nélkül az `actorId` kliens által megadott érték, vagyis aki ismeri egy admin azonosítóját, lekérheti a kérelmeket és a dokumentumokat (személyes adat), és el is bírálhatja azokat. Hasonlóan: a `GET /api/school/founder/{userId}` bárkinek kiadja egy alapító kérelmét (személyes adatokkal). Ezeket a JWT / Spring Security bevezetése zárja le; addig a végpontok nem tekinthetők védettnek.

Nincs még: naplózás (ki, mikor, mit döntött), iskola felfüggesztése, kétlépcsős bejelentkezés (v27).


# v27 – napló, kétlépcsős bejelentkezés (2FA), iskola felfüggesztése, indokos tiltás

A Java fájlok: `backend/EduSphere-backend-v27-java-fajlok.txt` (26 fájl: 15 új, 11 módosított). **Adatbázis-változás VAN:** futtasd a `backend/migration_naplo_2fa.sql` fájlt (új `naplo` tábla, a `user` táblán `totp_secret`, `totp_enabled`, `totp_last_step`). A `ddl-auto=validate` miatt enélkül az alkalmazás nem indul. Teljes séma: `edusphere_teljes_adatbazis.sql`.

| Végpont | Ki hívhatja | Leírás |
|---|---|---|
| `GET /api/admin/log?actorId=` | admin | a napló legutóbbi 500 bejegyzése, legújabb elöl (`AuditLogResponse`) |
| `GET /api/admin/schools?actorId=` | admin | aktív + felfüggesztett iskolák számlálókkal |
| `PUT /api/school/{id}/suspend?actorId=` | admin | felfüggesztés, törzs `{ "reason" }` (kötelező, ≤ 500, hiba: `field: "reason"`), 409 ha nem `APPROVED` |
| `PUT /api/school/{id}/unsuspend?actorId=` | admin | visszaállítás, 409 ha nincs felfüggesztve |
| `PUT /api/users/{id}/tiltas`, `/diak` | tanár / admin | az adminnak az indok kötelező (`{ "reason" }`), a tanárnak elhagyható |
| `POST /api/auth/login` | bárki | 2FA-s fióknál `{ twoFactorRequired: true, challenge }` (a felhasználói mezők null) |
| `POST /api/auth/2fa/verify` | bárki a jeggyel | `{ challenge, code }` → a szokásos bejelentkezési válasz |
| `GET /api/auth/2fa/status?userId=` | – | `{ enabled }` |
| `POST /api/auth/2fa/setup` | – | `{ userId, password }` → `{ secret, otpauthUrl }` |
| `POST /api/auth/2fa/enable` | – | `{ userId, code }` → 204 |
| `POST /api/auth/2fa/disable` | – | `{ userId, password, code }` → 204 |

Szerkezet:
- **Napló:** `AuditService.record(...)` ugyanabban a tranzakcióban fut, mint a művelet (`@Transactional` a szolgáltatás metódusán), így nincs naplózatlan változás. A tábla idegen kulcs nélküli, csak hozzáfűzhető (törölt fiók / iskola után is olvasható).
- **TOTP:** `TotpService` – RFC 6238 (HMAC-SHA1, 6 jegy, 30 mp, ±1 lépés eltérés), a felhasznált időlépés a `totp_last_step`-ben, így ugyanaz a kód nem használható újra. Külső könyvtár nincs.
- **Belépési jegy:** `LoginChallengeStore` (memóriában, 5 perc, 5 próba, egyszer használható). Újraindításkor a függő jegyek elvesznek (újra be kell lépni).
- **Felfüggesztés:** a `SUSPENDED` állapotú iskolához nem lehet csatlakozni, meghívót használni, szakkört létrehozni (ezek az `isApproved` ellenőrzést használják). A már bent lévők adatai megmaradnak.

Biztonsági megjegyzések (a támadás előtt fontosak):
- JWT nélkül a 2FA csak a bejelentkezés lépését védi: az API többi része a kliens által megadott `actorId` / `userId`-nak hisz. A következő lépés a JWT / Spring Security; a JWT-t a 2FA-kód ellenőrzése UTÁN kell kiadni.
- A `totp_secret` szövegként van az adatbázisban (titkosítás nélkül), a jelszavas belépésre nincs kísérletszám-korlát (a jegy 5 próbája csak a 2. lépésre vonatkozik).
- Két egyszerre érkező kérés ugyanazzal a kóddal elvileg átcsúszhat (nincs adatbázis-zár a `totp_last_step`-en).
- Csak az admin belépése és hibás 2FA-kódja kerül a naplóba (nem minden felhasználóé).
- A napló lekérése legfeljebb 500 bejegyzés (nincs lapozás a szerveren).
- A 2FA beállítása a háttérben bármely felhasználónak elérhető, a felület csak az adminnak mutatja.

---

