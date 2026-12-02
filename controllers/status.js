'use strict';
var db = require( '../database/db' );

function statusRowToObject( row )
{
    return {
        statusId: row.status_id,
        code: row.code,
        name: row.name,
        isProcessed: row.is_processed,
        createdDate: row.created_date,
        updatedDate: row.updated_date
    };
}

module.exports.getAllStatuses = function ()
{
    return new Promise( function ( resolve, reject )
    {
        db.get().query( 'SELECT * FROM core.status ORDER BY status_id', [], function ( err, result )
        {
            if ( err )
            {
                reject( err );
            }
            else
            {
                resolve( result.rows.map( statusRowToObject ) );
            }
        } );
    } );
};

// Status ids are fixed by constants/data.js, so admins may rename a status but not add or remove one.
module.exports.updateStatus = function ( statusId, name, isProcessed )
{
    return new Promise( function ( resolve, reject )
    {
        db.get().query( 'UPDATE core.status SET name = $2, is_processed = $3, updated_date = now() WHERE status_id = $1 RETURNING *', [ statusId, name, isProcessed ], function ( err, result )
        {
            if ( err )
            {
                reject( err );
            }
            else
            {
                resolve( result.rows.length ? statusRowToObject( result.rows[ 0 ] ) : null );
            }
        } );
    } );
};
