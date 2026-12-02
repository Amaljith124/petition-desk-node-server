'use strict';
var express = require( 'express' );
var router = express.Router();
var response = require( '../../helpers/responseManager' );
var sessionController = require( '../../controllers/session' );
var sessionLogController = require( '../../controllers/sessionLog' );
var toId = require( '../../utils/generalUtil' ).toId;

// body: { sessionId } -> last messages so the agent keeps the conversation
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
                response.ResponseForSuccessWithData( req, res, logs.slice( -20 ) );
            } )
            .catch( function ( error )
            {
                console.error( '[agent.sessionRouter./get-logs] failed',
                {
                    sessionId: sessionId,
                    error: error.message
                } );
                response.ResponseForServerError( req, res, error );
            } );
    }
} );

// body: { sessionId, email?, name? } — the chatbot learned who it is talking to
router.post( '/fill-identity', function ( req, res )
{
    var sessionId = toId( req.body.sessionId );
    if ( !sessionId )
    {
        response.ResponseForFailure( req, res, 'Fields Missing' );
    }
    else
    {
        sessionController.fillSessionIdentity( sessionId, req.body.email || null, req.body.name || null )
            .then( function ()
            {
                response.ResponseForSuccessWithMessage( req, res, 'Saved' );
            } )
            .catch( function ( error )
            {
                console.error( '[agent.sessionRouter./fill-identity] failed',
                {
                    sessionId: sessionId,
                    error: error.message
                } );
                response.ResponseForServerError( req, res, error );
            } );
    }
} );

module.exports = router;
