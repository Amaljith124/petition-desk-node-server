-- departmentCreation.sql: Departments of the first office. Run after officeCreation.sql.
-- Initial data for a first-time setup. Guarded with WHERE NOT EXISTS, so it is safe to re-run.

INSERT INTO core.department ( office_id, name, description )
SELECT
    o.office_id,
    v.n,
    v.d
FROM core.office o,
(
    VALUES
        ( 'Revenue',        'Land, certificates, taxes' ),
        ( 'Public Works',   'Roads, buildings, bridges' ),
        ( 'Health',         'Hospitals, sanitation, public health' ),
        ( 'Education',      'Schools and scholarships' ),
        ( 'Social Welfare', 'Pensions, welfare schemes' ),
        ( 'Water Supply',   'Drinking water and drainage' )
) AS v ( n, d )
WHERE o.code = 'DC01'
  AND NOT EXISTS
  (
      SELECT 1
      FROM core.department d
      WHERE d.office_id = o.office_id
        AND d.name = v.n
  );
