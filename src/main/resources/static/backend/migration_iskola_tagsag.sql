-- EduSphere – 21. verzió: iskolai tagság (csatlakozási kérelmek, alapító tanár)
-- Egyszer kell lefuttatni a "vizsgaremek" adatbázison (phpMyAdmin / MySQL Workbench), a migration_profil.sql UTÁN.
--   iskolak.founder_id      – az alapítási kérelmet benyújtó felhasználó (a régi iskoláknál NULL)
--   iskola_tagsagok         – egy felhasználó kapcsolata egy iskolával (kérelem, majd tagság)
--     role      'DIAK' | 'TANAR'  (az iskolán belüli szerepkör)
--     status    'PENDING' | 'ACTIVE' | 'REJECTED'
--     is_founder 1, ha ő az iskola alapítója
--   A user.school_id (migration_profil.sql) az aktív tagság iskoláját mutatja; a szerver tölti.

ALTER TABLE `iskolak`
  ADD COLUMN `founder_id` int NULL;

-- A szerver az iskola állapotát nagybetűvel ('PENDING', 'APPROVED', 'REJECTED') írja; a régi sorokat egységesítjük
UPDATE `iskolak` SET `status` = UPPER(`status`);

CREATE TABLE `iskola_tagsagok` (
  `id` int NOT NULL AUTO_INCREMENT,
  `school_id` int NOT NULL,
  `user_id` int NOT NULL,
  `role` varchar(10) NOT NULL DEFAULT 'DIAK',
  `is_founder` tinyint(1) NOT NULL DEFAULT 0,
  `status` varchar(10) NOT NULL DEFAULT 'PENDING',
  `requested_at` datetime NOT NULL,
  `decided_at` datetime NULL,
  `decided_by` int NULL,
  PRIMARY KEY (`id`),
  UNIQUE KEY `uq_tagsag_iskola_user` (`school_id`, `user_id`),
  KEY `idx_tagsag_user` (`user_id`)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4;

-- OPCIONÁLIS: idegen kulcsok (előtte ellenőrizd az iskolak.id és user.id típusát: SHOW CREATE TABLE iskolak; SHOW CREATE TABLE user;)
-- ALTER TABLE `iskola_tagsagok`
--   ADD CONSTRAINT `fk_tagsag_iskola` FOREIGN KEY (`school_id`) REFERENCES `iskolak` (`id`) ON DELETE CASCADE,
--   ADD CONSTRAINT `fk_tagsag_user` FOREIGN KEY (`user_id`) REFERENCES `user` (`id`) ON DELETE CASCADE;
