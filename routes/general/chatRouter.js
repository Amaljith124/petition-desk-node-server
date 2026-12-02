'use strict';
var express = require( 'express' );
var router = express.Router();
var response = require( '../../helpers/responseManager' );
var sessionController = require( '../../controllers/session' );
var sessionLogController = require( '../../controllers/sessionLog' );
var chatManager = require( '../../helpers/chatManager' );
var toId = require( '../../utils/generalUtil' ).toId;

// body: { officeId, email?, name? }  ->  session
router.post( '/start', function ( req, res )
{
    var officeId = toId( req.body.officeId );
    if ( !officeId )
    {
        response.ResponseForFailure( req, res, 'Fields Missing' );
    }
    else
    {
        sessionController.createSession( officeId, req.body.email || null, req.body.name || null )
            .then( function ( session )
            {
                var greeting = 'Hello! I can help you submit a petition, check its status, or answer questions about this office. How can I help?'
                sessionLogController.addLog( session.sessionId, greeting, true )
                    .then( function ()
                    {
                        response.ResponseForSuccessWithData( req, res, { session: session, greeting: greeting } );
                    } )
                    .catch( function ( error )
                    {
                        console.error( '[chatRouter./start] greeting log failed',
                        {
                            sessionId: session.sessionId,
                            error: error.message
                        } );
                        response.ResponseForServerError( req, res, error );
                    } );
            } )
            .catch( function ( error )
            {
                console.error( '[chatRouter./start] create session failed',
                {
                    officeId: officeId,
                    error: error.message
                } );
                response.ResponseForServerError( req, res, error );
            } );
    }
} );

// body: { sessionId, message, cloudKey? }  ->  { reply, petitionId? }
router.post( '/message', function ( req, res )
{
    var sessionId = toId( req.body.sessionId );
    var message = req.body.message;
    if ( !sessionId || !message || !message.trim() )
    {
        response.ResponseForFailure( req, res, 'Fields Missing' );
    }
    else
    {
        chatManager.sendMessage( sessionId, message.trim(), req.body.cloudKey )
            .then( function ( result )
            {
                response.ResponseForSuccessWithData( req, res, result );
            } )
            .catch( function ( error )
            {
                console.error( '[chatRouter./message] failed', { sessionId: sessionId, error: error.message } );
                response.ResponseForServerError( req, res, error );
            } );
    }
} );

module.exports = router;
