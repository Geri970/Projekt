-- =====================================================================================
-- EduSphere – adatbázis a v22-es verzióhoz (a 2026.10.07-i phpMyAdmin dump alapján, MySQL 5.7 kompatibilis)
--
-- MIT CSINÁL: a `vizsgaremek` adatbázis TÁBLÁIT újraépíti (előbb törli, majd létrehozza), és visszatölti a meglévő adatokat.
--   Importálás: phpMyAdmin -> a `vizsgaremek` adatbázis kiválasztása -> Importálás. Előtte készíts mentést!
--   Ezzel a fájllal NEM kell futtatni a migration_*.sql fájlokat (azok már benne vannak).
--
-- AZ EREDETI DUMPHOZ KÉPEST VÁLTOZIK (mindegyik a v21/v22 Java kód miatt kell):
--   iskolak          + om_id, institution_type (v22)                      + founder_id idegen kulcs
--                    description: NULL-t enged (a v22 már nem tölti, NOT NULL mellett az iskola-alapítás hibával elszállna)
--                    name 50 -> 120, city 50 -> 80 karakter (a v22 validátor ennyit enged)
--                    status: ENUM('pending',...) -> varchar(10), az értékek NAGYBETŰSEK (PENDING / APPROVED / REJECTED)
--   iskola_kerelmek  ÚJ tábla (v22: kérelem részletei, dokumentum, elutasítás indoklása)
--   iskola_tagsagok  ugyanaz, mint a dumpban, + idegen kulcsok
--   hirdetmenyek     content 255 -> 1000 karakter (a szerver 1000-et enged)
--   szakkorok        name 50 -> 100 karakter (a szerver 100-at enged)
--   user             + egyedi kulcs a felhasználónéven (a belépés név alapján keres, két azonos nevű felhasználó hibát okozna)
-- Az adatok változatlanok, kivéve az iskolak.status nagybetűsítését.
-- =====================================================================================

SET SQL_MODE = "NO_AUTO_VALUE_ON_ZERO";
SET FOREIGN_KEY_CHECKS = 0;
START TRANSACTION;
SET time_zone = "+00:00";


/*!40101 SET @OLD_CHARACTER_SET_CLIENT=@@CHARACTER_SET_CLIENT */;
/*!40101 SET @OLD_CHARACTER_SET_RESULTS=@@CHARACTER_SET_RESULTS */;
/*!40101 SET @OLD_COLLATION_CONNECTION=@@COLLATION_CONNECTION */;
/*!40101 SET NAMES utf8mb4 */;

--
-- Adatbázis: `vizsgaremek`
--

-- --------------------------------------------------------

--
-- Tábla szerkezet ehhez a táblához `hirdetmenyek`
--

DROP TABLE IF EXISTS `hirdetmenyek`;
CREATE TABLE `hirdetmenyek` (
  `id` int(11) NOT NULL,
  `title` varchar(255) NOT NULL,
  `content` varchar(1000) NOT NULL,
  `teacher_id` int(11) NOT NULL,
  `school_id` int(11) NOT NULL,
  `created_at` datetime NOT NULL DEFAULT CURRENT_TIMESTAMP,
  `updated_at` datetime NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
  `deleted_at` datetime DEFAULT NULL,
  `is_deleted` tinyint(1) NOT NULL DEFAULT '0',
  `tipus` varchar(20) NOT NULL DEFAULT 'INFORMACIO'
) ENGINE=InnoDB DEFAULT CHARSET=utf8;

--
-- A tábla adatainak kiíratása `hirdetmenyek`
--

INSERT INTO `hirdetmenyek` (`id`, `title`, `content`, `teacher_id`, `school_id`, `created_at`, `updated_at`, `deleted_at`, `is_deleted`, `tipus`) VALUES
(1, 'Zárt nap', 'Geri cigány', 3, 1, '2026-09-30 11:51:27', '2026-10-01 10:26:10', NULL, 0, 'INFORMACIO'),
(2, 'Látogatás az őserdőben gerivel', 'Ez egy teszt', 3, 1, '2026-10-02 11:26:15', '2026-10-02 11:26:15', NULL, 0, 'INFORMACIO'),
(3, 'Zarándokolás gerivel', 'LEMONDVA', 7, 1, '2026-10-02 12:58:04', '2026-10-02 13:02:44', NULL, 0, 'FONTOS'),
(4, 'Elmarad a eü szakkör', 'opopo', 7, 1, '2026-10-02 19:49:46', '2026-10-02 19:49:46', NULL, 0, 'FONTOS'),
(5, 'Nekéssetek', 'jiojioj', 7, 1, '2026-10-02 19:58:16', '2026-10-02 19:58:16', NULL, 0, 'FONTOS'),
(6, 'Elmarad a holnapi óra', 'Edit néni', 7, 1, '2026-10-02 20:18:20', '2026-10-02 20:18:20', NULL, 0, 'FONTOS'),
(7, 'Viktor a tagunk', 'anyadd picsajat', 7, 1, '2026-10-03 09:44:59', '2026-10-03 09:44:59', NULL, 0, 'FONTOS'),
(8, 'Anna itt van', 'csicska', 7, 1, '2026-10-04 10:03:42', '2026-10-04 10:03:42', NULL, 0, 'FONTOS'),
(9, 'Aron megjott', 'dwa', 7, 1, '2026-10-06 11:33:58', '2026-10-06 11:33:58', NULL, 0, 'FONTOS'),
(10, 'fgasz', 'ada', 9, 1, '2026-10-06 11:53:41', '2026-10-06 11:53:41', NULL, 0, 'FONTOS');

-- --------------------------------------------------------

--
-- Tábla szerkezet ehhez a táblához `iskolak`
--

DROP TABLE IF EXISTS `iskolak`;
CREATE TABLE `iskolak` (
  `id` int(11) NOT NULL,
  `name` varchar(120) NOT NULL,
  `city` varchar(80) NOT NULL,
  `description` varchar(255) DEFAULT NULL,
  `status` varchar(10) NOT NULL DEFAULT 'PENDING',
  `om_id` varchar(6) DEFAULT NULL,
  `institution_type` varchar(30) DEFAULT NULL,
  `created_at` datetime NOT NULL DEFAULT CURRENT_TIMESTAMP,
  `updated_at` datetime DEFAULT NULL,
  `deleted_at` datetime DEFAULT NULL,
  `is_deleted` tinyint(1) NOT NULL DEFAULT '0',
  `founder_id` int(11) DEFAULT NULL
) ENGINE=InnoDB DEFAULT CHARSET=utf8;

--
-- A tábla adatainak kiíratása `iskolak`
--

INSERT INTO `iskolak` (`id`, `name`, `city`, `description`, `status`, `created_at`, `updated_at`, `deleted_at`, `is_deleted`, `founder_id`) VALUES
(1, 'Pécsi SZC', 'Pécs', 'Teszt iskola', 'APPROVED', '2026-09-30 11:01:35', NULL, NULL, 0, NULL),
(2, 'Kandó Kálmán Technikum', 'Pécs', 'Informatikai és műszaki képzéseket nyújtó középiskola', 'PENDING', '2026-09-30 11:13:46', '2026-09-30 11:14:35', '2026-09-30 11:14:35', 1, NULL);

-- --------------------------------------------------------

--
-- Tábla szerkezet ehhez a táblához `iskola_tagsagok`
--

DROP TABLE IF EXISTS `iskola_tagsagok`;
CREATE TABLE `iskola_tagsagok` (
  `id` int(11) NOT NULL,
  `school_id` int(11) NOT NULL,
  `user_id` int(11) NOT NULL,
  `role` varchar(10) NOT NULL DEFAULT 'DIAK',
  `is_founder` tinyint(1) NOT NULL DEFAULT '0',
  `status` varchar(10) NOT NULL DEFAULT 'PENDING',
  `requested_at` datetime NOT NULL,
  `decided_at` datetime DEFAULT NULL,
  `decided_by` int(11) DEFAULT NULL,
  `invite_id` int(11) DEFAULT NULL
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4;

-- --------------------------------------------------------

--
-- Tábla szerkezet ehhez a táblához `iskola_meghivok` (ÚJ, v25)
--

DROP TABLE IF EXISTS `iskola_meghivok`;
CREATE TABLE `iskola_meghivok` (
  `id` int(11) NOT NULL,
  `school_id` int(11) NOT NULL,
  `code` varchar(20) NOT NULL,
  `created_by` int(11) NOT NULL,
  `created_at` datetime NOT NULL,
  `expires_at` datetime NOT NULL,
  `revoked_at` datetime DEFAULT NULL
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4;

-- --------------------------------------------------------

--
-- Tábla szerkezet ehhez a táblához `naplo` (ÚJ, v27): admin napló, idegen kulcs nélkül (a bejegyzés a törölt felhasználó / iskola után is megmarad)
--

DROP TABLE IF EXISTS `naplo`;
CREATE TABLE `naplo` (
  `id` int(11) NOT NULL,
  `created_at` datetime NOT NULL,
  `actor_id` int(11) NOT NULL,
  `actor_name` varchar(50) NOT NULL,
  `action` varchar(40) NOT NULL,
  `target_type` varchar(20) DEFAULT NULL,
  `target_id` int(11) DEFAULT NULL,
  `target_name` varchar(120) DEFAULT NULL,
  `detail` varchar(500) DEFAULT NULL
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4;

-- --------------------------------------------------------

--
-- Tábla szerkezet ehhez a táblához `iskola_kerelmek` (ÚJ, v22)
-- Az iskola-alapítási kérelem személyes és igazoló adatai (külön tábla: a nyilvános iskolalista ne érje el)
--

DROP TABLE IF EXISTS `iskola_kerelmek`;
CREATE TABLE `iskola_kerelmek` (
  `id` int(11) NOT NULL,
  `school_id` int(11) NOT NULL,
  `maintainer` varchar(120) DEFAULT NULL,
  `website` varchar(255) DEFAULT NULL,
  `postal_code` varchar(4) NOT NULL,
  `street` varchar(120) NOT NULL,
  `office_phone` varchar(20) NOT NULL,
  `school_email` varchar(255) NOT NULL,
  `principal_name` varchar(100) NOT NULL,
  `deputy_name` varchar(100) DEFAULT NULL,
  `principal_email` varchar(255) DEFAULT NULL,
  `requester_name` varchar(100) NOT NULL,
  `requester_position` varchar(30) NOT NULL,
  `requester_phone` varchar(20) NOT NULL,
  `requester_email` varchar(255) DEFAULT NULL,
  `document_file` varchar(100) DEFAULT NULL,
  `document_name` varchar(100) DEFAULT NULL,
  `document_size` bigint(20) DEFAULT NULL,
  `consent_at` datetime DEFAULT NULL,
  `rejection_reason` varchar(500) DEFAULT NULL,
  `decided_at` datetime DEFAULT NULL
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4;

-- --------------------------------------------------------

--
-- Tábla szerkezet ehhez a táblához `jelentkezesek`
--

DROP TABLE IF EXISTS `jelentkezesek`;
CREATE TABLE `jelentkezesek` (
  `id` int(11) NOT NULL,
  `user_id` int(11) NOT NULL,
  `szakkor_id` int(11) NOT NULL,
  `created_at` datetime NOT NULL,
  `statusz` varchar(20) NOT NULL DEFAULT 'FUGGOBEN'
) ENGINE=InnoDB DEFAULT CHARSET=utf8;

--
-- A tábla adatainak kiíratása `jelentkezesek`
--

INSERT INTO `jelentkezesek` (`id`, `user_id`, `szakkor_id`, `created_at`, `statusz`) VALUES
(1, 1, 2, '2026-09-15 16:16:51', 'JOVAHAGYVA'),
(2, 2, 4, '2026-09-29 11:05:32', 'JOVAHAGYVA'),
(3, 3, 4, '2026-09-30 09:54:39', 'JOVAHAGYVA'),
(4, 6, 4, '2026-10-02 11:04:17', 'JOVAHAGYVA'),
(5, 6, 5, '2026-10-02 11:09:07', 'JOVAHAGYVA'),
(6, 7, 4, '2026-10-02 11:28:07', 'FUGGOBEN'),
(7, 6, 6, '2026-10-02 13:00:25', 'JOVAHAGYVA'),
(8, 8, 7, '2026-10-02 19:48:46', 'JOVAHAGYVA'),
(9, 9, 8, '2026-10-02 19:58:34', 'JOVAHAGYVA'),
(10, 10, 9, '2026-10-02 20:20:14', 'JOVAHAGYVA'),
(11, 11, 9, '2026-10-03 09:44:13', 'JOVAHAGYVA'),
(12, 12, 7, '2026-10-04 10:02:29', 'JOVAHAGYVA'),
(13, 12, 9, '2026-10-04 10:02:51', 'JOVAHAGYVA'),
(14, 12, 10, '2026-10-04 10:06:17', 'ELUTASITVA'),
(15, 13, 11, '2026-10-05 18:55:28', 'JOVAHAGYVA'),
(16, 13, 12, '2026-10-06 09:29:32', 'FUGGOBEN'),
(17, 14, 10, '2026-10-06 11:33:19', 'JOVAHAGYVA');

-- --------------------------------------------------------

--
-- Tábla szerkezet ehhez a táblához `ratings`
--

DROP TABLE IF EXISTS `ratings`;
CREATE TABLE `ratings` (
  `id` int(11) NOT NULL,
  `user_id` int(11) NOT NULL,
  `szakkor_id` int(11) NOT NULL,
  `star` int(11) NOT NULL,
  `opinion` varchar(255) NOT NULL,
  `created_at` datetime NOT NULL DEFAULT CURRENT_TIMESTAMP,
  `updated_at` datetime DEFAULT NULL,
  `deleted_at` datetime DEFAULT NULL,
  `is_deleted` tinyint(1) NOT NULL DEFAULT '0'
) ENGINE=InnoDB DEFAULT CHARSET=utf8;

--
-- A tábla adatainak kiíratása `ratings`
--

INSERT INTO `ratings` (`id`, `user_id`, `szakkor_id`, `star`, `opinion`, `created_at`, `updated_at`, `deleted_at`, `is_deleted`) VALUES
(1, 3, 4, 5, '', '2026-10-01 09:56:59', '2026-10-01 09:56:59', NULL, 0),
(2, 2, 4, 5, 'Szuper élmény volt', '2026-10-01 10:00:22', '2026-10-01 10:00:22', NULL, 0),
(3, 1, 4, 1, 'Szuper élmény volt', '2026-10-01 10:14:18', '2026-10-01 10:14:18', NULL, 0),
(4, 7, 4, 5, 'Geciszar', '2026-10-02 11:28:20', '2026-10-02 11:28:20', NULL, 0),
(5, 6, 6, 1, 'Szar', '2026-10-02 13:01:18', '2026-10-02 13:01:18', NULL, 0),
(6, 8, 7, 3, 'Szar volt', '2026-10-02 19:50:38', '2026-10-02 19:50:38', NULL, 0),
(7, 9, 8, 1, 'szar', '2026-10-02 19:59:44', '2026-10-02 19:59:44', NULL, 0),
(8, 10, 9, 5, 'Jóvolt', '2026-10-02 20:21:09', '2026-10-02 20:21:09', NULL, 0),
(9, 11, 9, 1, 'szar', '2026-10-03 09:48:23', '2026-10-03 09:48:23', NULL, 0),
(10, 12, 7, 5, 'jo', '2026-10-04 10:04:39', '2026-10-04 10:04:39', NULL, 0),
(11, 12, 9, 5, 'jo', '2026-10-04 10:04:48', '2026-10-04 10:04:48', NULL, 0),
(12, 13, 11, 5, 'jo volt', '2026-10-05 18:56:12', '2026-10-05 18:56:12', NULL, 0),
(13, 14, 10, 5, 'jo volt', '2026-10-06 11:34:14', '2026-10-06 11:34:14', NULL, 0);

-- --------------------------------------------------------

--
-- Tábla szerkezet ehhez a táblához `szakkorok`
--

DROP TABLE IF EXISTS `szakkorok`;
CREATE TABLE `szakkorok` (
  `id` int(11) NOT NULL,
  `name` varchar(100) NOT NULL,
  `description` text NOT NULL,
  `idopont` varchar(50) NOT NULL,
  `helyszin` varchar(255) NOT NULL,
  `max_letszam` int(11) NOT NULL,
  `created_at` datetime NOT NULL DEFAULT CURRENT_TIMESTAMP,
  `updated_at` datetime NOT NULL DEFAULT CURRENT_TIMESTAMP,
  `deleted_at` datetime DEFAULT NULL,
  `is_deleted` tinyint(1) NOT NULL DEFAULT '0',
  `school_id` int(11) NOT NULL,
  `teacher_id` int(11) NOT NULL,
  `kategoria` varchar(20) NOT NULL DEFAULT 'SZAKKOR'
) ENGINE=InnoDB DEFAULT CHARSET=utf8;

--
-- A tábla adatainak kiíratása `szakkorok`
--

INSERT INTO `szakkorok` (`id`, `name`, `description`, `idopont`, `helyszin`, `max_letszam`, `created_at`, `updated_at`, `deleted_at`, `is_deleted`, `school_id`, `teacher_id`, `kategoria`) VALUES
(3, 'Foci', 'labdarugas', 'Hétfő 15:00', '101-es terem', 20, '2026-09-29 09:54:46', '2026-09-29 09:54:46', '2026-09-29 10:04:19', 1, 1, 1, 'SPORT'),
(4, 'Kosárlabda Haladó', 'Haladó kosárlabda edzések', 'Kedd 16:00', 'Sportcsarnok', 15, '2026-09-29 10:10:50', '2026-09-30 11:23:47', NULL, 0, 1, 1, 'SPORT'),
(5, 'Kosárlabda', 'Sport', 'Hétfő 15:00', '101', 10, '2026-09-30 10:02:16', '2026-09-30 10:02:16', NULL, 0, 1, 3, 'SPORT'),
(6, 'Túra', 'Gergővel', 'Csütörtök 10:13–17:59', '204', 10, '2026-10-02 12:59:59', '2026-10-02 12:59:59', NULL, 0, 1, 7, 'SZAKKOR'),
(7, 'EÜ', 'Gergovel', 'Hétfő 19:47–21:47', '54', 5, '2026-10-02 19:47:49', '2026-10-06 11:38:34', NULL, 0, 1, 7, 'SZAKKOR'),
(8, 'info', 'tomival', 'Hétfő 19:57–20:57', '75', 10, '2026-10-02 19:57:38', '2026-10-02 19:57:38', NULL, 0, 1, 7, 'SZAKKOR'),
(9, 'Sütés', 'Edittel', 'Péntek 20:18–23:18', '105', 6, '2026-10-02 20:19:03', '2026-10-02 20:19:03', NULL, 0, 1, 7, 'SZAKKOR'),
(10, 'Távolba nézés', 'viktorral', 'Szerda 09:45–15:45', '102', 1, '2026-10-03 09:46:06', '2026-10-03 09:46:06', NULL, 0, 1, 7, 'SPORT'),
(11, 'Kamionozás', 'zolival', 'Kedd 18:54–20:54', '100', 10, '2026-10-05 18:54:43', '2026-10-05 18:54:43', NULL, 0, 1, 7, 'SZAKKOR'),
(12, 'proba', 'popop', 'Vasárnap 09:35–14:35', '1000', 1, '2026-10-06 09:29:22', '2026-10-06 09:29:22', NULL, 0, 1, 7, 'SZAKKOR');

-- --------------------------------------------------------

--
-- Tábla szerkezet ehhez a táblához `user`
--

DROP TABLE IF EXISTS `user`;
CREATE TABLE `user` (
  `id` int(11) NOT NULL,
  `name` varchar(50) NOT NULL,
  `email` varchar(255) NOT NULL,
  `password` varchar(255) NOT NULL,
  `role` enum('DIAK','TANAR','SUPERADMIN') NOT NULL,
  `created_at` datetime NOT NULL DEFAULT CURRENT_TIMESTAMP,
  `updated_at` datetime DEFAULT NULL,
  `deleted_at` datetime DEFAULT NULL,
  `is_deleted` tinyint(1) NOT NULL DEFAULT '0',
  `is_banned` tinyint(1) NOT NULL DEFAULT '0',
  `bio` varchar(200) DEFAULT NULL,
  `avatar` varchar(20) DEFAULT NULL,
  `avatar_color` varchar(20) DEFAULT NULL,
  `school_id` int(11) DEFAULT NULL,
  `class_name` varchar(10) DEFAULT NULL,
  `totp_secret` varchar(64) DEFAULT NULL,
  `totp_enabled` tinyint(1) NOT NULL DEFAULT '0',
  `totp_last_step` bigint(20) DEFAULT NULL
) ENGINE=InnoDB DEFAULT CHARSET=utf8;

--
-- A tábla adatainak kiíratása `user`
--

INSERT INTO `user` (`id`, `name`, `email`, `password`, `role`, `created_at`, `updated_at`, `deleted_at`, `is_deleted`, `is_banned`, `bio`, `avatar`, `avatar_color`, `school_id`, `class_name`) VALUES
(1, 'tamas', 'tamas@test.hu', '$2a$10$fk49XvohFCZyIVCBgy68Su9sDqG00g5420EE2z/TiX5j7dKgVQLGu', 'DIAK', '2026-09-15 16:03:02', NULL, '2026-09-29 10:16:33', 1, 0, NULL, NULL, NULL, NULL, NULL),
(2, 'Csongor', 'csongor@test.hu', '$2a$10$WC5O3bMKDVYnHsFIS1qBXOm6oZa3pefDnuyciDGDnoGcCm8AW1.DW', 'DIAK', '2026-09-29 11:04:44', NULL, NULL, 0, 0, NULL, NULL, NULL, NULL, NULL),
(3, 'balint', 'balint@test.hu', '$2a$10$YLSHobhvCMvLSl2OwT7KI.4W0rAzO0zmS1wRjyfr8FdbR2CiI.zfy', 'TANAR', '2026-09-29 13:04:03', '2026-09-29 13:04:03', NULL, 0, 0, NULL, NULL, NULL, NULL, NULL),
(4, 'Csongusz', 'gergo@gmail.com', '$2a$10$9zXZGSZAbZ9uqO/SRRyJDuunKqO.OXits6bXoKV0tJolT5Q.vMLD6', 'TANAR', '2026-10-01 18:15:16', '2026-10-02 13:02:23', NULL, 0, 0, NULL, NULL, NULL, NULL, NULL),
(5, 'szte', 'teszt@gmail.com', '$2a$10$BxfdwSy/iaAVEE/.Z5JREe0bgt4io1RrGzGZmpW8MpkiUYOKgXBxi', 'DIAK', '2026-10-01 18:16:20', '2026-10-01 18:16:20', NULL, 0, 0, NULL, NULL, NULL, NULL, NULL),
(6, 'Áron', 'teszt2@gmail.com', '$2a$10$yD5B74y8mS6o3cRAiikODuLCkM4ZUUXllkc3DxiPBs5BHkFnSMImu', 'DIAK', '2026-10-02 11:03:30', '2026-10-02 11:03:30', NULL, 0, 0, NULL, NULL, NULL, NULL, NULL),
(7, 'Csabi', 'csabi@gmail.com', '$2a$10$QleWuh5lEyaMJ8/Gm92nAuke2qr18Y7RzXiR3gwrMNhwN2H4aOzhe', 'TANAR', '2026-10-02 11:21:06', '2026-10-02 11:21:06', NULL, 0, 0, NULL, NULL, NULL, NULL, NULL),
(8, 'Anna', 'anna@gmail.com', '$2a$10$2pBpRe7JdUocZyJYVDRaZeFQsqgZ/IaUujxMuZtyMGJKVnqOF692e', 'DIAK', '2026-10-02 19:48:24', '2026-10-02 19:48:24', NULL, 0, 0, NULL, NULL, NULL, NULL, NULL),
(9, 'Tamás65', 'tamas@gmail.com', '$2a$10$rNU/11Mt2ul8OpNxEl9qdupaHbSFqzbsbLIxO6jqORNIsOeQhPh0q', 'TANAR', '2026-10-02 19:55:17', '2026-10-06 11:53:11', NULL, 0, 0, NULL, NULL, NULL, NULL, NULL),
(10, 'Edit', 'edit@gmail.com', '$2a$10$KqcweJEHI9Oi4yDEkTqJ7Oh2r6rlzWLIzjNwxZh2OrJwYJHtgHtBi', 'DIAK', '2026-10-02 20:19:51', '2026-10-02 20:19:51', NULL, 0, 0, NULL, NULL, NULL, NULL, NULL),
(11, 'Viktor', 'viktor@gmail.com', '$2a$10$Wwg3uZ/L5F32tpqPkCnfkeZkLh2loKiDeb0bKpF2xyr2mNWtTV.0G', 'DIAK', '2026-10-03 09:43:50', '2026-10-03 09:43:50', NULL, 0, 0, NULL, NULL, NULL, NULL, NULL),
(12, 'olika', 'olika@gmail.com', '$2a$10$LWuH9axvuqsWJ.MtzFTd.euOKeS93KuDfCeq56Mp1nS2nxHi2/NNu', 'DIAK', '2026-10-04 10:02:16', '2026-10-04 10:02:16', NULL, 0, 0, NULL, NULL, NULL, NULL, NULL),
(13, 'zoli', 'zoli@gmail.cpm', '$2a$10$nESn3ja6FOXpvGdSI8OSGumJNt2Z/.j/Hdpx./ZDmzP0F6f/Bb.IW', 'DIAK', '2026-10-05 18:50:58', '2026-10-05 18:50:58', NULL, 0, 0, NULL, NULL, NULL, NULL, NULL),
(14, 'Henrik', 'henrik@gmail.com', '$2a$10$KMkjqlnGofo.HTpriegZo.w3ZVV2LWxVhf0SsXU8jD1sNZyi1Jqrq', 'DIAK', '2026-10-06 11:33:09', '2026-10-06 11:33:09', NULL, 0, 0, NULL, NULL, NULL, NULL, NULL);

--
-- Indexek a kiírt táblákhoz
--

--
-- A tábla indexei `hirdetmenyek`
--
ALTER TABLE `hirdetmenyek`
  ADD PRIMARY KEY (`id`),
  ADD KEY `fk_teacherId` (`teacher_id`),
  ADD KEY `fk_schoolId` (`school_id`);

--
-- A tábla indexei `iskolak`
--
ALTER TABLE `iskolak`
  ADD PRIMARY KEY (`id`),
  ADD KEY `idx_iskola_status` (`status`),
  ADD KEY `idx_iskola_om` (`om_id`),
  ADD KEY `idx_iskola_founder` (`founder_id`);

--
-- A tábla indexei `iskola_tagsagok`
--
ALTER TABLE `iskola_tagsagok`
  ADD PRIMARY KEY (`id`),
  ADD UNIQUE KEY `uq_tagsag_iskola_user` (`school_id`,`user_id`),
  ADD KEY `idx_tagsag_user` (`user_id`),
  ADD KEY `idx_tagsag_meghivo` (`invite_id`);

--
-- A tábla indexei `naplo`
--
ALTER TABLE `naplo`
  ADD PRIMARY KEY (`id`),
  ADD KEY `idx_naplo_ido` (`created_at`);

--
-- A tábla indexei `iskola_meghivok`
--
ALTER TABLE `iskola_meghivok`
  ADD PRIMARY KEY (`id`),
  ADD UNIQUE KEY `uq_meghivo_kod` (`code`),
  ADD KEY `idx_meghivo_iskola` (`school_id`);

--
-- A tábla indexei `iskola_kerelmek`
--
ALTER TABLE `iskola_kerelmek`
  ADD PRIMARY KEY (`id`),
  ADD UNIQUE KEY `uq_kerelem_iskola` (`school_id`);

--
-- A tábla indexei `jelentkezesek`
--
ALTER TABLE `jelentkezesek`
  ADD PRIMARY KEY (`id`),
  ADD KEY `fk_jelentkezes_user` (`user_id`);

--
-- A tábla indexei `ratings`
--
ALTER TABLE `ratings`
  ADD PRIMARY KEY (`id`),
  ADD KEY `fk_user_id` (`user_id`),
  ADD KEY `fk_szakkor_id` (`szakkor_id`);

--
-- A tábla indexei `szakkorok`
--
ALTER TABLE `szakkorok`
  ADD PRIMARY KEY (`id`),
  ADD KEY `fk_szakkorok_iskolak` (`school_id`),
  ADD KEY `fk_szakkorok_user` (`teacher_id`);

--
-- A tábla indexei `user`
--
ALTER TABLE `user`
  ADD PRIMARY KEY (`id`),
  ADD UNIQUE KEY `email` (`email`),
  ADD UNIQUE KEY `uq_user_name` (`name`),
  ADD KEY `fk_user_school` (`school_id`);

--
-- A kiírt táblák AUTO_INCREMENT értéke
--

--
-- AUTO_INCREMENT a táblához `hirdetmenyek`
--
ALTER TABLE `hirdetmenyek`
  MODIFY `id` int(11) NOT NULL AUTO_INCREMENT, AUTO_INCREMENT=11;

--
-- AUTO_INCREMENT a táblához `iskolak`
--
ALTER TABLE `iskolak`
  MODIFY `id` int(11) NOT NULL AUTO_INCREMENT, AUTO_INCREMENT=3;

--
-- AUTO_INCREMENT a táblához `iskola_tagsagok`
--
ALTER TABLE `iskola_tagsagok`
  MODIFY `id` int(11) NOT NULL AUTO_INCREMENT;

--
-- AUTO_INCREMENT a táblához `naplo`
--
ALTER TABLE `naplo`
  MODIFY `id` int(11) NOT NULL AUTO_INCREMENT;

--
-- AUTO_INCREMENT a táblához `iskola_meghivok`
--
ALTER TABLE `iskola_meghivok`
  MODIFY `id` int(11) NOT NULL AUTO_INCREMENT;

--
-- AUTO_INCREMENT a táblához `iskola_kerelmek`
--
ALTER TABLE `iskola_kerelmek`
  MODIFY `id` int(11) NOT NULL AUTO_INCREMENT;

--
-- AUTO_INCREMENT a táblához `jelentkezesek`
--
ALTER TABLE `jelentkezesek`
  MODIFY `id` int(11) NOT NULL AUTO_INCREMENT, AUTO_INCREMENT=18;

--
-- AUTO_INCREMENT a táblához `ratings`
--
ALTER TABLE `ratings`
  MODIFY `id` int(11) NOT NULL AUTO_INCREMENT, AUTO_INCREMENT=14;

--
-- AUTO_INCREMENT a táblához `szakkorok`
--
ALTER TABLE `szakkorok`
  MODIFY `id` int(11) NOT NULL AUTO_INCREMENT, AUTO_INCREMENT=13;

--
-- AUTO_INCREMENT a táblához `user`
--
ALTER TABLE `user`
  MODIFY `id` int(11) NOT NULL AUTO_INCREMENT, AUTO_INCREMENT=15;

--
-- Megkötések a kiírt táblákhoz
--

--
-- Megkötések a táblához `hirdetmenyek`
--
ALTER TABLE `hirdetmenyek`
  ADD CONSTRAINT `fk_schoolId` FOREIGN KEY (`school_id`) REFERENCES `iskolak` (`id`),
  ADD CONSTRAINT `fk_teacherId` FOREIGN KEY (`teacher_id`) REFERENCES `user` (`id`);

--
-- Megkötések a táblához `iskolak` (a kérelmet benyújtó felhasználó)
--
ALTER TABLE `iskolak`
  ADD CONSTRAINT `fk_iskola_founder` FOREIGN KEY (`founder_id`) REFERENCES `user` (`id`) ON DELETE SET NULL;

--
-- Megkötések a táblához `iskola_meghivok`
--
ALTER TABLE `iskola_meghivok`
  ADD CONSTRAINT `fk_meghivo_iskola` FOREIGN KEY (`school_id`) REFERENCES `iskolak` (`id`),
  ADD CONSTRAINT `fk_meghivo_tanar` FOREIGN KEY (`created_by`) REFERENCES `user` (`id`);

--
-- Megkötések a táblához `iskola_tagsagok`
--
ALTER TABLE `iskola_tagsagok`
  ADD CONSTRAINT `fk_tagsag_meghivo` FOREIGN KEY (`invite_id`) REFERENCES `iskola_meghivok` (`id`) ON DELETE SET NULL,
  ADD CONSTRAINT `fk_tagsag_iskola` FOREIGN KEY (`school_id`) REFERENCES `iskolak` (`id`) ON DELETE CASCADE,
  ADD CONSTRAINT `fk_tagsag_user` FOREIGN KEY (`user_id`) REFERENCES `user` (`id`) ON DELETE CASCADE,
  ADD CONSTRAINT `fk_tagsag_decider` FOREIGN KEY (`decided_by`) REFERENCES `user` (`id`) ON DELETE SET NULL;

--
-- Megkötések a táblához `iskola_kerelmek`
--
ALTER TABLE `iskola_kerelmek`
  ADD CONSTRAINT `fk_kerelem_iskola` FOREIGN KEY (`school_id`) REFERENCES `iskolak` (`id`) ON DELETE CASCADE;

--
-- Megkötések a táblához `jelentkezesek`
--
ALTER TABLE `jelentkezesek`
  ADD CONSTRAINT `fk_jelentkezes_user` FOREIGN KEY (`user_id`) REFERENCES `user` (`id`);

--
-- Megkötések a táblához `ratings`
--
ALTER TABLE `ratings`
  ADD CONSTRAINT `fk_szakkor_id` FOREIGN KEY (`szakkor_id`) REFERENCES `szakkorok` (`id`),
  ADD CONSTRAINT `fk_user_id` FOREIGN KEY (`user_id`) REFERENCES `user` (`id`);

--
-- Megkötések a táblához `szakkorok`
--
ALTER TABLE `szakkorok`
  ADD CONSTRAINT `fk_szakkorok_iskolak` FOREIGN KEY (`school_id`) REFERENCES `iskolak` (`id`),
  ADD CONSTRAINT `fk_szakkorok_user` FOREIGN KEY (`teacher_id`) REFERENCES `user` (`id`);

--
-- Megkötések a táblához `user`
--
ALTER TABLE `user`
  ADD CONSTRAINT `fk_user_school` FOREIGN KEY (`school_id`) REFERENCES `iskolak` (`id`) ON DELETE SET NULL;
COMMIT;
SET FOREIGN_KEY_CHECKS = 1;

/*!40101 SET CHARACTER_SET_CLIENT=@OLD_CHARACTER_SET_CLIENT */;
/*!40101 SET CHARACTER_SET_RESULTS=@OLD_CHARACTER_SET_RESULTS */;
/*!40101 SET COLLATION_CONNECTION=@OLD_COLLATION_CONNECTION */;
