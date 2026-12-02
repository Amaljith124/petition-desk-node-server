'use strict';
var express = require( 'express' );
var router = express.Router();
var response = require( '../../helpers/responseManager' );
var sessionController = require( '../../controllers/session' );
var sessionLogController = require( '../../controllers/sessionLog' );
var appConfig = require( '../../config/appConfig' );
var toId = require( '../../utils/generalUtil' ).toId;

router.post( '/get-all', function ( req, res )
{
    var page = toId( req.body.page ) || 1;
    sessionController.getSessions( toId( req.body.officeId ), appConfig.pageSize, ( page - 1 ) * appConfig.pageSize )
        .then( function ( list )
        {
            response.ResponseForSuccessWithData( req, res, list );
        } )
        .catch( function ( error )
        {
            console.error( '[admin.sessionRouter./get-all] failed', error.message );
            response.ResponseForServerError( req, res, error );
        } );
} );

router.post( '/get-logs', function ( req, res )
{
    var sessionId = toId( req.body.sessionId );
    if ( !sessionId )
    {
        response.ResponseForFailure( req, res, 'Fields Missing' );
    }
    else
    {
        sessionLogController.getLogs( sessionId )
            .then( function ( logs )
            {
                response.ResponseForSuccessWithData( req, res, logs );
            } )
            .catch( function ( error )
            {
                console.error( '[admin.sessionRouter./get-logs] failed',
                {
                    sessionId: sessionId,
                    error: error.message
                } );
                response.ResponseForServerError( req, res, error );
            } );
    }
} );

module.exports = router;
