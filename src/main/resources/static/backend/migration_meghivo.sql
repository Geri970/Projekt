-- v25: iskolai meghívó link (iskola_meghivok) + a tagság hivatkozása a meghívóra.
-- Egyszer futtatandó a v22/v24-es adatbázison (phpMyAdmin / mysql). Adatot nem módosít.

CREATE TABLE IF NOT EXISTS `iskola_meghivok` (
  `id` int(11) NOT NULL AUTO_INCREMENT,
  `school_id` int(11) NOT NULL,
  `code` varchar(20) NOT NULL,
  `created_by` int(11) NOT NULL,
  `created_at` datetime NOT NULL,
  `expires_at` datetime NOT NULL,
  `revoked_at` datetime DEFAULT NULL,
  PRIMARY KEY (`id`),
  UNIQUE KEY `uq_meghivo_kod` (`code`),
  KEY `idx_meghivo_iskola` (`school_id`),
  CONSTRAINT `fk_meghivo_iskola` FOREIGN KEY (`school_id`) REFERENCES `iskolak` (`id`),
  CONSTRAINT `fk_meghivo_tanar` FOREIGN KEY (`created_by`) REFERENCES `user` (`id`)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4;

ALTER TABLE `iskola_tagsagok`
  ADD COLUMN `invite_id` int(11) DEFAULT NULL,
  ADD KEY `idx_tagsag_meghivo` (`invite_id`),
  ADD CONSTRAINT `fk_tagsag_meghivo` FOREIGN KEY (`invite_id`) REFERENCES `iskola_meghivok` (`id`) ON DELETE SET NULL;
