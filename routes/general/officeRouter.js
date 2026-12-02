'use strict';
var express = require( 'express' );
var router = express.Router();
var response = require( '../../helpers/responseManager' );
var officeController = require( '../../controllers/office' );

router.post( '/get-all', function ( req, res )
{
    officeController.getAllOffices()
        .then( function ( offices )
        {
            response.ResponseForSuccessWithData( req, res, offices.map( function ( o )
            {
                return {
                    officeId: o.officeId,
                    name: o.name,
                    address: o.address
                };
            } ) );
        } )
        .catch( function ( error )
        {
            console.error( '[officeRouter./get-all] failed', error.message );
            response.ResponseForServerError( req, res, error );
        } );
} );

module.exports = router;
