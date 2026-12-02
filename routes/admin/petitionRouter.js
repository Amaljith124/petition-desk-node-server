'use strict';
var express = require( 'express' );
var router = express.Router();
var response = require( '../../helpers/responseManager' );
var petitionController = require( '../../controllers/petition' );
var petitionHistoryController = require( '../../controllers/petitionHistory' );
var storageManager = require( '../../helpers/storageManager' );
var queueManager = require( '../../helpers/queueManager' );
var data = require( '../../constants/data' );
var appConfig = require( '../../config/appConfig' );
var toId = require( '../../utils/generalUtil' ).toId;

// body: { officeId?, departmentId?, statusId?, page? }
router.post( '/get-all', function ( req, res )
{
    var page = toId( req.body.page ) || 1;
    petitionController.getPetitions( toId( req.body.officeId ), toId( req.body.departmentId ), null, toId( req.body.statusId ), appConfig.pageSize, ( page - 1 ) * appConfig.pageSize )
        .then( function ( list )
        {
            response.ResponseForSuccessWithData( req, res, list );
        } )
        .catch( function ( error )
        {
            console.error( '[admin.petitionRouter./get-all] failed', error.message );
            response.ResponseForServerError( req, res, error );
        } );
} );

router.post( '/get', function ( req, res )
{
    var petitionId = toId( req.body.petitionId );
    if ( !petitionId )
    {
        response.ResponseForFailure( req, res, 'Fields Missing' );
    }
    else
    {
        petitionController.getPetitionById( petitionId )
            .then( function ( petition )
            {
                if ( !petition )
                {
                    response.ResponseForFailure( req, res, 'Petition not found' );
                }
                else
                {
                    Promise.all( [ petitionHistoryController.getHistory( petitionId ), storageManager.createViewUrl( petition.cloudKey ) ] )
                        .then( function ( r )
                        {
                            response.ResponseForSuccessWithData( req, res,
                            {
                                petition: petition,
                                history: r[ 0 ],
                                imageUrl: r[ 1 ]
                            } );
                        } )
                        .catch( function ( error )
                        {
                            console.error( '[admin.petitionRouter./get] detail failed',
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
                console.error( '[admin.petitionRouter./get] lookup failed',
                {
                    petitionId: petitionId,
                    error: error.message
                } );
                response.ResponseForServerError( req, res, error );
            } );
    }
} );

// body: { petitionId } — run the AI pipeline again (for EXTRACTION_FAILED or a wrong read)
router.post( '/requeue', function ( req, res )
{
    var petitionId = toId( req.body.petitionId );
    if ( !petitionId )
    {
        response.ResponseForFailure( req, res, 'Fields Missing' );
    }
    else
    {
        petitionController.updateStatus( petitionId, data.statusId.RECEIVED )
            .then( function ()
            {
                queueManager.enqueueExtraction( petitionId )
                    .then( function ()
                    {
                        response.ResponseForSuccessWithMessage( req, res, 'Queued again' );
                    } )
                    .catch( function ( error )
                    {
                        console.error( '[admin.petitionRouter./requeue] enqueue failed',
                        {
                            petitionId: petitionId,
                            error: error.message
                        } );
                        response.ResponseForServerError( req, res, error );
                    } );
            } )
            .catch( function ( error )
            {
                console.error( '[admin.petitionRouter./requeue] status failed',
                {
                    petitionId: petitionId,
                    error: error.message
                } );
                response.ResponseForServerError( req, res, error );
            } );
    }
} );

module.exports = router;
