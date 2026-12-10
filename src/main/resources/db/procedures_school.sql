-- EduSphere – tárolt eljárások, iskola modul (MySQL 5.7)
-- Futtatás: phpMyAdmin > vizsgaremek adatbázis > SQL fül. Az újrafuttatás biztonságos (DROP ... IF EXISTS).
-- A tranzakciót a Spring kezeli, ezért az eljárásokban nincs START TRANSACTION / COMMIT.
-- Az idő (p_now) a szervertől jön, hogy a régi és az új sorok ugyanabban az időzónában legyenek.

USE `vizsgaremek`;

DROP VIEW IF EXISTS `v_school_request`;
CREATE VIEW `v_school_request` AS
SELECT s.id AS school_id, s.status, s.name, s.om_id, s.institution_type, s.city, s.created_at,
       s.founder_id, s.is_deleted,
       r.maintainer, r.website, r.postal_code, r.street, r.office_phone, r.school_email,
       r.principal_name, r.deputy_name, r.principal_email,
       r.requester_name, r.requester_position, r.requester_phone, r.requester_email,
       r.document_name, r.document_size, r.rejection_reason, r.decided_at
FROM iskolak s
JOIN iskola_kerelmek r ON r.school_id = s.id;

DELIMITER $$

-- Egy iskola (törölt is), vagy üres eredmény
DROP PROCEDURE IF EXISTS sp_school_get$$
CREATE PROCEDURE sp_school_get(IN p_id INT)
BEGIN
    SELECT id, name, city, status, om_id, institution_type, founder_id, created_at, is_deleted
    FROM iskolak
    WHERE id = p_id;
END$$

-- A nem törölt iskolák a szakkörök, tanárok és diákok számával. p_status = NULL: minden állapot.
DROP PROCEDURE IF EXISTS sp_school_list$$
CREATE PROCEDURE sp_school_list(IN p_status VARCHAR(10))
BEGIN
    SELECT s.id, s.name, s.city, s.institution_type, s.om_id, s.status,
           (SELECT COUNT(*) FROM szakkorok c WHERE c.school_id = s.id AND c.is_deleted = 0) AS clubs,
           (SELECT COUNT(*) FROM iskola_tagsagok m WHERE m.school_id = s.id AND m.role = 'TANAR' AND m.status = 'ACTIVE') AS teachers,
           (SELECT COUNT(*) FROM iskola_tagsagok m WHERE m.school_id = s.id AND m.role = 'DIAK' AND m.status = 'ACTIVE') AS students
    FROM iskolak s
    WHERE s.is_deleted = 0
      AND (p_status IS NULL OR UPPER(s.status) = UPPER(p_status))
    ORDER BY s.id;
END$$

-- Foglalt-e a név vagy az OM azonosító a függő, elfogadott és felfüggesztett iskolák között
DROP PROCEDURE IF EXISTS sp_school_conflict$$
CREATE PROCEDURE sp_school_conflict(IN p_name VARCHAR(120), IN p_om VARCHAR(6))
BEGIN
    SELECT
        EXISTS(SELECT 1 FROM iskolak
               WHERE LOWER(name) = LOWER(p_name) AND is_deleted = 0
                 AND UPPER(status) IN ('PENDING', 'APPROVED', 'SUSPENDED')) AS name_taken,
        EXISTS(SELECT 1 FROM iskolak
               WHERE om_id = p_om AND is_deleted = 0
                 AND UPPER(status) IN ('PENDING', 'APPROVED', 'SUSPENDED')) AS om_taken;
END$$

-- Van-e az alapítónak még elbírálatlan kérelme
DROP PROCEDURE IF EXISTS sp_school_has_pending$$
CREATE PROCEDURE sp_school_has_pending(IN p_founder_id INT)
BEGIN
    SELECT EXISTS(SELECT 1 FROM iskolak
                  WHERE founder_id = p_founder_id AND is_deleted = 0 AND UPPER(status) = 'PENDING') AS has_pending;
END$$

-- Alapítási kérelem beadása: az iskola és a kérelem adatai együtt. Visszaadja az új iskola azonosítóját.
DROP PROCEDURE IF EXISTS sp_school_request_create$$
CREATE PROCEDURE sp_school_request_create(
    IN p_name VARCHAR(120), IN p_om VARCHAR(6), IN p_type VARCHAR(30), IN p_city VARCHAR(80), IN p_founder_id INT,
    IN p_maintainer VARCHAR(120), IN p_website VARCHAR(255), IN p_postal_code VARCHAR(4), IN p_street VARCHAR(120),
    IN p_office_phone VARCHAR(20), IN p_school_email VARCHAR(255),
    IN p_principal_name VARCHAR(100), IN p_deputy_name VARCHAR(100), IN p_principal_email VARCHAR(255),
    IN p_requester_name VARCHAR(100), IN p_requester_position VARCHAR(30), IN p_requester_phone VARCHAR(20), IN p_requester_email VARCHAR(255),
    IN p_document_file VARCHAR(100), IN p_document_name VARCHAR(100), IN p_document_size BIGINT,
    IN p_now DATETIME)
BEGIN
    DECLARE v_school_id INT;

    INSERT INTO iskolak (name, city, status, om_id, institution_type, founder_id, created_at, updated_at, is_deleted)
    VALUES (p_name, p_city, 'PENDING', p_om, p_type, p_founder_id, p_now, p_now, 0);
    SET v_school_id = LAST_INSERT_ID();

    INSERT INTO iskola_kerelmek (school_id, maintainer, website, postal_code, street, office_phone, school_email,
                                 principal_name, deputy_name, principal_email,
                                 requester_name, requester_position, requester_phone, requester_email,
                                 document_file, document_name, document_size, consent_at)
    VALUES (v_school_id, p_maintainer, p_website, p_postal_code, p_street, p_office_phone, p_school_email,
            p_principal_name, p_deputy_name, p_principal_email,
            p_requester_name, p_requester_position, p_requester_phone, p_requester_email,
            p_document_file, p_document_name, p_document_size, p_now);

    SELECT v_school_id AS school_id;
END$$

-- Az iskola állapotának módosítása (PENDING / APPROVED / REJECTED / SUSPENDED)
DROP PROCEDURE IF EXISTS sp_school_set_status$$
CREATE PROCEDURE sp_school_set_status(IN p_id INT, IN p_status VARCHAR(10), IN p_now DATETIME)
BEGIN
    UPDATE iskolak SET status = p_status, updated_at = p_now WHERE id = p_id;
END$$

-- Az iskola törlése (soft delete)
DROP PROCEDURE IF EXISTS sp_school_soft_delete$$
CREATE PROCEDURE sp_school_soft_delete(IN p_id INT, IN p_now DATETIME)
BEGIN
    UPDATE iskolak SET is_deleted = 1, deleted_at = p_now, updated_at = p_now WHERE id = p_id;
END$$

-- Az elbírálás ideje és (elutasításnál) az indok a kérelem sorában
DROP PROCEDURE IF EXISTS sp_school_request_mark_decided$$
CREATE PROCEDURE sp_school_request_mark_decided(IN p_school_id INT, IN p_decided_at DATETIME, IN p_reason VARCHAR(500))
BEGIN
    UPDATE iskola_kerelmek SET decided_at = p_decided_at, rejection_reason = p_reason WHERE school_id = p_school_id;
END$$

-- Az igazoló dokumentum fájlneve a lemezen és az eredeti neve
DROP PROCEDURE IF EXISTS sp_school_request_document$$
CREATE PROCEDURE sp_school_request_document(IN p_school_id INT)
BEGIN
    SELECT document_file, document_name FROM iskola_kerelmek WHERE school_id = p_school_id;
END$$

-- Egy kérelem a teljes adatokkal (a nem törölt iskoláké)
DROP PROCEDURE IF EXISTS sp_school_request_get$$
CREATE PROCEDURE sp_school_request_get(IN p_school_id INT)
BEGIN
    SELECT school_id, status, name, om_id, institution_type, city, created_at,
           maintainer, website, postal_code, street, office_phone, school_email,
           principal_name, deputy_name, principal_email,
           requester_name, requester_position, requester_phone, requester_email,
           document_name, document_size, rejection_reason, decided_at
    FROM v_school_request
    WHERE school_id = p_school_id AND is_deleted = 0;
END$$

-- Az összes kérelem (admin), a legújabb elöl
DROP PROCEDURE IF EXISTS sp_school_request_list$$
CREATE PROCEDURE sp_school_request_list()
BEGIN
    SELECT school_id, status, name, om_id, institution_type, city, created_at,
           maintainer, website, postal_code, street, office_phone, school_email,
           principal_name, deputy_name, principal_email,
           requester_name, requester_position, requester_phone, requester_email,
           document_name, document_size, rejection_reason, decided_at
    FROM v_school_request
    WHERE is_deleted = 0
    ORDER BY created_at DESC, school_id DESC;
END$$

-- Az alapító saját kérelmei, a legújabb elöl
DROP PROCEDURE IF EXISTS sp_school_request_list_by_founder$$
CREATE PROCEDURE sp_school_request_list_by_founder(IN p_founder_id INT)
BEGIN
    SELECT school_id, status, name, om_id, institution_type, city, created_at,
           maintainer, website, postal_code, street, office_phone, school_email,
           principal_name, deputy_name, principal_email,
           requester_name, requester_position, requester_phone, requester_email,
           document_name, document_size, rejection_reason, decided_at
    FROM v_school_request
    WHERE founder_id = p_founder_id AND is_deleted = 0
    ORDER BY created_at DESC, school_id DESC;
END$$

-- Jóváhagyáskor az alapító tanár lesz, és az iskola aktív tagja (alapítóként)
DROP PROCEDURE IF EXISTS sp_school_make_founder_teacher$$
CREATE PROCEDURE sp_school_make_founder_teacher(IN p_school_id INT, IN p_user_id INT, IN p_now DATETIME)
BEGIN
    UPDATE `user` SET role = 'TANAR', school_id = p_school_id, updated_at = p_now WHERE id = p_user_id;

    INSERT INTO iskola_tagsagok (school_id, user_id, role, is_founder, status, requested_at, decided_at)
    VALUES (p_school_id, p_user_id, 'TANAR', 1, 'ACTIVE', p_now, p_now)
    ON DUPLICATE KEY UPDATE role = 'TANAR', is_founder = 1, status = 'ACTIVE',
                            requested_at = p_now, decided_at = p_now;
END$$

DELIMITER ;
