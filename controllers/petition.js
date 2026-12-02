'use strict';
var db = require( '../database/db' );

var selectSql = 'SELECT p.petition_id, p.office_id, p.cloud_key, p.content_type, p.email, p.status_id, p.created_date, p.updated_date, ' +
    's.code AS status_code, s.name AS status_name, s.is_processed, ' +
    'pd.petitioner_name, pd.petitioner_phone, pd.petitioner_address, pd.petition_date, pd.subject, pd.body_text, pd.language, ' +
    'pr.department_id, dep.name AS department_name, pr.category, pr.urgency, pr.summary, pr.confidence, pr.reasoning, pr.needs_manual_review, ' +
    'pa.employee_id AS assigned_employee_id, emp.name AS assigned_employee_name ' +
    'FROM bronze.petition p ' +
    'JOIN core.status s ON s.status_id = p.status_id ' +
    'LEFT JOIN silver.petition_data pd ON pd.petition_id = p.petition_id ' +
    'LEFT JOIN gold.petition_routing pr ON pr.petition_id = p.petition_id ' +
    'LEFT JOIN core.department dep ON dep.department_id = pr.department_id ' +
    'LEFT JOIN gold.petition_assignment pa ON pa.petition_id = p.petition_id ' +
    'LEFT JOIN core.employee emp ON emp.employee_id = pa.employee_id ';

function petitionRowToObject( row )
{
    return {
        petitionId: row.petition_id,
        officeId: row.office_id,
        cloudKey: row.cloud_key,
        contentType: row.content_type,
        email: row.email,
        statusId: row.status_id,
        statusCode: row.status_code,
        statusName: row.status_name,
        isProcessed: row.is_processed,
        petitionerName: row.petitioner_name,
        petitionerPhone: row.petitioner_phone,
        petitionerAddress: row.petitioner_address,
        petitionDate: row.petition_date,
        subject: row.subject,
        bodyText: row.body_text,
        language: row.language,
        departmentId: row.department_id,
        departmentName: row.department_name,
        category: row.category,
        urgency: row.urgency,
        summary: row.summary,
        confidence: row.confidence === null ? null : Number( row.confidence ),
        reasoning: row.reasoning,
        needsManualReview: row.needs_manual_review,
        assignedEmployeeId: row.assigned_employee_id,
        assignedEmployeeName: row.assigned_employee_name,
        createdDate: row.created_date,
        updatedDate: row.updated_date
    };
}

module.exports.createPetition = function ( officeId, cloudKey, contentType, email, statusId )
{
    return new Promise( function ( resolve, reject )
    {
        var sql = 'INSERT INTO bronze.petition ( office_id, cloud_key, content_type, email, status_id ) VALUES ( $1, $2, $3, $4, $5 ) RETURNING petition_id';
        db.get().query( sql, [ officeId, cloudKey, contentType, email, statusId ], function ( err, result )
        {
            if ( err )
            {
                reject( err );
            }
            else
            {
                resolve( result.rows[ 0 ].petition_id );
            }
        } );
    } );
};

module.exports.updateStatus = function ( petitionId, statusId )
{
    return new Promise( function ( resolve, reject )
    {
        db.get().query( 'UPDATE bronze.petition SET status_id = $2, updated_date = now() WHERE petition_id = $1', [ petitionId, statusId ], function ( err )
        {
            if ( err )
            {
                reject( err );
            }
            else
            {
                resolve();
            }
        } );
    } );
};

module.exports.getPetitionById = function ( petitionId )
{
    return new Promise( function ( resolve, reject )
    {
        db.get().query( selectSql + 'WHERE p.petition_id = $1', [ petitionId ], function ( err, result )
        {
            if ( err )
            {
                reject( err );
            }
            else
            {
                resolve( result.rows.length ? petitionRowToObject( result.rows[ 0 ] ) : null );
            }
        } );
    } );
};

// Any filter that is null is ignored. Newest first; urgent and unassigned float up for the dashboard.
module.exports.getPetitions = function ( officeId, departmentId, assignedEmployeeId, statusId, limit, offset )
{
    return new Promise( function ( resolve, reject )
    {
        var sql = selectSql +
            'WHERE ( $1::integer IS NULL OR p.office_id = $1 ) AND ( $2::integer IS NULL OR pr.department_id = $2 ) ' +
            'AND ( $3::integer IS NULL OR pa.employee_id = $3 ) AND ( $4::integer IS NULL OR p.status_id = $4 ) ' +
            'ORDER BY ( s.is_processed AND p.status_id IN ( 4, 5, 6, 7 ) ) DESC, ' +
            "CASE pr.urgency WHEN 'URGENT' THEN 0 WHEN 'HIGH' THEN 1 WHEN 'NORMAL' THEN 2 ELSE 3 END, p.created_date DESC " +
            'LIMIT $5 OFFSET $6';
        db.get().query( sql, [ officeId, departmentId, assignedEmployeeId, statusId, limit, offset ], function ( err, result )
        {
            if ( err )
            {
                reject( err );
            }
            else
            {
                resolve( result.rows.map( petitionRowToObject ) );
            }
        } );
    } );
};

// Count per status for the dashboard cards, same scope filters as getPetitions.
module.exports.getStatusCounts = function ( officeId, departmentId, assignedEmployeeId )
{
    return new Promise( function ( resolve, reject )
    {
        var sql = 'SELECT p.status_id, COUNT(*)::integer AS total FROM bronze.petition p ' +
            'LEFT JOIN gold.petition_routing pr ON pr.petition_id = p.petition_id ' +
            'LEFT JOIN gold.petition_assignment pa ON pa.petition_id = p.petition_id ' +
            'WHERE ( $1::integer IS NULL OR p.office_id = $1 ) AND ( $2::integer IS NULL OR pr.department_id = $2 ) ' +
            'AND ( $3::integer IS NULL OR pa.employee_id = $3 ) GROUP BY p.status_id';
        db.get().query( sql, [ officeId, departmentId, assignedEmployeeId ], function ( err, result )
        {
            if ( err )
            {
                reject( err );
            }
            else
            {
                resolve( result.rows.map( function ( r )
                {
                    return {
                        statusId: r.status_id,
                        total: r.total
                    };
                } ) );
            }
        } );
    } );
};

module.exports.getPetitionsByEmail = function ( email )
{
    return new Promise( function ( resolve, reject )
    {
        db.get().query( selectSql + 'WHERE lower(p.email) = lower($1) ORDER BY p.created_date DESC', [ email ], function ( err, result )
        {
            if ( err )
            {
                reject( err );
            }
            else
            {
                resolve( result.rows.map( petitionRowToObject ) );
            }
        } );
    } );
};
