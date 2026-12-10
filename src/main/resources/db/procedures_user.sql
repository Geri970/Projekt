-- EduSphere – tárolt eljárások, felhasználó modul: regisztráció, belépés, fiók, 2FA, felhasználókezelés (MySQL 5.7)
-- Futtatás: phpMyAdmin > vizsgaremek adatbázis > SQL fül. Az újrafuttatás biztonságos (DROP ... IF EXISTS).
-- A tranzakciót a Spring kezeli, ezért az eljárásokban nincs START TRANSACTION / COMMIT.
-- Az idő (p_now) a szervertől jön, hogy a régi és az új sorok ugyanabban az időzónában legyenek.
-- A `user` tábla utf8 kódolású, ezért az ellene hasonlított szöveges paraméterek is utf8-ak (nincs kódolási ütközés).

USE `vizsgaremek`;

-- A teljes fiók az iskola nevével (belépés, fiók, 2FA). A jelszó-hash és a TOTP titok csak a szerveren belül használt.
DROP VIEW IF EXISTS `v_user_account`;
CREATE VIEW `v_user_account` AS
SELECT u.id, u.name, u.email, u.password, u.role, u.created_at, u.bio, u.avatar, u.avatar_color,
       u.school_id, u.class_name, u.is_banned, u.is_deleted,
       u.totp_secret, u.totp_enabled, u.totp_last_step,
       s.name AS school_name
FROM `user` u
LEFT JOIN iskolak s ON s.id = u.school_id;

-- A felhasználólista sora: az alapító jelölés az iskola aktív tagságából jön
DROP VIEW IF EXISTS `v_user_list`;
CREATE VIEW `v_user_list` AS
SELECT u.id, u.name, u.email, u.role, u.is_banned,
       EXISTS(SELECT 1 FROM iskola_tagsagok m
              WHERE m.school_id = u.school_id AND m.user_id = u.id
                AND m.is_founder = 1 AND m.status = 'ACTIVE') AS is_founder,
       s.name AS school_name, u.created_at, u.school_id, u.is_deleted
FROM `user` u
LEFT JOIN iskolak s ON s.id = u.school_id;

DELIMITER $$

-- --- Fiók (AuthService, AccountService, TwoFactorService) ---

-- Egy fiók azonosító szerint (törölt is), vagy üres eredmény
DROP PROCEDURE IF EXISTS sp_user_get$$
CREATE PROCEDURE sp_user_get(IN p_id INT)
BEGIN
    SELECT * FROM v_user_account WHERE id = p_id;
END$$

-- Egy fiók felhasználónév szerint (törölt is), vagy üres eredmény
DROP PROCEDURE IF EXISTS sp_user_get_by_name$$
CREATE PROCEDURE sp_user_get_by_name(IN p_name VARCHAR(50) CHARACTER SET utf8)
BEGIN
    SELECT * FROM v_user_account WHERE name = p_name LIMIT 1;
END$$

-- Foglalt-e a név vagy az e-mail (törölt fiók is foglal). p_except_id: a saját fiók, amit nem számolunk ütközésnek (0 = új fiók)
DROP PROCEDURE IF EXISTS sp_user_conflict$$
CREATE PROCEDURE sp_user_conflict(
    IN p_name VARCHAR(50) CHARACTER SET utf8, IN p_email VARCHAR(255) CHARACTER SET utf8, IN p_except_id INT)
BEGIN
    SELECT
        EXISTS(SELECT 1 FROM `user` WHERE name = p_name AND id <> p_except_id) AS name_taken,
        EXISTS(SELECT 1 FROM `user` WHERE email = p_email AND id <> p_except_id) AS email_taken;
END$$

-- Új fiók; az azonosítóját adja vissza
DROP PROCEDURE IF EXISTS sp_user_create$$
CREATE PROCEDURE sp_user_create(
    IN p_name VARCHAR(50), IN p_email VARCHAR(255), IN p_password VARCHAR(255), IN p_role VARCHAR(10), IN p_now DATETIME)
BEGIN
    INSERT INTO `user` (name, email, password, role, created_at, updated_at, is_deleted, is_banned, totp_enabled)
    VALUES (p_name, p_email, p_password, p_role, p_now, p_now, 0, 0, 0);

    SELECT LAST_INSERT_ID() AS id;
END$$

DROP PROCEDURE IF EXISTS sp_user_update_profile$$
CREATE PROCEDURE sp_user_update_profile(IN p_id INT, IN p_name VARCHAR(50), IN p_email VARCHAR(255), IN p_now DATETIME)
BEGIN
    UPDATE `user` SET name = p_name, email = p_email, updated_at = p_now WHERE id = p_id;
END$$

DROP PROCEDURE IF EXISTS sp_user_update_about$$
CREATE PROCEDURE sp_user_update_about(
    IN p_id INT, IN p_bio VARCHAR(200), IN p_avatar VARCHAR(20), IN p_avatar_color VARCHAR(20),
    IN p_class_name VARCHAR(10), IN p_now DATETIME)
BEGIN
    UPDATE `user`
    SET bio = p_bio, avatar = p_avatar, avatar_color = p_avatar_color, class_name = p_class_name, updated_at = p_now
    WHERE id = p_id;
END$$

DROP PROCEDURE IF EXISTS sp_user_set_password$$
CREATE PROCEDURE sp_user_set_password(IN p_id INT, IN p_password VARCHAR(255), IN p_now DATETIME)
BEGIN
    UPDATE `user` SET password = p_password, updated_at = p_now WHERE id = p_id;
END$$

-- --- Kétlépcsős bejelentkezés ---

-- A beállítás megkezdése: új titok, a bekapcsolás és az utolsó időszelet törlődik
DROP PROCEDURE IF EXISTS sp_user_totp_begin$$
CREATE PROCEDURE sp_user_totp_begin(IN p_id INT, IN p_secret VARCHAR(64))
BEGIN
    UPDATE `user` SET totp_secret = p_secret, totp_enabled = 0, totp_last_step = NULL WHERE id = p_id;
END$$

DROP PROCEDURE IF EXISTS sp_user_totp_enable$$
CREATE PROCEDURE sp_user_totp_enable(IN p_id INT, IN p_step BIGINT)
BEGIN
    UPDATE `user` SET totp_enabled = 1, totp_last_step = p_step WHERE id = p_id;
END$$

DROP PROCEDURE IF EXISTS sp_user_totp_disable$$
CREATE PROCEDURE sp_user_totp_disable(IN p_id INT)
BEGIN
    UPDATE `user` SET totp_secret = NULL, totp_enabled = 0, totp_last_step = NULL WHERE id = p_id;
END$$

-- Az utoljára elfogadott időszelet, hogy ugyanaz a kód ne használható kétszer
DROP PROCEDURE IF EXISTS sp_user_totp_set_step$$
CREATE PROCEDURE sp_user_totp_set_step(IN p_id INT, IN p_step BIGINT)
BEGIN
    UPDATE `user` SET totp_last_step = p_step WHERE id = p_id;
END$$

-- --- Felhasználókezelés (UserService) ---

-- Egy sor a felhasználólistából (törölt is), vagy üres eredmény
DROP PROCEDURE IF EXISTS sp_user_summary$$
CREATE PROCEDURE sp_user_summary(IN p_id INT)
BEGIN
    SELECT * FROM v_user_list WHERE id = p_id;
END$$

-- Minden nem törölt felhasználó (admin nézet)
DROP PROCEDURE IF EXISTS sp_user_list_all$$
CREATE PROCEDURE sp_user_list_all()
BEGIN
    SELECT * FROM v_user_list WHERE is_deleted = 0 ORDER BY id;
END$$

-- A nem törölt felhasználók egy iskolában (tanári nézet)
DROP PROCEDURE IF EXISTS sp_user_list_by_school$$
CREATE PROCEDURE sp_user_list_by_school(IN p_school_id INT)
BEGIN
    SELECT * FROM v_user_list WHERE is_deleted = 0 AND school_id = p_school_id ORDER BY id;
END$$

DROP PROCEDURE IF EXISTS sp_user_set_banned$$
CREATE PROCEDURE sp_user_set_banned(IN p_id INT, IN p_banned TINYINT, IN p_now DATETIME)
BEGIN
    UPDATE `user` SET is_banned = p_banned, updated_at = p_now WHERE id = p_id;
END$$

-- A szerepkör váltása: a user.role és az iskolai tagság szerepe együtt változik (a kettő egymás tükre)
DROP PROCEDURE IF EXISTS sp_user_set_role$$
CREATE PROCEDURE sp_user_set_role(IN p_id INT, IN p_role VARCHAR(10), IN p_now DATETIME)
BEGIN
    UPDATE `user` SET role = p_role, updated_at = p_now WHERE id = p_id;

    UPDATE iskola_tagsagok m
    JOIN `user` u ON u.id = m.user_id AND u.school_id = m.school_id
    SET m.role = p_role
    WHERE m.user_id = p_id;
END$$

-- Hány nem törölt szakköre van a tanárnak
DROP PROCEDURE IF EXISTS sp_user_count_clubs$$
CREATE PROCEDURE sp_user_count_clubs(IN p_teacher_id INT)
BEGIN
    SELECT COUNT(*) AS clubs FROM szakkorok WHERE teacher_id = p_teacher_id AND is_deleted = 0;
END$$

-- A fiók puha törlése, az iskolai tagságai megszűnnek
DROP PROCEDURE IF EXISTS sp_user_delete$$
CREATE PROCEDURE sp_user_delete(IN p_id INT, IN p_now DATETIME)
BEGIN
    UPDATE `user` SET is_deleted = 1, deleted_at = p_now WHERE id = p_id;
    DELETE FROM iskola_tagsagok WHERE user_id = p_id;
END$$

-- Számlálók a nem törölt fiókokról: összes, diák, tanár, tiltott
DROP PROCEDURE IF EXISTS sp_user_stats$$
CREATE PROCEDURE sp_user_stats()
BEGIN
    SELECT COUNT(*) AS total,
           COUNT(CASE WHEN role = 'DIAK' THEN 1 END) AS students,
           COUNT(CASE WHEN role = 'TANAR' THEN 1 END) AS teachers,
           COUNT(CASE WHEN is_banned = 1 THEN 1 END) AS banned
    FROM `user`
    WHERE is_deleted = 0;
END$$

DELIMITER ;
