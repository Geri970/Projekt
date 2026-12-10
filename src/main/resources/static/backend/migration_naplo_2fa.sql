-- v27: admin napló (naplo), kétlépcsős bejelentkezés (user.totp_*). Az iskola felfüggesztése új állapot (iskolak.status = 'SUSPENDED',
-- belefér a meglévő varchar(10) oszlopba), ahhoz nem kell séma-módosítás.
-- Egyszer futtatandó a v25-ös adatbázison (phpMyAdmin / mysql). Meglévő adatot nem módosít.

-- A napló szándékosan nem hivatkozik idegen kulccsal a user / iskolak táblákra: a bejegyzés akkor is megmarad, ha a felhasználó vagy az iskola később törlődik.
CREATE TABLE IF NOT EXISTS `naplo` (
  `id` int(11) NOT NULL AUTO_INCREMENT,
  `created_at` datetime NOT NULL,
  `actor_id` int(11) NOT NULL,
  `actor_name` varchar(50) NOT NULL,
  `action` varchar(40) NOT NULL,
  `target_type` varchar(20) DEFAULT NULL,
  `target_id` int(11) DEFAULT NULL,
  `target_name` varchar(120) DEFAULT NULL,
  `detail` varchar(500) DEFAULT NULL,
  PRIMARY KEY (`id`),
  KEY `idx_naplo_ido` (`created_at`)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4;

ALTER TABLE `user`
  ADD COLUMN `totp_secret` varchar(64) DEFAULT NULL,
  ADD COLUMN `totp_enabled` tinyint(1) NOT NULL DEFAULT '0',
  ADD COLUMN `totp_last_step` bigint(20) DEFAULT NULL;
