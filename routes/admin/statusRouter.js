'use strict';
var express = require( 'express' );
var router = express.Router();
var response = require( '../../helpers/responseManager' );
var statusController = require( '../../controllers/status' );
var toId = require( '../../utils/generalUtil' ).toId;

router.post( '/get-all', function ( req, res )
{
    statusController.getAllStatuses()
        .then( function ( list )
        {
            response.ResponseForSuccessWithData( req, res, list );
        } )
        .catch( function ( error )
        {
            console.error( '[admin.statusRouter./get-all] failed', error.message );
            response.ResponseForServerError( req, res, error );
        } );
} );

router.post( '/update', function ( req, res )
{
    var statusId = toId( req.body.statusId );
    var name = req.body.name;
    if ( !statusId || !name || typeof req.body.isProcessed !== 'boolean' )
    {
        response.ResponseForFailure( req, res, 'Fields Missing' );
    }
    else
    {
        statusController.updateStatus( statusId, name, req.body.isProcessed )
            .then( function ( s )
            {
                response.ResponseForSuccessWithDataMessage( req, res, s, 'Status updated' );
            } )
            .catch( function ( error )
            {
                console.error( '[admin.statusRouter./update] failed', { statusId: statusId, error: error.message } );
                response.ResponseForServerError( req, res, error );
            } );
    }
} );

module.exports = router;
