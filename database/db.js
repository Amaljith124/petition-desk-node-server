'use strict';
var pg = require( 'pg' );
var appConfig = require( '../config/appConfig' );
var connection = require( '../config/dbConfig' ).connection;
var pool = null;

module.exports.connect = function ( done )
{
    var config = {
        host: connection.host,
        port: connection.port,
        database: connection.database,
        user: connection.user,
        password: connection.password,
        max: appConfig.dbPoolMax,
        idleTimeoutMillis: 30000,
        connectionTimeoutMillis: 10000,
        keepAlive: true,
        keepAliveInitialDelayMillis: 10000
    };
    if ( appConfig.isProduction )
    {
        config.ssl = {
            rejectUnauthorized: false
        };
    }
    else
    {
        // local database: no SSL
    }
    pool = new pg.Pool( config );
    pool.on( 'error', function ( err )
    {
        console.error( '[db] idle client error', err.message );
    } );
    done();
};

module.exports.get = function ()
{
    return pool;
};
