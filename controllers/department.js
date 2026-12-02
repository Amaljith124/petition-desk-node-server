'use strict';
var db = require( '../database/db' );

function departmentRowToObject( row )
{
    return {
        departmentId: row.department_id,
        officeId: row.office_id,
        name: row.name,
        description: row.description,
        createdDate: row.created_date,
        updatedDate: row.updated_date
    };
}

// officeId null = every office (admin).
module.exports.getAllDepartments = function ( officeId )
{
    return new Promise( function ( resolve, reject )
    {
        db.get().query( 'SELECT * FROM core.department WHERE ( $1::integer IS NULL OR office_id = $1 ) ORDER BY office_id, name', [ officeId ], function ( err, result )
        {
            if ( err )
            {
                reject( err );
            }
            else
            {
                resolve( result.rows.map( departmentRowToObject ) );
            }
        } );
    } );
};

module.exports.getDepartmentById = function ( departmentId )
{
    return new Promise( function ( resolve, reject )
    {
        db.get().query( 'SELECT * FROM core.department WHERE department_id = $1', [ departmentId ], function ( err, result )
        {
            if ( err )
            {
                reject( err );
            }
            else
            {
                resolve( result.rows.length ? departmentRowToObject( result.rows[ 0 ] ) : null );
            }
        } );
    } );
};

module.exports.createDepartment = function ( officeId, name, description )
{
    return new Promise( function ( resolve, reject )
    {
        db.get().query( 'INSERT INTO core.department ( office_id, name, description ) VALUES ( $1, $2, $3 ) RETURNING *', [ officeId, name, description ], function ( err, result )
        {
            if ( err )
            {
                reject( err );
            }
            else
            {
                resolve( departmentRowToObject( result.rows[ 0 ] ) );
            }
        } );
    } );
};

module.exports.updateDepartment = function ( departmentId, name, description )
{
    return new Promise( function ( resolve, reject )
    {
        db.get().query( 'UPDATE core.department SET name = $2, description = $3, updated_date = now() WHERE department_id = $1 RETURNING *', [ departmentId, name, description ], function ( err, result )
        {
            if ( err )
            {
                reject( err );
            }
            else
            {
                resolve( result.rows.length ? departmentRowToObject( result.rows[ 0 ] ) : null );
            }
        } );
    } );
};
