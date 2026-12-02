-- statusCreation.sql: Petition statuses (status_id is fixed: the code refers to these ids).
-- Initial data for a first-time setup. Guarded with WHERE NOT EXISTS, so it is safe to re-run.

INSERT INTO core.status ( status_id, code, name, is_processed )
SELECT
    v.id,
    v.code,
    v.name,
    v.p
FROM
(
    VALUES
        ( 1, 'RECEIVED',          'Received',             false ),
        ( 2, 'EXTRACTING',        'Reading petition',     false ),
        ( 3, 'EXTRACTION_FAILED', 'Extraction failed',    false ),
        ( 4, 'ROUTED',            'Department matched',   true ),
        ( 5, 'ASSIGNED',          'Assigned',             true ),
        ( 6, 'IN_PROGRESS',       'In progress',          true ),
        ( 7, 'RETURNED',          'Returned for details', true ),
        ( 8, 'RESOLVED',          'Resolved',             true ),
        ( 9, 'REJECTED',          'Rejected',             true )
) AS v ( id, code, name, p )
WHERE NOT EXISTS
(
    SELECT 1
    FROM core.status s
    WHERE s.status_id = v.id
);
