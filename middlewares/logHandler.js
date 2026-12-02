'use strict';
var log4js = require( 'log4js' );
var appConfig = require( '../config/appConfig' );
var redact = require( '../utils/logRedaction' ).redact;

log4js.configure(
{
    appenders:
    {
        app:
        {
            type: 'file',
            filename: 'log/app.log',
            maxLogSize: appConfig.sizeOfLogFile,
            backups: appConfig.noOfBackUpFiles
        },
        errorFile:
        {
            type: 'file',
            filename: 'log/error.log',
            maxLogSize: appConfig.sizeOfLogFile,
            backups: appConfig.noOfBackUpFiles
        },
        errors: { type: 'logLevelFilter', appender: 'errorFile', level: 'error' },
        out: { type: 'stdout' }
    },
    categories:
    {
        default: { appenders: [ 'app', 'errors', 'out' ], level: 'info' }
    }
} );
var logger = log4js.getLogger();

module.exports = function ( req, res, next )
{
    var started = Date.now();
    var chunks = [];
    var oldWrite = res.write;
    var oldEnd = res.end;

    res.write = function ( chunk )
    {
        chunks.push( Buffer.from( chunk ) );
        return oldWrite.apply( res, arguments );
    };
    res.end = function ( chunk )
    {
        if ( chunk )
        {
            chunks.push( Buffer.from( chunk ) );
        }
        else
        {
            // no final chunk
        }
        var text = Buffer.concat( chunks ).toString( 'utf8' );
        var responseData = text;
        if ( text.length > 2000 )
        {
            responseData = text.slice( 0, 2000 ) + '...[truncated]';
        }
        else
        {
            // short enough to log whole
        }
        var entry = {
            time: new Date().toISOString(),
            fromIP: req.ip,
            method: req.method,
            uri: req.originalUrl,
            requestData: redact( req.body ),
            statusCode: res.statusCode,
            ms: Date.now() - started,
            responseData: responseData,
            ua: req.headers[ 'user-agent' ]
        };
        if ( res.statusCode >= 400 )
        {
            logger.error( JSON.stringify( entry ) );
        }
        else
        {
            logger.info( JSON.stringify( entry ) );
        }
        return oldEnd.apply( res, arguments );
    };
    next();
};
