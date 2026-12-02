'use strict';
var db = require( '../database/db' );

module.exports.assign = function ( petitionId, employeeId, assignedByEmployeeId )
{
    return new Promise( function ( resolve, reject )
    {
        var sql = 'INSERT INTO gold.petition_assignment ( petition_id, employee_id, assigned_by_employee_id ) VALUES ( $1, $2, $3 ) ' +
            'ON CONFLICT ON CONSTRAINT unique_petition_assignment_petition DO UPDATE SET ' +
            'employee_id = EXCLUDED.employee_id, assigned_by_employee_id = EXCLUDED.assigned_by_employee_id, updated_date = now()';
        db.get().query( sql, [ petitionId, employeeId, assignedByEmployeeId ], function ( err )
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

module.exports.getAssignedEmployeeId = function ( petitionId )
{
    return new Promise( function ( resolve, reject )
    {
        db.get().query( 'SELECT employee_id FROM gold.petition_assignment WHERE petition_id = $1', [ petitionId ], function ( err, result )
        {
            if ( err )
            {
                reject( err );
            }
            else
            {
                resolve( result.rows.length ? result.rows[ 0 ].employee_id : null );
            }
        } );
    } );
};
