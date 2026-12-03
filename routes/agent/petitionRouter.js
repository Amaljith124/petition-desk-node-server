'use strict';
var express = require( 'express' );
var router = express.Router();
var response = require( '../../helpers/responseManager' );
var petitionController = require( '../../controllers/petition' );
var petitionDataController = require( '../../controllers/petitionData' );
var petitionRoutingController = require( '../../controllers/petitionRouting' );
var petitionHistoryController = require( '../../controllers/petitionHistory' );
var petitionManager = require( '../../helpers/petitionManager' );
var storageManager = require( '../../helpers/storageManager' );
var data = require( '../../constants/data' );
var toId = require( '../../utils/generalUtil' ).toId;

// body: { petitionId }  ->  petition + temporary image url (the AI server downloads the image from R2 with it)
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
                    storageManager.createViewUrl( petition.cloudKey )
                        .then( function ( imageUrl )
                        {
                            response.ResponseForSuccessWithData( req, res, { petition: petition, imageUrl: imageUrl } );
                        } )
                        .catch( function ( error )
                        {
                            console.error( '[agent.petitionRouter./get] view url failed',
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
                console.error( '[agent.petitionRouter./get] lookup failed',
                {
                    petitionId: petitionId,
                    error: error.message
                } );
                response.ResponseForServerError( req, res, error );
            } );
    }
} );

// body: { cloudKey }  ->  { imageUrl } — chatbot images that are not yet a petition
router.post( '/get-image-url', function ( req, res )
{
    var cloudKey = req.body.cloudKey;
    if ( !cloudKey || cloudKey.indexOf( 'petitions/' ) !== 0 )
    {
        response.ResponseForFailure( req, res, 'Fields Missing' );
    }
    else
    {
        storageManager.createViewUrl( cloudKey )
            .then( function ( imageUrl )
            {
                response.ResponseForSuccessWithData( req, res, { imageUrl: imageUrl } );
            } )
            .catch( function ( error )
            {
                console.error( '[agent.petitionRouter./get-image-url] failed',
                {
                    cloudKey: cloudKey,
                    error: error.message
                } );
                response.ResponseForServerError( req, res, error );
            } );
    }
} );

// body: { petitionId, petitionerName, petitionerPhone, petitionerAddress, petitionDate, subject, bodyText, language, raw }
router.post( '/save-extraction', function ( req, res )
{
    var petitionId = toId( req.body.petitionId );
    if ( !petitionId || !req.body.bodyText )
    {
        response.ResponseForFailure( req, res, 'Fields Missing' );
    }
    else
    {
        petitionDataController.saveExtraction( petitionId, req.body )
            .then( function ()
            {
                response.ResponseForSuccessWithMessage( req, res, 'Saved' );
            } )
            .catch( function ( error )
            {
                console.error( '[agent.petitionRouter./save-extraction] failed',
                {
                    petitionId: petitionId,
                    error: error.message
                } );
                response.ResponseForServerError( req, res, error );
            } );
    }
} );

// body: { petitionId, departmentId, category, urgency, summary, confidence, reasoning }
// Low confidence or no department sets needsManualReview, so a person picks the department.
router.post( '/save-routing', function ( req, res )
{
    var petitionId = toId( req.body.petitionId );
    var confidence = Number( req.body.confidence );
    if ( !petitionId || isNaN( confidence ) || data.urgencies.indexOf( req.body.urgency ) === -1 )
    {
        response.ResponseForFailure( req, res, 'Fields Missing' );
    }
    else
    {
        var departmentId = toId( req.body.departmentId );
        var routing = {
            departmentId: departmentId,
            category: req.body.category || '',
            urgency: req.body.urgency,
            summary: req.body.summary || '',
            confidence: confidence,
            reasoning: req.body.reasoning || '',
            needsManualReview: !departmentId || confidence < data.manualReviewConfidence
        };
        petitionRoutingController.saveRouting( petitionId, routing )
            .then( function ()
            {
                petitionController.updateStatus( petitionId, data.statusId.ROUTED )
                    .then( function ()
                    {
                        response.ResponseForSuccessWithMessage( req, res, 'Saved' );
                    } )
                    .catch( function ( error )
                    {
                        console.error( '[agent.petitionRouter./save-routing] status failed',
                        {
                            petitionId: petitionId,
                            error: error.message
                        } );
                        response.ResponseForServerError( req, res, error );
                    } );
            } )
            .catch( function ( error )
            {
                console.error( '[agent.petitionRouter./save-routing] save failed',
                {
                    petitionId: petitionId,
                    error: error.message
                } );
                response.ResponseForServerError( req, res, error );
            } );
    }
} );

// body: { officeId, cloudKey, contentType, email, sessionId? } — the chatbot submits on the visitor's behalf
router.post( '/create', function ( req, res )
{
    var officeId = toId( req.body.officeId );
    if ( !officeId || !req.body.cloudKey || !req.body.contentType || !req.body.email )
    {
        response.ResponseForFailure( req, res, 'Fields Missing' );
    }
    else
    {
        petitionManager.submitPetition( officeId, req.body.cloudKey, req.body.contentType, req.body.email )
            .then( function ( result )
            {
                response.ResponseForSuccessWithData( req, res, result );
            } )
            .catch( function ( error )
            {
                console.error( '[agent.petitionRouter./create] failed', { officeId: officeId, error: error.message } );
                response.ResponseForFailure( req, res, error.message );
            } );
    }
} );

// body: { petitionId?, email }  ->  status for the chatbot to read out. Without petitionId: a short list of every
// petition of that email (number, subject, status, date).
router.post( '/get-status', function ( req, res )
{
    var petitionId = toId( req.body.petitionId );
    var email = req.body.email;
    if ( !email )
    {
        response.ResponseForFailure( req, res, 'Fields Missing' );
    }
    else if ( !petitionId )
    {
        petitionController.getPetitionsByEmail( email.trim() )
            .then( function ( petitions )
            {
                if ( !petitions.length )
                {
                    response.ResponseForFailure( req, res, 'No petition found for this email' );
                }
                else
                {
                    response.ResponseForSuccessWithData( req, res,
                    {
                        petitions: petitions.map( function ( p )
                        {
                            return {
                                petitionId: p.petitionId,
                                subject: p.subject,
                                status: p.statusName,
                                date: p.createdDate
                            };
                        } )
                    } );
                }
            } )
            .catch( function ( error )
            {
                console.error( '[agent.petitionRouter./get-status] list by email failed', error.message );
                response.ResponseForServerError( req, res, error );
            } );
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
                            response.ResponseForSuccessWithData( req, res,
                            {
                                petitionId: petitionId,
                                status: petition.statusName,
                                subject: petition.subject,
                                history: history.map( function ( h )
                                {
                                    return {
                                        action: h.action,
                                        note: h.note,
                                        date: h.createdDate
                                    };
                                } )
                            } );
                        } )
                        .catch( function ( error )
                        {
                            console.error( '[agent.petitionRouter./get-status] history failed',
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
                console.error( '[agent.petitionRouter./get-status] lookup failed',
                {
                    petitionId: petitionId,
                    error: error.message
                } );
                response.ResponseForServerError( req, res, error );
            } );
    }
} );

module.exports = router;
