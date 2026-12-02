'use strict';
var db = require( '../database/db' );

function roleRowToObject( row )
{
    return {
        roleId: row.role_id,
        name: row.name,
        level: row.level,
        needsDepartment: row.needs_department,
        createdDate: row.created_date,
        updatedDate: row.updated_date
    };
}

module.exports.getAllRoles = function ()
{
    return new Promise( function ( resolve, reject )
    {
        db.get().query( 'SELECT * FROM core.role ORDER BY level', [], function ( err, result )
        {
            if ( err )
            {
                reject( err );
            }
            else
            {
                resolve( result.rows.map( roleRowToObject ) );
            }
        } );
    } );
};
module.exports.getRoleById = function ( roleId )
{
    return new Promise( function ( resolve, reject )
    {
        db.get().query( 'SELECT * FROM core.role WHERE role_id = $1', [ roleId ], function ( err, result )
        {
            if ( err )
            {
                reject( err );
            }
            else
            {
                resolve( result.rows.length ? roleRowToObject( result.rows[ 0 ] ) : null );
            }
        } );
    } );
};

module.exports.createRole = function ( name, level, needsDepartment )
{
    return new Promise( function ( resolve, reject )
    {
        db.get().query( 'INSERT INTO core.role ( name, level, needs_department ) VALUES ( $1, $2, $3 ) RETURNING *', [ name, level, needsDepartment ], function ( err, result )
        {
            if ( err )
            {
                reject( err );
            }
            else
            {
                resolve( roleRowToObject( result.rows[ 0 ] ) );
            }
        } );
    } );
};

module.exports.updateRole = function ( roleId, name, level, needsDepartment )
{
    return new Promise( function ( resolve, reject )
    {
        db.get().query( 'UPDATE core.role SET name = $2, level = $3, needs_department = $4, updated_date = now() WHERE role_id = $1 RETURNING *', [ , roleId, name, level, needsDepartment ], function ( err, result )
        {
            if ( err )
            {
                reject( err );
            }
            else
            {
                resolve( result.rows.length ? roleRowToObject( result.rows[ 0 ] ) : null );
            }
        } );
    } );
};
