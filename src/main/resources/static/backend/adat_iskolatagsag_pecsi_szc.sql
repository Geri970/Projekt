-- EduSphere – a már meglévő felhasználók besorolása a "Pécsi SZC" (iskolak.id = 1) iskolába
-- Egyszer futtatandó, a vizsgaremek_v22.sql (vagy a migrációk) UTÁN. Nem töröl semmit, többször futtatva sem duplikál.
-- Miért kell: a régi felhasználóknak nincs iskolája (user.school_id üres, iskola_tagsagok üres), ezért a profiljukon
--   "Még nem tartozol iskolához" látszik és a Csatlakozás oldalon kérelmet kellene küldeniük.
-- Törölt felhasználót (is_deleted = 1) nem érint; a SUPERADMIN nem iskolatag.

INSERT INTO `iskola_tagsagok` (`school_id`, `user_id`, `role`, `is_founder`, `status`, `requested_at`, `decided_at`, `decided_by`)
SELECT 1, u.`id`, IF(u.`role` = 'TANAR', 'TANAR', 'DIAK'), 0, 'ACTIVE', u.`created_at`, u.`created_at`, NULL
FROM `user` u
WHERE u.`is_deleted` = 0
  AND u.`role` IN ('DIAK', 'TANAR')
  AND NOT EXISTS (SELECT 1 FROM `iskola_tagsagok` t WHERE t.`school_id` = 1 AND t.`user_id` = u.`id`);

UPDATE `user`
SET `school_id` = 1
WHERE `is_deleted` = 0 AND `role` IN ('DIAK', 'TANAR') AND `school_id` IS NULL;
