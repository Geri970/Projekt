-- EduSphere – 22. verzió: az iskola-alapítási kérelem részletes adatai (Figma: "Iskola létrehozása")
-- Egyszer kell lefuttatni a "vizsgaremek" adatbázison, a migration_iskola_tagsag.sql UTÁN.
--   iskolak.om_id, iskolak.institution_type   – az iskola nyilvános adatai (OM azonosító, intézménytípus); a régi iskoláknál NULL
--   iskola_kerelmek                           – a kérelem kapcsolattartási és igazoló adatai (személyes adatok: külön táblában)

ALTER TABLE `iskolak`
  ADD COLUMN `om_id` varchar(6) NULL,
  ADD COLUMN `institution_type` varchar(30) NULL,
  MODIFY `description` varchar(255) NULL,        -- a v22 már nem tölti; NOT NULL mellett az alapítás hibával elszállna
  MODIFY `name` varchar(120) NOT NULL,           -- a validátor 120 karaktert enged (volt: 50)
  MODIFY `city` varchar(80) NOT NULL;            -- a validátor 80 karaktert enged (volt: 50)

-- A státusz ENUM('pending','approved','rejected') volt (kisbetűs); a szerver nagybetűset ír: sima varchar lesz, nagybetűs értékekkel
ALTER TABLE `iskolak` MODIFY `status` varchar(10) NOT NULL DEFAULT 'PENDING';
UPDATE `iskolak` SET `status` = UPPER(`status`);

-- A szerver hosszkorlátai nagyobbak, mint a régi oszlopok (hirdetmény szövege 1000, szakkör neve 100 karakter)
ALTER TABLE `hirdetmenyek` MODIFY `content` varchar(1000) NOT NULL;
ALTER TABLE `szakkorok` MODIFY `name` varchar(100) NOT NULL;

-- Két azonos nevű felhasználó hibát okozna belépéskor (előtte ellenőrizd: SELECT name, COUNT(*) FROM user GROUP BY name HAVING COUNT(*) > 1;)
ALTER TABLE `user` ADD UNIQUE KEY `uq_user_name` (`name`);

CREATE TABLE `iskola_kerelmek` (
  `id` int NOT NULL AUTO_INCREMENT,
  `school_id` int NOT NULL,
  `maintainer` varchar(120) NULL,
  `website` varchar(255) NULL,
  `postal_code` varchar(4) NOT NULL,
  `street` varchar(120) NOT NULL,
  `office_phone` varchar(20) NOT NULL,
  `school_email` varchar(255) NOT NULL,
  `principal_name` varchar(100) NOT NULL,
  `deputy_name` varchar(100) NULL,
  `principal_email` varchar(255) NULL,
  `requester_name` varchar(100) NOT NULL,
  `requester_position` varchar(30) NOT NULL,
  `requester_phone` varchar(20) NOT NULL,
  `requester_email` varchar(255) NULL,
  `document_file` varchar(100) NULL,
  `document_name` varchar(100) NULL,
  `document_size` bigint NULL,
  `consent_at` datetime NULL,
  `rejection_reason` varchar(500) NULL,
  `decided_at` datetime NULL,
  PRIMARY KEY (`id`),
  UNIQUE KEY `uq_kerelem_iskola` (`school_id`)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4;

-- OPCIONÁLIS: idegen kulcs (előtte ellenőrizd az iskolak.id típusát: SHOW CREATE TABLE iskolak;)
-- ALTER TABLE `iskola_kerelmek`
--   ADD CONSTRAINT `fk_kerelem_iskola` FOREIGN KEY (`school_id`) REFERENCES `iskolak` (`id`) ON DELETE CASCADE;

