-- EduSphere – 19. verzió: a profil bővítése (Rólam szöveg, avatar, iskola, osztály)
-- Egyszer kell lefuttatni a "vizsgaremek" adatbázison (phpMyAdmin / MySQL Workbench).
-- Minden új oszlop elhagyható (NULL), a meglévő felhasználók érintetlenek maradnak.
--   bio          – bemutatkozás, legfeljebb 200 karakter
--   avatar       – az előre megadott készletből választott kép KULCSA (pl. 'rocket'), nem fájlnév
--   avatar_color – az avatar háttérszínének kulcsa (pl. 'blue')
--   school_id    – az iskola azonosítója (iskolak.id), a szerver csak létező, jóváhagyott iskolát fogad el
--   class_name   – az osztály jele (pl. '13.B'), csak diákoknál

ALTER TABLE `user`
  ADD COLUMN `bio` varchar(200) NULL,
  ADD COLUMN `avatar` varchar(20) NULL,
  ADD COLUMN `avatar_color` varchar(20) NULL,
  ADD COLUMN `school_id` int NULL,
  ADD COLUMN `class_name` varchar(10) NULL;

-- OPCIONÁLIS: idegen kulcs az iskolához. Előtte ellenőrizd az iskolak.id típusát (SHOW CREATE TABLE iskolak;),
-- mert a két oszlop típusának (INT / INT UNSIGNED) egyeznie kell. Nélküle is működik: a szerver ellenőrzi az iskolát.
-- ALTER TABLE `user`
--   ADD CONSTRAINT `fk_user_school` FOREIGN KEY (`school_id`) REFERENCES `iskolak` (`id`) ON DELETE SET NULL;
