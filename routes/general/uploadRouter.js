'use strict';
var express = require( 'express' );
var router = express.Router();
var response = require( '../../helpers/responseManager' );
var storageManager = require( '../../helpers/storageManager' );
var data = require( '../../constants/data' );

// body: { contentType }  ->  { uploadUrl, cloudKey }
router.post( '/presign', function ( req, res )
{
    var contentType = req.body.contentType;
    if ( !contentType )
    {
        response.ResponseForFailure( req, res, 'Fields Missing' );
    }
    else if ( data.allowedUploadTypes.indexOf( contentType ) === -1 )
    {
        response.ResponseForFailure( req, res, 'Only JPEG, PNG or WebP images are allowed' );
    }
    else
    {
        storageManager.createUploadUrl( contentType )
            .then( function ( result )
            {
                response.ResponseForSuccessWithData( req, res, result );
            } )
            .catch( function ( error )
            {
                console.error( '[uploadRouter./presign] presign failed',
                {
                    contentType: contentType,
                    error: error.message
                } );
                response.ResponseForServerError( req, res, error );
            } );
    }
} );

module.exports = router;
