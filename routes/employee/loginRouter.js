'use strict';
var express = require( 'express' );
var router = express.Router();
var response = require( '../../helpers/responseManager' );
var loginManager = require( '../../helpers/loginManager' );

router.post( '/login', function ( req, res )
{
    var email = req.body.email;
    var password = req.body.password;
    if ( !email || !password )
    {
        response.ResponseForFailure( req, res, 'Fields Missing' );
    }
    else
    {
        loginManager.login( 'employee', email, password )
            .then( function ( result )
            {
                response.ResponseForSuccessWithData( req, res, result );
            } )
            .catch( function ( error )
            {
                console.error( '[employee.loginRouter./login] failed', { email: email, error: error.message } );
                response.ResponseForFailure( req, res, error.message );
            } );
    }
} );

// body: { refreshToken, accessToken }  ->  new { accessToken, refreshToken }
router.post( '/refresh', function ( req, res )
{
    var refreshToken = req.body.refreshToken;
    var accessToken = req.body.accessToken;
    if ( !refreshToken || !accessToken )
    {
        response.ResponseForFailure( req, res, 'Fields Missing' );
    }
    else
    {
        loginManager.refresh( 'employee', refreshToken, accessToken )
            .then( function ( tokens )
            {
                response.ResponseForSuccessWithData( req, res, tokens );
            } )
            .catch( function ( error )
            {
                console.error( '[employee.loginRouter./refresh] failed', error.message );
                response.ResponseForUnauthorizedWithMessage( req, res, 'Invalid refresh token' );
            } );
    }
} );

module.exports = router;
