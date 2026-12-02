-- roleCreation.sql: Employee roles: GM, HEAD, DEPUTY, OFFICER.
-- Initial data for a first-time setup. Guarded with WHERE NOT EXISTS, so it is safe to re-run.

INSERT INTO core.role ( name, level, needs_department )
SELECT
    v.n,
    v.l,
    v.d
FROM
(
    VALUES
        ( 'GM',      1, false ),
        ( 'HEAD',    2, true ),
        ( 'DEPUTY',  3, true ),
        ( 'OFFICER', 4, true )
) AS v ( n, l, d )
WHERE NOT EXISTS
(
    SELECT 1
    FROM core.role r
    WHERE r.name = v.n
);
