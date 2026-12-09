# EduSphere – Iskolai klub- és szakkörkezelő rendszer

Webalkalmazás, amely az iskolákban működő klubok és szakkörök szervezését, jelentkeztetését és nyilvántartását kezeli. A cél, hogy a diákok egyszerűen megtalálják és megpályázzák a szakköröket, a tanárok pedig átláthatóan kezelhessék a csoportjaikat – papíralapú adminisztráció nélkül.

> Technikumi vizsgaremek – Széchenyi István Technikum, Pécs

## Csapat

| Feladatkör | Név |
|---|---|
| Back-end | Molnár Csongor |
| Front-end és projektmenedzser | Sebestyén Gergő |
| Adatbázis | Gradwohl Áron |

## Funkciók

### Diák
- regisztráció, bejelentkezés, profil (adatok, jelszó, avatar, jelvények)
- csatlakozás iskolához meghívó linkkel vagy jelentkezéssel
- szakkörök böngészése és szűrése, részletek, időpontok
- jelentkezés szakkörre, saját jelentkezések követése
- szakkörök értékelése

### Tanár
- szakkörök létrehozása, szerkesztése, törlése
- jelentkezések elfogadása / elutasítása, résztvevők listája
- hirdetmények közzététele
- diákok és felhasználók kezelése az iskolán belül
- statisztikák (10 nézet) és CSV-export
- meghívó linkek készítése

### Rendszergazda (ADMIN)
- iskolák létrehozási kérelmeinek jóváhagyása / elutasítása
- iskolák és felhasználók kezelése, felfüggesztés / tiltás
- audit napló (ki mikor mit csinált)

## Szerepkörök

| Szerepkör | Jogosultság |
|---|---|
| `DIAK` | saját adatok, szakkörök megtekintése, jelentkezés, értékelés |
| `TANAR` | a saját iskolája szakköreinek, jelentkezéseinek és felhasználóinak kezelése |
| `SUPERADMIN` | az egész rendszer kezelése, iskolák jóváhagyása |

Új iskola létrehozásához rendszergazdai jóváhagyás kell. Az iskola alapítója ezután kap tanári jogot, és ő hívhat meg további tanárokat és diákokat.

## Használt technológiák

| Réteg | Technológia |
|---|---|
| Front-end (jelenlegi) | HTML5, CSS3, JavaScript (ES modulok) – működő prototípus, Figma terv alapján, mobile-first, reszponzív |
| Front-end (tervezett) | Angular – a prototípus átültetése keretrendszerre (lásd „Állapot és további tervek”) |
| Back-end | Java 21, Spring Boot 4.1.1, Spring Data JPA, REST (JSON) |
| Adatbázis | MySQL 5.7 |
| Verziókezelés | Git, GitHub |
| Tervezés | Figma, Jira |

A jelenlegi front-end külső könyvtárat nem használ. A keretrendszerre (Angular) való átállás a back-end módosítása nélkül megtehető, mert a két réteg csak a REST API-n keresztül kapcsolódik.

## Architektúra

```
Böngésző (HTML / CSS / JS)
        │  REST + JSON, Authorization: Bearer <token>
        ▼
Spring Boot  (controller → service → repository)
        │  JPA
        ▼
MySQL  (vizsgaremek adatbázis)
```
## Biztonság

- jelszavak mentése BCrypt hash-ként
- JWT alapú hitelesítés (HS256, lejárati idővel); minden `/api/**` végpont védett, kivéve a belépést és regisztrációt
- szerepkör- és tulajdonos-ellenőrzés a szerveren (egy felhasználó csak a saját adatait módosíthatja)
- kétlépcsős azonosítás (TOTP)
- felhasználók felfüggesztése / tiltása, puha törlés
- audit napló a fontos műveletekről

## Telepítés és futtatás

### Követelmények
- JDK 21
- Maven (vagy a projektben lévő wrapper)
- MySQL 5.7

### 1. Adatbázis
1. Hozz létre egy `vizsgaremek` nevű adatbázist.
2. Importáld a repóban lévő `vizsgaremek.sql` fájlt.
3. Állítsd be a kapcsolatot az `application.properties` fájlban (felhasználónév, jelszó).

### 2. Back-end
```bash
mvn spring-boot:run
```
A szerver a `http://localhost:8081` címen indul. A JWT titkos kulcsát környezeti változóban add meg (legalább 32 karakter):

```bash
export EDUSPHERE_JWT_SECRET="ide-jon-egy-legalabb-32-karakteres-titok"
```

Ha nincs megadva, a szerver minden indításkor új kulcsot generál – ilyenkor az indítás előtt kiadott tokenek érvénytelenné válnak.

## Projektstruktúra

```
├── src/main/java/…          # Spring Boot back-end
│   ├── controller/
│   ├── service/
│   ├── repository/
│   ├── model/ (entitások)
│   └── security/            # JWT, jogosultság-szabályok
├── src/main/resources/
│   └── static/              # front-end panelek és közös fájlok
│       ├── Shared/          # közös CSS, JS (http.js, session.js, config.js)
│       └── …_Panel/         # panelenként: HTML, CSS, JS, api.js
├── vizsgaremek.sql          # adatbázis
└── README.md
```

## Munkafolyamat

- Feladatkövetés: Jira; minden commit-üzenet az issue-kulccsal kezdődik (pl. `EDU-5: tanári felület`).
- A fejlesztés ágakon történik, a kész munka a fő ágba kerül.
- A front-end a verziók szerint épült; a változásokat verziónkénti változásnapló rögzíti.

## Állapot és további tervek

- [x] regisztráció, belépés, JWT
- [x] diák és tanári felület, statisztikák
- [x] iskolák, meghívók, admin panel, audit napló, 2FA
- [ ] front-end átültetése Angularra (kötelező keretrendszer), lásd lent
- [ ] bejelentkezési próbálkozások korlátozása (brute-force védelem)
- [ ] HTTPS
- [ ] elfelejtett jelszó oldal
- [ ] token visszavonás kijelentkezéskor

### Angular-átállás terve

A működő HTML/CSS/JS prototípus a követelményeket és a felületet rögzíti; az átültetés során a meglévő részek így kerülnek át:

Fejlesztés közben az Angular külön szerveren fut (`ng serve`, alapból a 4200-as porton), ezért a back-endnek engedélyeznie kell a CORS-t erre a címre. Éles buildnél a lefordított fájlok a `static` mappába kerülhetnek.

## Licenc

Iskolai vizsgaprojekt, nem kereskedelmi célú.
