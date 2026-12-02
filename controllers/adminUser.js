'use strict';
var db = require( '../database/db' );

function adminUserRowToObject( row )
{
    return {
        adminUserId: row.admin_user_id,
        name: row.name,
        email: row.email,
        isActive: row.is_active,
        createdDate: row.created_date,
        updatedDate: row.updated_date
    };
}

module.exports.getAdminAuthByEmail = function ( email )
{
    return new Promise( function ( resolve, reject )
    {
        db.get().query( 'SELECT * FROM core.admin_user WHERE lower(email) = lower($1)', [ email ], function ( err, result )
        {
            if ( err )
            {
                reject( err );
            }
            else
            {
                if ( result.rows.length )
                {
                    var admin = adminUserRowToObject( result.rows[ 0 ] );
                    admin.passwordHash = result.rows[ 0 ].password_hash;
                    resolve( admin );
                }
                else
                {
                    resolve( null );
                }
            }
        } );
    } );
};

module.exports.getAllAdminUsers = function ()
{
    return new Promise( function ( resolve, reject )
    {
        db.get().query( 'SELECT * FROM core.admin_user ORDER BY name', [], function ( err, result )
        {
            if ( err )
            {
                reject( err );
            }
            else
            {
                resolve( result.rows.map( adminUserRowToObject ) );
            }
        } );
    } );
};

module.exports.createAdminUser = function ( name, email, passwordHash )
{
    return new Promise( function ( resolve, reject )
    {
        db.get().query( 'INSERT INTO core.admin_user ( name, email, password_hash ) VALUES ( $1, $2, $3 ) RETURNING *', [ name, email, passwordHash ], function ( err, result )
        {
            if ( err )
            {
                reject( err );
            }
            else
            {
                resolve( adminUserRowToObject( result.rows[ 0 ] ) );
            }
        } );
    } );
};

module.exports.updateAdminUser = function ( adminUserId, name, isActive, passwordHash )
{
    return new Promise( function ( resolve, reject )
    {
        var sql = 'UPDATE core.admin_user SET name = $2, is_active = $3, password_hash = COALESCE( $4, password_hash ), updated_date = now() WHERE admin_user_id = $1';
        db.get().query( sql, [ adminUserId, name, isActive, passwordHash ], function ( err, result )
        {
            if ( err )
            {
                reject( err );
            }
            else
            {
                resolve( result.rowCount > 0 );
            }
        } );
    } );
};
