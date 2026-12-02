'use strict';
// controllers/session.js
var db = require( '../database/db' );

function sessionRowToObject( row )
{
    return {
        sessionId: row.session_id,
        officeId: row.office_id,
        email: row.email,
        name: row.name,
        messageCount: row.message_count === undefined ? undefined : Number( row.message_count ),
        createdDate: row.created_date,
        updatedDate: row.updated_date
    };
}

module.exports.createSession = function ( officeId, email, name )
{
    return new Promise( function ( resolve, reject )
    {
        db.get().query( 'INSERT INTO chat.session ( office_id, email, name ) VALUES ( $1, $2, $3 ) RETURNING *', [ officeId, email, name ], function ( err, result )
        {
            if ( err )
            {
                reject( err );
            }
            else
            {
                resolve( sessionRowToObject( result.rows[ 0 ] ) );
            }
        } );
    } );
};

module.exports.getSessionById = function ( sessionId )
{
    return new Promise( function ( resolve, reject )
    {
        db.get().query( 'SELECT * FROM chat.session WHERE session_id = $1', [ sessionId ], function ( err, result )
        {
            if ( err )
            {
                reject( err );
            }
            else
            {
                resolve( result.rows.length ? sessionRowToObject( result.rows[ 0 ] ) : null );
            }
        } );
    } );
};

// The chatbot can learn the visitor's email / name mid-conversation; only fill what is still empty.
module.exports.fillSessionIdentity = function ( sessionId, email, name )
{
    return new Promise( function ( resolve, reject )
    {
        var sql = 'UPDATE chat.session SET email = COALESCE( email, $2 ), name = COALESCE( name, $3 ), updated_date = now() WHERE session_id = $1'
        db.get().query( sql, [ sessionId, email, name ], function ( err )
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

// officeId null = every office (admin).
module.exports.getSessions = function ( officeId, limit, offset )
{
    return new Promise( function ( resolve, reject )
    {
        var sql = 'SELECT s.*, ( SELECT COUNT(*) FROM chat.session_log l WHERE l.session_id = s.session_id ) AS message_count ' +
            'FROM chat.session s WHERE ( $1::integer IS NULL OR s.office_id = $1 ) ORDER BY s.updated_date DESC LIMIT $2 OFFSET $3';
        db.get().query( sql, [ officeId, limit, offset ], function ( err, result )
        {
            if ( err )
            {
                reject( err );
            }
            else
            {
                resolve( result.rows.map( sessionRowToObject ) );
            }
        } );
    } );
};
'use strict';
