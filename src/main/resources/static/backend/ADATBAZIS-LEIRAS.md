> **FRISSÍTVE:** a `edusphere_teljes_adatbazis.sql` most már a valódi (2026.10.07-i) dumpból készült, a meglévő adatokkal, MySQL 5.7-re; a fejlécében felsorolt javításokkal (iskolak.description NULL, hosszak, státusz varchar). Az alábbi táblaleírás továbbra is érvényes; az `iskolak.status` varchar(10), a `user.role` ENUM maradt.

# EduSphere adatbázis – mi van és hogyan működik

Fájl: `edusphere_teljes_adatbazis.sql` – egyetlen szkript, ami üres `vizsgaremek` adatbázist hoz létre (a `DROP DATABASE` miatt **mindent töröl**).
Meglévő adatbázison továbbra is a `migration_*.sql` fájlok használhatók. A szkript a Java entitásokból készült; a régi táblák eredeti szkriptjét nem láttam,
ezért az első indításnál (`ddl-auto=validate`) derülhet ki, ha egy típus eltér.

## Táblák és kapcsolatok

```
user ──< iskola_tagsagok >── iskolak ──1:1── iskola_kerelmek
 │  └─ school_id ─────────────^    └─ founder_id ──> user
 ├──< szakkorok (teacher_id)  ── school_id ──> iskolak
 ├──< jelentkezesek >── szakkorok
 ├──< ratings       >── szakkorok
 └──< hirdetmenyek (teacher_id) ── school_id ──> iskolak
```

| Tábla | Mi ez | Fontos oszlopok |
|---|---|---|
| `user` | felhasználók | `name` (egyedi felhasználónév), `email` (egyedi), `password` (BCrypt), `role` (`DIAK` / `TANAR` / `SUPERADMIN`), `school_id` (aktív iskola), `is_banned`, `is_deleted` |
| `iskolak` | iskolák | `status` (`PENDING` / `APPROVED` / `REJECTED` / `SUSPENDED` – felfüggesztett), `om_id`, `institution_type`, `founder_id` |
| `iskola_kerelmek` | az alapítási kérelem személyes és igazoló adatai (külön tábla: a nyilvános lista ne érje el) | `school_id` (egyedi: 1 iskola – 1 kérelem), kapcsolattartók, `document_file` (UUID név a lemezen), `rejection_reason` |
| `iskola_tagsagok` | ki melyik iskolához tartozik / kért csatlakozást | `role` (`DIAK` / `TANAR`), `status` (`PENDING` / `ACTIVE` / `REJECTED`), `is_founder`, `decided_by`; egyedi: (`school_id`, `user_id`) |
| `szakkorok` | szakkörök és sportok | `kategoria` (`SZAKKOR` / `SPORT`), `max_letszam`, `teacher_id`, `school_id` |
| `jelentkezesek` | jelentkezés egy szakkörre | `statusz` (`FUGGOBEN` / `JOVAHAGYVA` / `ELUTASITVA`) |
| `ratings` | értékelés (1–5 csillag + vélemény) | `star`, `opinion` (max. 255) |
| `hirdetmenyek` | tanári hirdetmények | `tipus` (`FONTOS` / `INFORMACIO` / `ESEMENY`), `title` (100), `content` (1000) |

## Működési szabályok
- **Szerepkör két helyen:** a `user.role` a globális jogosultság; az `iskola_tagsagok.role` az iskolán belüli szerep. A jóváhagyás mindkettőt a szerver állítja, egy tranzakcióban. (Ez redundancia: ha egy felhasználó csak egy iskolában lehet, az `iskola_tagsagok.role` elhagyható – döntésre vár.)
- **Folyamat:** mindenki `DIAK`-ként regisztrál. Alapítás: `iskolak` (`PENDING`) + `iskola_kerelmek` + alapító tagság (`PENDING`); az admin jóváhagyja → iskola `APPROVED`, tagság `ACTIVE`, a kérelmező `TANAR`, `user.school_id` beáll. Csatlakozás: tagság `PENDING` → a tanár `ACTIVE` / `REJECTED`.
- **Soft delete:** `is_deleted` + `deleted_at` (user, iskolák, szakkörök, értékelések, hirdetmények); a lekérdezések ezeket kiszűrik.
- **Státuszok sima `varchar`**, nem `ENUM`: a JPA-validációval problémamentes, az érvényességet a szerver ellenőrzi.
- **Idegen kulcsok:** `ON DELETE CASCADE` ahol a gyermeksor önmagában értelmetlen (tagság, jelentkezés, értékelés, kérelem), `SET NULL` ahol a sor megmarad (szakkör tanár nélkül, hirdetmény).
- **Első admin:** regisztráció után `UPDATE user SET role='SUPERADMIN' WHERE name='...'`.

## Amit tudatosan nem tettem bele
- Egyedi kulcsot a `jelentkezesek` és `ratings` táblára (user + szakkör): nem tudom, hogy a kód engedi-e az újrajelentkezést / új értékelést; ha nem, érdemes hozzáadni.
- Fájlt az adatbázisban: a dokumentum a lemezen van (`edusphere.upload-dir`), az adatbázis csak a nevét tárolja.
- Teszt-adatok: nincsenek, a szkript üres adatbázist ad.

## Ellenőrzés
A szkriptet nem futtattam MySQL-ben (nincs MySQL ebben a környezetben), csak átnéztem az entitások oszlopneveivel és a szerver hossz-korlátaival szemben. Futtatás előtt mentsd el a meglévő adatokat.

---

## v25 – meghívó link

- **`iskola_meghivok`** (új): `id`, `school_id` → iskolak, `code` (egyedi, `XXXX-XXXX-XXXX`), `created_by` → user (a meghívó tanár), `created_at`, `expires_at` (7 nap), `revoked_at` (kitöltve = visszavont). Iskolánként egyszerre egy érvényes meghívó van: új készítésekor a régi `revoked_at` értéket kap.
- **`naplo`** (új, v27): `id`, `created_at`, `actor_id` / `actor_name` (a művelet végzője, a név a bejegyzéskor másolódik), `action` (pl. `SCHOOL_APPROVED`, `ROLE_REVOKED`, `USER_BANNED`, `ADMIN_LOGIN`, `TWO_FACTOR_ENABLED`), `target_type` (`SCHOOL` / `USER`), `target_id`, `target_name`, `detail` (pl. az indok). Idegen kulcs nincs: a bejegyzés a törölt felhasználó / iskola után is megmarad. Csak létrehozni és olvasni lehet.
- **`user`** új oszlopai (v27): `totp_secret` (a 2FA titka, Base32), `totp_enabled` (0 / 1), `totp_last_step` (az utoljára elfogadott időszelet, az újrafelhasználás ellen).
- **`iskola_tagsagok.invite_id`** (új, NULL lehet): melyik meghívóval csatlakozott a tag (innen a "csatlakozott vele: n fő" szám); a meghívó törlésekor NULL-ra áll.
- Szerepkör-redundancia: a `user.role` és az `iskola_tagsagok.role` ugyanazt az információt tárolja, a szerver mindkettőt együtt írja (tanárrá / diákká tétel, kilépés). Ha a projektben egy felhasználó csak egy iskolának lehet tagja, a tagság `role` oszlopa később elhagyható.
