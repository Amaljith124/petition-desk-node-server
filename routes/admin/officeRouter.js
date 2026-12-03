'use strict';
var express = require( 'express' );
var router = express.Router();
var response = require( '../../helpers/responseManager' );
var officeController = require( '../../controllers/office' );
var officeManager = require( '../../helpers/officeManager' );
var toId = require( '../../utils/generalUtil' ).toId;

router.post( '/get-all', function ( req, res )
{
    officeController.getAllOffices()
        .then( function ( list )
        {
            response.ResponseForSuccessWithData( req, res, list );
        } )
        .catch( function ( error )
        {
            console.error( '[admin.officeRouter./get-all] failed', error.message );
            response.ResponseForServerError( req, res, error );
        } );
} );

router.post( '/create', function ( req, res )
{
    var name = req.body.name;
    var code = req.body.code;
    if ( !name || !code )
    {
        response.ResponseForFailure( req, res, 'Fields Missing' );
    }
    else
    {
        officeController.createOffice( name, code, req.body.address || '' )
            .then( function ( office )
            {
                response.ResponseForSuccessWithDataMessage( req, res, office, 'Office created' );
            } )
            .catch( function ( error )
            {
                console.error( '[admin.officeRouter./create] failed', { code: code, error: error.message } );
                response.ResponseForServerError( req, res, error );
            } );
    }
} );

router.post( '/update', function ( req, res )
{
    var officeId = toId( req.body.officeId );
    var name = req.body.name;
    var code = req.body.code;
    if ( !officeId || !name || !code )
    {
        response.ResponseForFailure( req, res, 'Fields Missing' );
    }
    else
    {
        officeController.updateOffice( officeId, name, code, req.body.address || '' )
            .then( function ( office )
            {
                response.ResponseForSuccessWithDataMessage( req, res, office, 'Office updated' );
            } )
            .catch( function ( error )
            {
                console.error( '[admin.officeRouter./update] failed', { officeId: officeId, error: error.message } );
                response.ResponseForServerError( req, res, error );
            } );
    }
} );

// body: { officeId } — the office's current knowledge document and its embedding status
router.post( '/get-document', function ( req, res )
{
    var officeId = toId( req.body.officeId );
    if ( !officeId )
    {
        response.ResponseForFailure( req, res, 'Fields Missing' );
    }
    else
    {
        officeController.getOfficeDocument( officeId )
            .then( function ( doc )
            {
                response.ResponseForSuccessWithData( req, res, doc ? doc : { documentText: '', documentStatus: 'NONE' } );
            } )
            .catch( function ( error )
            {
                console.error( '[admin.officeRouter./get-document] failed', { officeId: officeId, error: error.message } );
                response.ResponseForServerError( req, res, error );
            } );
    }
} );

// body: { officeId, documentText } — admin can also upload an office document
router.post( '/upload-document', function ( req, res )
{
    var officeId = toId( req.body.officeId );
    if ( !officeId || !req.body.documentText )
    {
        response.ResponseForFailure( req, res, 'Fields Missing' );
    }
    else
    {
        officeManager.saveAndQueueDocument( officeId, req.body.documentText )
            .then( function ()
            {
                response.ResponseForSuccessWithMessage( req, res, 'Document saved, embeddings queued' );
            } )
            .catch( function ( error )
            {
                console.error( '[admin.officeRouter./upload-document] failed',
                {
                    officeId: officeId,
                    error: error.message
                } );
                response.ResponseForFailure( req, res, error.message );
            } );
    }
} );

module.exports = router;
