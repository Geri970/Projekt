-- EduSphere – 8. verzió: a jelentkezés állapota (a tanár elfogadhatja / elutasíthatja)
-- Egyszer kell lefuttatni a "vizsgaremek" adatbázison (phpMyAdmin / MySQL Workbench).
-- Értékek: 'FUGGOBEN' (új jelentkezés), 'JOVAHAGYVA', 'ELUTASITVA'.

ALTER TABLE `jelentkezesek`
  ADD COLUMN `statusz` varchar(20) NOT NULL DEFAULT 'FUGGOBEN';

-- A már meglévő jelentkezések eddig is helyet foglaltak, ezért jóváhagyottnak számítanak:
UPDATE `jelentkezesek` SET `statusz` = 'JOVAHAGYVA';
