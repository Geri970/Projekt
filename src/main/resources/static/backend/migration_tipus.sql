-- EduSphere – 13. verzió: hirdetmény típusa (a front-end szűrőjéhez és címkéjéhez)
-- Egyszer kell lefuttatni a "vizsgaremek" adatbázison (phpMyAdmin / MySQL Workbench).
-- Értékek: 'FONTOS', 'INFORMACIO' vagy 'ESEMENY'. A back-end a NULL értéket INFORMACIO-ként kezeli.

ALTER TABLE `hirdetmenyek`
  ADD COLUMN `tipus` varchar(20) NOT NULL DEFAULT 'INFORMACIO';
