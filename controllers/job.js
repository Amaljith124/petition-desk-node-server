'use strict';
// controllers/job.js
// Read-only view of the pg-boss queue tables (live jobs in pgboss.job, finished ones in pgboss.archive).
var db = require( '../database/db' );

var JOB_COLUMNS = 'id, name, priority, data, state, retrylimit, retrycount, retrydelay, startafter, startedon, createdon, completedon, keepuntil, expirein, singletonkey, output';

// Every job, live and archived, as one set. runtime: running jobs count up to now, finished jobs use their own times.
// pg-boss's own housekeeping queues (names starting __pgboss__) are left out: they are noise here.
var ALL_JOBS_SQL = '( SELECT ' + JOB_COLUMNS + ', false AS archived FROM pgboss.job WHERE name NOT LIKE \'\\_\\_pgboss\\_\\_%\' ' +
    'UNION ALL SELECT ' + JOB_COLUMNS + ', true AS archived FROM pgboss.archive WHERE name NOT LIKE \'\\_\\_pgboss\\_\\_%\' )';

var RUNTIME_SQL = 'CASE WHEN j.startedon IS NULL THEN NULL ' +
    'WHEN j.state = \'active\' THEN EXTRACT( EPOCH FROM ( now() - j.startedon ) ) ' +
    'WHEN j.completedon IS NOT NULL THEN EXTRACT( EPOCH FROM ( j.completedon - j.startedon ) ) ELSE NULL END';
var WAIT_SQL = 'CASE WHEN j.startedon IS NOT NULL THEN EXTRACT( EPOCH FROM ( j.startedon - j.createdon ) ) ' +
    'WHEN j.state IN ( \'created\', \'retry\' ) THEN EXTRACT( EPOCH FROM ( now() - j.createdon ) ) ELSE NULL END';

function numberOrNull( value )
{
    return value === null || value === undefined ? null : Number( value );
}

function jobRowToObject( row )
{
    return {
        jobId: row.id,
        queueName: row.name,
        state: row.state,
        archived: row.archived,
        priority: row.priority,
        retryCount: row.retrycount,
        retryLimit: row.retrylimit,
        retryDelay: row.retrydelay,
        startAfter: row.startafter,
        startedOn: row.startedon,
        createdOn: row.createdon,
        completedOn: row.completedon,
        keepUntil: row.keepuntil,
        expireIn: row.expirein,
        singletonKey: row.singletonkey,
        runtimeSeconds: numberOrNull( row.runtime_seconds ),
        waitSeconds: numberOrNull( row.wait_seconds ),
        data: row.data,
        output: row.output,
        target: row.data && row.data.petitionId ? 'Petition #' + row.data.petitionId : ( row.data && row.data.officeId ? 'Office #' + row.data.officeId : null )
    };
}

// queueName / state may be null = no filter.
module.exports.getJobs = function ( queueName, state, limit, offset )
{
    return new Promise( function ( resolve, reject )
    {
        var sql = 'SELECT j.*, ' + RUNTIME_SQL + ' AS runtime_seconds, ' + WAIT_SQL + ' AS wait_seconds FROM ' + ALL_JOBS_SQL + ' j ' +
            'WHERE ( $1::text IS NULL OR j.name = $1 ) AND ( $2::text IS NULL OR j.state::text = $2 ) ' +
            'ORDER BY j.createdon DESC LIMIT $3 OFFSET $4';
        db.get().query( sql, [ queueName, state, limit, offset ], function ( err, result )
        {
            if ( err )
            {
                reject( err );
            }
            else
            {
                resolve( result.rows.map( jobRowToObject ) );
            }
        } );
    } );
};

module.exports.getSummary = function ()
{
    return new Promise( function ( resolve, reject )
    {
        var sql = 'SELECT j.name, j.state::text AS state, COUNT(*) AS total, ' +
            'AVG( EXTRACT( EPOCH FROM ( j.completedon - j.startedon ) ) ) FILTER ( WHERE j.state = \'completed\' ) AS avg_runtime ' +
            'FROM ' + ALL_JOBS_SQL + ' j GROUP BY j.name, j.state ORDER BY j.name, j.state';
        db.get().query( sql, [], function ( err, result )
        {
            if ( err )
            {
                reject( err );
            }
            else
            {
                resolve( result.rows.map( function ( row )
                {
                    return {
                        queueName: row.name,
                        state: row.state,
                        total: Number( row.total ),
                        avgRuntimeSeconds: numberOrNull( row.avg_runtime )
                    };
                } ) );
            }
        } );
    } );
};

module.exports.getJobById = function ( jobId )
{
    return new Promise( function ( resolve, reject )
    {
        var sql = 'SELECT j.*, ' + RUNTIME_SQL + ' AS runtime_seconds, ' + WAIT_SQL + ' AS wait_seconds FROM ' + ALL_JOBS_SQL + ' j WHERE j.id = $1::uuid';
        db.get().query( sql, [ jobId ], function ( err, result )
        {
            if ( err )
            {
                reject( err );
            }
            else
            {
                resolve( result.rows.length ? jobRowToObject( result.rows[ 0 ] ) : null );
            }
        } );
    } );
};
