'use strict';
var express = require( 'express' );
var router = express.Router();
var response = require( '../../helpers/responseManager' );
var petitionManager = require( '../../helpers/petitionManager' );
var petitionController = require( '../../controllers/petition' );
var petitionHistoryController = require( '../../controllers/petitionHistory' );
var toId = require( '../../utils/generalUtil' ).toId;

// body: { officeId, cloudKey, contentType, email }  ->  { petitionId }
router.post( '/submit', function ( req, res )
{
    var officeId = toId( req.body.officeId );
    var cloudKey = req.body.cloudKey;
    var contentType = req.body.contentType;
    var email = req.body.email;
    if ( !officeId || !cloudKey || !contentType || !email || cloudKey.indexOf( 'petitions/' ) !== 0 )
    {
        response.ResponseForFailure( req, res, 'Fields Missing' );
    }
    else
    {
        petitionManager.submitPetition( officeId, cloudKey, contentType, email )
            .then( function ( result )
            {
                response.ResponseForSuccessWithDataMessage( req, res, result, 'Petition received' );
            } )
            .catch( function ( error )
            {
                console.error( '[petitionRouter./submit] submit failed', { officeId: officeId, error: error.message } );
                response.ResponseForServerError( req, res, error );
            } );
    }
} );

// body: { petitionId, email } -> public status for the petitioner. Only the email that submitted can see it.
router.post( '/track', function ( req, res )
{
    var petitionId = toId( req.body.petitionId );
    var email = req.body.email;
    if ( !petitionId || !email )
    {
        response.ResponseForFailure( req, res, 'Fields Missing' );
    }
    else
    {
        petitionController.getPetitionById( petitionId )
            .then( function ( petition )
            {
                if ( !petition || petition.email.toLowerCase() !== email.toLowerCase() )
                {
                    response.ResponseForFailure( req, res, 'No petition found for this id and email' );
                }
                else
                {
                    petitionHistoryController.getHistory( petitionId )
                        .then( function ( history )
                        {
                            var publicHistory = history.map( function ( h )
                            {
                                return {
                                    action: h.action,
                                    note: h.note,
                                    createdDate: h.createdDate
                                };
                            } );
                            response.ResponseForSuccessWithData( req, res,
                            {
                                petitionId: petition.petitionId,
                                statusName: petition.statusName,
                                subject: petition.subject,
                                history: publicHistory
                            } );
                        } )
                        .catch( function ( error )
                        {
                            console.error( '[petitionRouter./track] history failed',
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
                console.error( '[petitionRouter./track] lookup failed',
                {
                    petitionId: petitionId,
                    error: error.message
                } );
                response.ResponseForServerError( req, res, error );
            } );
    }
} );

module.exports = router;
