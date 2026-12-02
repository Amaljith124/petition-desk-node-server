// controllers/sessionLog.js
var db = require( '../database/db' );

module.exports.addLog = function ( sessionId, message, isSystem )
{
    return new Promise( function ( resolve, reject )
    {
        db.get().query( 'INSERT INTO chat.session_log ( session_id, message, is_system ) VALUES ( $1, $2, $3 ) RETURNING session_log_id', [ sessionId, message, isSystem ], function ( err, result )
        {
            if ( err )
            {
                reject( err );
            }
            else
            {
                resolve( result.rows[ 0 ].session_log_id );
            }
        } );
    } );
};

module.exports.getLogs = function ( sessionId )
{
    return new Promise( function ( resolve, reject )
    {
        db.get().query( 'SELECT * FROM chat.session_log WHERE session_id = $1 ORDER BY session_log_id', [ sessionId ], function ( err, result )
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
                        sessionLogId: r.session_log_id,
                        sessionId: r.session_id,
                        message: r.message,
                        isSystem: r.is_system,
                        createdDate: r.created_date
                    };
                } ) );
            }
        } );
    } );
};
