'use strict';
var db = require( '../database/db' );

module.exports.addHistory = function ( petitionId, employeeId, action, note )
{
    return new Promise( function ( resolve, reject )
    {
        db.get().query( 'INSERT INTO gold.petition_history ( petition_id, employee_id, action, note ) VALUES ( $1, $2, $3, $4 )', [ petitionId, employeeId, action, note ], function ( err )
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

module.exports.getHistory = function ( petitionId )
{
    return new Promise( function ( resolve, reject )
    {
        var sql = 'SELECT h.*, e.name AS employee_name FROM gold.petition_history h LEFT JOIN core.employee e ON e.employee_id = h.employee_id WHERE h.petition_id = $1 ORDER BY h.created_date, h.petition_history_id';
        db.get().query( sql, [ petitionId ], function ( err, result )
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
                        historyId: r.petition_history_id,
                        employeeId: r.employee_id,
                        employeeName: r.employee_name || 'System',
                        action: r.action,
                        note: r.note,
                        createdDate: r.created_date
                    };
                } ) );
            }
        } );
    } );
};
