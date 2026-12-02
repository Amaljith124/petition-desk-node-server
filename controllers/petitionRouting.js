'use strict';
var db = require( '../database/db' );

module.exports.saveRouting = function ( petitionId, r )
{
    return new Promise( function ( resolve, reject )
    {
        var sql = 'INSERT INTO gold.petition_routing ( petition_id, department_id, category, urgency, summary, confidence, reasoning, needs_manual_review ) ' +
            'VALUES ( $1, $2, $3, $4, $5, $6, $7, $8 ) ' +
            'ON CONFLICT ON CONSTRAINT unique_petition_routing_petition DO UPDATE SET ' +
            'department_id = EXCLUDED.department_id, category = EXCLUDED.category, urgency = EXCLUDED.urgency, summary = EXCLUDED.summary, ' +
            'confidence = EXCLUDED.confidence, reasoning = EXCLUDED.reasoning, needs_manual_review = EXCLUDED.needs_manual_review, updated_date = now()';
        db.get().query( sql, [ petitionId, r.departmentId, r.category, r.urgency, r.summary, r.confidence, r.reasoning, r.needsManualReview ], function ( err )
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

// A person overriding the AI: department changed, review flag cleared.
module.exports.overrideDepartment = function ( petitionId, departmentId )
{
    return new Promise( function ( resolve, reject )
    {
        var sql = 'UPDATE gold.petition_routing SET department_id = $2, needs_manual_review = false, updated_date = now() WHERE petition_id = $1';
        db.get().query( sql, [ petitionId, departmentId ], function ( err, result )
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
