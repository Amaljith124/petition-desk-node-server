'use strict';
var express = require( 'express' );
var router = express.Router();
var response = require( '../../helpers/responseManager' );
var departmentController = require( '../../controllers/department' );
var officeController = require( '../../controllers/office' );
var docEmbeddingController = require( '../../controllers/docEmbedding' );
var toId = require( '../../utils/generalUtil' ).toId;

router.post( '/get-departments', function ( req, res )
{
    var officeId = toId( req.body.officeId );
    if ( !officeId )
    {
        response.ResponseForFailure( req, res, 'Fields Missing' );
    }
    else
    {
        departmentController.getAllDepartments( officeId )
            .then( function ( list )
            {
                response.ResponseForSuccessWithData( req, res, list );
            } )
            .catch( function ( error )
            {
                console.error( '[agent.officeRouter./get-departments] failed',
                {
                    officeId: officeId,
                    error: error.message
                } );
                response.ResponseForServerError( req, res, error );
            } );
    }
} );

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
                response.ResponseForSuccessWithData( req, res, doc );
            } )
            .catch( function ( error )
            {
                console.error( '[agent.officeRouter./get-document] failed',
                {
                    officeId: officeId,
                    error: error.message
                } );
                response.ResponseForServerError( req, res, error );
            } );
    }
} );

// body: { officeId, sections: [ { sectionIndex, content, embedding: number[768] } ] } — replaces the office's vectors atomically
router.post( '/save-embeddings', function ( req, res )
{
    var officeId = toId( req.body.officeId );
    var sections = req.body.sections;
    if ( !officeId || !Array.isArray( sections ) || sections.length === 0 )
    {
        response.ResponseForFailure( req, res, 'Fields Missing' );
    }
    else
    {
        docEmbeddingController.replaceForOffice( officeId, sections )
            .then( function ( count )
            {
                response.ResponseForSuccessWithDataMessage( req, res, { count: count }, 'Saved' );
            } )
            .catch( function ( error )
            {
                console.error( '[agent.officeRouter./save-embeddings] failed',
                {
                    officeId: officeId,
                    error: error.message
                } );
                response.ResponseForServerError( req, res, error );
            } );
    }
} );

module.exports = router;
