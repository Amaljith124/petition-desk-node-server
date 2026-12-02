'use strict';
var express = require( 'express' );
var router = express.Router();
var response = require( '../../helpers/responseManager' );
var tokenManager = require( '../../helpers/tokenManager' );
var employeeController = require( '../../controllers/employee' );
var roleController = require( '../../controllers/role' );
var sessionController = require( '../../controllers/session' );
var sessionLogController = require( '../../controllers/sessionLog' );
var officeController = require( '../../controllers/office' );
var employeeManager = require( '../../helpers/employeeManager' );
var officeManager = require( '../../helpers/officeManager' );
var appConfig = require( '../../config/appConfig' );
var toId = require( '../../utils/generalUtil' ).toId;

router.post( '/employee/get-all', function ( req, res )
{
    var user = tokenManager.getUserInfo( req );
    Promise.all( [ employeeController.getEmployees( user.officeId, null ), roleController.getAllRoles() ] )
        .then( function ( r )
        {
            response.ResponseForSuccessWithData( req, res, { employees: r[ 0 ], roles: r[ 1 ] } );
        } )
        .catch( function ( error )
        {
            console.error( '[gmRouter./employee/get-all] failed', { userId: user.id, error: error.message } );
            response.ResponseForServerError( req, res, error );
        } );
} );

// body: { name, email, password, phone?, departmentId?, roleId }
router.post( '/employee/create', function ( req, res )
{
    var user = tokenManager.getUserInfo( req );
    employeeManager.createEmployee( req.body, user.officeId )
        .then( function ( employeeId )
        {
            response.ResponseForSuccessWithDataMessage( req, res, { employeeId: employeeId }, 'Employee created' );
        } )
        .catch( function ( error )
        {
            console.error( '[gmRouter./employee/create] failed', { userId: user.id, error: error.message } );
            response.ResponseForFailure( req, res, error.message );
        } );
} );

// body: { employeeId, name, phone?, departmentId?, roleId, isActive?, password? }
router.post( '/employee/update', function ( req, res )
{
    var user = tokenManager.getUserInfo( req );
    employeeManager.updateEmployee( req.body, user.officeId )
        .then( function ()
        {
            response.ResponseForSuccessWithMessage( req, res, 'Employee updated' );
        } )
        .catch( function ( error )
        {
            console.error( '[gmRouter./employee/update] failed', { userId: user.id, error: error.message } );
            response.ResponseForFailure( req, res, error.message );
        } );
} );

router.post( '/session/get-all', function ( req, res )
{
    var user = tokenManager.getUserInfo( req );
    var page = toId( req.body.page ) || 1;
    sessionController.getSessions( user.officeId, appConfig.pageSize, ( page - 1 ) * appConfig.pageSize )
        .then( function ( sessions )
        {
            response.ResponseForSuccessWithData( req, res, sessions );
        } )
        .catch( function ( error )
        {
            console.error( '[gmRouter./session/get-all] failed', { userId: user.id, error: error.message } );
            response.ResponseForServerError( req, res, error );
        } );
} );

// body: { sessionId } — only sessions of the GM's own office
router.post( '/session/get-logs', function ( req, res )
{
    var user = tokenManager.getUserInfo( req );
    var sessionId = toId( req.body.sessionId );
    if ( !sessionId )
    {
        response.ResponseForFailure( req, res, 'Fields Missing' );
    }
    else
    {
        sessionController.getSessionById( sessionId )
            .then( function ( session )
            {
                if ( !session || session.officeId !== user.officeId )
                {
                    response.ResponseForFailure( req, res, 'Session not found' );
                }
                else
                {
                    sessionLogController.getLogs( sessionId )
                        .then( function ( logs )
                        {
                            response.ResponseForSuccessWithData( req, res, { session: session, logs: logs } );
                        } )
                        .catch( function ( error )
                        {
                            console.error( '[gmRouter./session/get-logs] logs failed',
                            {
                                sessionId: sessionId,
                                error: error.message
                            } );
                            response.ResponseForServerError( req, res, error );
                        } );
                }
            } )
            .catch( function ( error )
            {
                console.error( '[gmRouter./session/get-logs] session failed',
                {
                    sessionId: sessionId,
                    error: error.message
                } );
                response.ResponseForServerError( req, res, error );
            } );
    }
} );

router.post( '/office/get', function ( req, res )
{
    var user = tokenManager.getUserInfo( req );
    Promise.all( [ officeController.getOfficeById( user.officeId ), officeController.getOfficeDocument( user.officeId ) ] )
        .then( function ( r )
        {
            response.ResponseForSuccessWithData( req, res,
            {
                office: r[ 0 ],
                documentText: r[ 1 ] ? r[ 1 ].documentText : ''
            } );
        } )
        .catch( function ( error )
        {
            console.error( '[gmRouter./office/get] failed', { userId: user.id, error: error.message } );
            response.ResponseForServerError( req, res, error );
        } );
} );

// body: { documentText } — sections separated by a line containing only ---. Saves and queues embedding generation.
router.post( '/office/upload-document', function ( req, res )
{
    var user = tokenManager.getUserInfo( req );
    var documentText = req.body.documentText;
    if ( !documentText )
    {
        response.ResponseForFailure( req, res, 'Fields Missing' );
    }
    else
    {
        officeManager.saveAndQueueDocument( user.officeId, documentText )
            .then( function ()
            {
                response.ResponseForSuccessWithMessage( req, res, 'Document saved, embeddings queued' );
            } )
            .catch( function ( error )
            {
                console.error( '[gmRouter./office/upload-document] failed',
                {
                    officeId: user.officeId,
                    error: error.message
                } );
                response.ResponseForFailure( req, res, error.message );
            } );
    }
} );

module.exports = router;
