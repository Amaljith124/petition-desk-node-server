-- employeeCreation.sql: First GM login. Run after officeCreation.sql and roleCreation.sql. Replace REPLACE_HASH with a bcrypt hash before use.
-- Initial data for a first-time setup. Guarded with WHERE NOT EXISTS, so it is safe to re-run.

INSERT INTO core.employee ( name, email, password_hash, office_id, department_id, role_id )
SELECT
    'Office GM',
    'gm@example.com',
    'REPLACE_HASH',
    o.office_id,
    NULL,
    r.role_id
FROM core.office o,
     core.role r
WHERE o.code = 'DC01'
  AND r.name = 'GM'
  AND NOT EXISTS
  (
      SELECT 1
      FROM core.employee
      WHERE email = 'gm@example.com'
  );
