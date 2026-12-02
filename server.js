'use strict';
var express = require( 'express' );
var bodyParser = require( 'body-parser' );
var cors = require( 'cors' );
var db = require( './database/db' );
var appConfig = require( './config/appConfig' );
var logHandler = require( './middlewares/logHandler' );
var tokenHandler = require( './middlewares/tokenHandler' );
var queueManager = require( './helpers/queueManager' );

var app = express();

app.use( bodyParser.urlencoded( { extended: true } ) );
app.use( bodyParser.json( { limit: appConfig.bodyLimit } ) );
app.use( cors() );
app.use( logHandler );
app.use( tokenHandler );
db.connect( function ( err )
{
    if ( err )
    {
        console.log( '[server.start] unable to connect to PostgreSQL', err );
        process.exit( 1 );
    }
    else
    {
        var listener = app.listen( appConfig.portNo, function ()
        {
            console.log( 'Listening on port %d ..', listener.address().port );
            queueManager.start()
                .then( function ()
                {
                    console.log( '[server.start] queue started' );
                } )
                .catch( function ( error )
                {
                    console.error( '[server.start] queue start failed', error );
                } );
        } );
    }
} );

app.use( '/api/general', require( './routes/general/indexRouter' ) );
app.use( '/api/employee', require( './routes/employee/indexRouter' ) );
app.use( '/api/admin', require( './routes/admin/indexRouter' ) );
app.use( '/api/agent', require( './routes/agent/indexRouter' ) );

app.get( '/health', function ( req, res )
{
    res.status( 200 ).json( { result: 'Success', status: 200, message: 'Success' } );
} );

app.use( function ( err, req, res, next )
{
    res.status( err.status || 500 ).json( { result: 'Failure', status: err.status, message: err.message } );
} );

process.on( 'SIGTERM', function ()
{
    queueManager.stop()
        .then( function ()
        {
            db.get().end()
                .then( function ()
                {
                    process.exit( 0 );
                } )
                .catch( function ( error )
                {
                    console.error( '[server.SIGTERM] closing the DB pool failed', error );
                    process.exit( 0 );
                } );
        } )
        .catch( function ( error )
        {
            console.error( '[server.SIGTERM] stopping the queue failed', error );
            process.exit( 0 );
        } );
} );
