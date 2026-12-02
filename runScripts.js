'use strict';
// Runs every database/scripts/updateScripts/NNNN.sql above the highest recorded script number.
var fs = require( 'fs' );
var path = require( 'path' );
var pg = require( 'pg' );
var appConfig = require( './config/appConfig' );
var connection = require( './config/dbConfig' ).connection;

var client = new pg.Client(
{
    host: connection.host,
    port: connection.port,
    database: connection.database,
    user: connection.user,
    password: connection.password,
    ssl: appConfig.isProduction ?
    {
        rejectUnauthorized: false
    } : false
} );
var dir = path.join( __dirname, 'database', 'scripts', 'updateScripts' );

function numberOf( name )
{
    return parseInt( name.split( '.' )[ 0 ], 10 );
}

function runFiles( files, index )
{
    if ( index >= files.length )
    {
        client.end().then( function ()
            {
                console.log( '[runScripts] done' );
            } )
            .catch( function ( error )
            {
                console.error( '[runScripts] closing failed', error );
            } );
    }
    else
    {
        var sql = fs.readFileSync( path.join( dir, files[ index ] ), 'utf8' );
        client.query( sql )
            .then( function ()
            {
                console.log( '[runScripts] applied ' + files[ index ] );
                runFiles( files, index + 1 );
            } )
            .catch( function ( error )
            {
                console.error( '[runScripts] failed on ' + files[ index ], error.message );
                process.exit( 1 );
            } );
    }
}

client.connect()
    .then( function ()
    {
        client.query( 'SELECT MAX(script_number) AS max FROM core.scripts' )
            .then( function ( result )
            {
                runFromNumber( result.rows[ 0 ].max || 0 );
            } )
            .catch( function ()
            {
                // scripts table missing: a fresh database, start from 0
                runFromNumber( 0 );
            } );
    } )
    .catch( function ( error )
    {
        console.error( '[runScripts] connect failed', error.message );
        process.exit( 1 );
    } );

function runFromNumber( highest )
{
    var files = fs.readdirSync( dir ).filter( function ( f )
    {
        return /^\d{4}\.sql$/.test( f ) && numberOf( f ) > highest;
    } ).sort();
    runFiles( files, 0 );
}
