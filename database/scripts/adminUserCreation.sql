-- adminUserCreation.sql: First admin login. Password is stored only as a bcrypt hash (cost 10); change it after the first login.
-- Initial data for a first-time setup. Guarded with WHERE NOT EXISTS, so it is safe to re-run.

INSERT INTO core.admin_user ( name, email, password_hash )
SELECT
    'Super Admin',
    'admin@example.com',
    '$2b$10$pLx.HfhQmQmDwMDE8yy9Quk0GAutbzIgBJjXzT5BeWQbRW1SGyofe'
WHERE NOT EXISTS
(
    SELECT 1
    FROM core.admin_user
    WHERE email = 'admin@example.com'
);
