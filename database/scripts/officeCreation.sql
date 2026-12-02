-- officeCreation.sql: First office.
-- Initial data for a first-time setup. Guarded with WHERE NOT EXISTS, so it is safe to re-run.

INSERT INTO core.office ( name, code, address )
SELECT
    'District Collectorate',
    'DC01',
    'Civil Station'
WHERE NOT EXISTS
(
    SELECT 1
    FROM core.office
    WHERE code = 'DC01'
);
