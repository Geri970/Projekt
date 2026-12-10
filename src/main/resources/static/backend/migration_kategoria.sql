-- EduSphere – 5. verzió: szakkör kategória (a front-end szűrőjéhez és címkéjéhez)
-- Egyszer kell lefuttatni a "vizsgaremek" adatbázison (phpMyAdmin / MySQL Workbench).
-- Értékek: 'SZAKKOR' vagy 'SPORT'. A back-end a NULL értéket SZAKKOR-ként kezeli.

ALTER TABLE `szakkorok`
  ADD COLUMN `kategoria` varchar(20) NOT NULL DEFAULT 'SZAKKOR';

-- A jelenlegi adatok közül a kosárlabdák sportok:
UPDATE `szakkorok` SET `kategoria` = 'SPORT' WHERE `id` IN (3, 4, 5);
