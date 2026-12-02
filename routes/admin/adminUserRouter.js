'use strict';
var express = require( 'express' );
var router = express.Router();
var response = require( '../../helpers/responseManager' );
var adminUserController = require( '../../controllers/adminUser' );
var hashManager = require( '../../helpers/hashManager' );
var isValidEmail = require( '../../utils/generalUtil' ).isValidEmail;
var toId = require( '../../utils/generalUtil' ).toId;

router.post( '/get-all', function ( req, res )
{
    adminUserController.getAllAdminUsers()
        .then( function ( list )
        {
            response.ResponseForSuccessWithData( req, res, list );
        } )
        .catch( function ( error )
        {
            console.error( '[admin.adminUserRouter./get-all] failed', error.message );
            response.ResponseForServerError( req, res, error );
        } );
} );

router.post( '/create', function ( req, res )
{
    var name = req.body.name;
    var email = req.body.email;
    var password = req.body.password;
    if ( !name || !isValidEmail( email ) || !password || password.length < 8 )
    {
        response.ResponseForFailure( req, res, 'Name, valid email and a password of 8+ characters are required' );
    }
    else
    {
        hashManager.hash( password )
            .then( function ( hash )
            {
                adminUserController.createAdminUser( name, email, hash )
                    .then( function ( a )
                    {
                        response.ResponseForSuccessWithDataMessage( req, res, a, 'Admin created' );
                    } )
                    .catch( function ( error )
                    {
                        console.error( '[admin.adminUserRouter./create] insert failed',
                        {
                            email: email,
                            error: error.message
                        } );
                        response.ResponseForServerError( req, res, error );
                    } );
            } )
            .catch( function ( error )
            {
                console.error( '[admin.adminUserRouter./create] hash failed', error.message );
                response.ResponseForServerError( req, res, error );
            } );
    }
} );

// body: { adminUserId, name, isActive, password? }
router.post( '/update', function ( req, res )
{
    var adminUserId = toId( req.body.adminUserId );
    var name = req.body.name;
    if ( !adminUserId || !name || typeof req.body.isActive !== 'boolean' )
    {
        response.ResponseForFailure( req, res, 'Fields Missing' );
    }
    else
    {
        var hashPromise = req.body.password ? hashManager.hash( req.body.password ) : Promise.resolve( null );
        hashPromise
            .then( function ( hash )
            {
                adminUserController.updateAdminUser( adminUserId, name, req.body.isActive, hash )
                    .then( function ()
                    {
                        response.ResponseForSuccessWithMessage( req, res, 'Admin updated' );
                    } )
                    .catch( function ( error )
                    {
                        console.error( '[admin.adminUserRouter./update] update failed',
                        {
                            adminUserId: adminUserId,
                            error: error.message
                        } );
                        response.ResponseForServerError( req, res, error );
                    } );
            } )
            .catch( function ( error )
            {
                console.error( '[admin.adminUserRouter./update] hash failed', error.message );
                response.ResponseForServerError( req, res, error );
            } );
    }
} );

module.exports = router;
