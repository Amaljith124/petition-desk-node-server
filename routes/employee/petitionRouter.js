'use strict';
var express = require( 'express' );
var router = express.Router();
var response = require( '../../helpers/responseManager' );
var tokenManager = require( '../../helpers/tokenManager' );
var petitionManager = require( '../../helpers/petitionManager' );
var petitionController = require( '../../controllers/petition' );
var petitionHistoryController = require( '../../controllers/petitionHistory' );
var storageManager = require( '../../helpers/storageManager' );
var appConfig = require( '../../config/appConfig' );
var toId = require( '../../utils/generalUtil' ).toId;

// body: { statusId?, page? }  ->  petitions inside the caller's scope (dashboard list)
router.post( '/get-all', function ( req, res )
{
    var user = tokenManager.getUserInfo( req );
    var scope = petitionManager.scopeFor( user );
    var page = toId( req.body.page ) || 1;
    var statusId = toId( req.body.statusId );
    petitionController.getPetitions( scope.officeId, scope.departmentId, scope.assignedEmployeeId, statusId, appConfig.pageSize, ( page - 1 ) * appConfig.pageSize )
        .then( function ( petitions )
        {
            response.ResponseForSuccessWithData( req, res, petitions );
        } )
        .catch( function ( error )
        {
            console.error( '[employee.petitionRouter./get-all] failed', { userId: user.id, error: error.message } );
            response.ResponseForServerError( req, res, error );
        } );
} );

// dashboard counts per status inside the caller's scope
router.post( '/get-counts', function ( req, res )
{
    var user = tokenManager.getUserInfo( req );
    var scope = petitionManager.scopeFor( user );
    petitionController.getStatusCounts( scope.officeId, scope.departmentId, scope.assignedEmployeeId )
        .then( function ( counts )
        {
            response.ResponseForSuccessWithData( req, res, counts );
        } )
        .catch( function ( error )
        {
            console.error( '[employee.petitionRouter./get-counts] failed', { userId: user.id, error: error.message } );
            response.ResponseForServerError( req, res, error );
        } );
} );

// body: { petitionId }  ->  { petition, history, imageUrl }
router.post( '/get', function ( req, res )
{
    var user = tokenManager.getUserInfo( req );
    var petitionId = toId( req.body.petitionId );
    if ( !petitionId )
    {
        response.ResponseForFailure( req, res, 'Fields Missing' );
    }
    else
    {
        petitionManager.getPetitionForUser( user, petitionId )
            .then( function ( petition )
            {
                if ( !petition )
                {
                    response.ResponseForFailure( req, res, 'Petition not found' );
                }
                else
                {
                    Promise.all( [ petitionHistoryController.getHistory( petitionId ), storageManager.createViewUrl( petition.cloudKey ) ] )
                        .then( function ( results )
                        {
                            response.ResponseForSuccessWithData( req, res,
                            {
                                petition: petition,
                                history: results[ 0 ],
                                imageUrl: results[ 1 ]
                            } )
                        } )
                        .catch( function ( error )
                        {
                            console.error( '[employee.petitionRouter./get] detail failed',
                            {
                                petitionId: petitionId,
                                error: error.message
                            } );
                            response.ResponseForServerError( req, res, error );
                        } );
                }
            } )
            .catch( function ( error )
            {
                console.error( '[employee.petitionRouter./get] lookup failed',
                {
                    petitionId: petitionId,
                    error: error.message
                } );
                response.ResponseForServerError( req, res, error );
            } );
    }
} );

// body: { petitionId, action: START | RESOLVE | REJECT | RETURN, note? } — the employee's decision
router.post( '/decide', function ( req, res )
{
    var user = tokenManager.getUserInfo( req );
    var petitionId = toId( req.body.petitionId );
    var action = req.body.action;
    if ( !petitionId || !action )
    {
        response.ResponseForFailure( req, res, 'Fields Missing' );
    }
    else
    {
        petitionManager.decide( user, petitionId, action, ( req.body.note || '' ).trim() )
            .then( function ()
            {
                response.ResponseForSuccessWithMessage( req, res, 'Saved' );
            } )
            .catch( function ( error )
            {
                console.error( '[employee.petitionRouter./decide] failed',
                {
                    petitionId: petitionId,
                    action: action,
                    error: error.message
                } );
                response.ResponseForFailure( req, res, error.message );
            } );
    }
} );

module.exports = router;
