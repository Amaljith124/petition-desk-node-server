'use strict';
var express = require( 'express' );
var router = express.Router();
var response = require( '../../helpers/responseManager' );
var roleController = require( '../../controllers/role' );
var toId = require( '../../utils/generalUtil' ).toId;

router.post( '/get-all', function ( req, res )
{
    roleController.getAllRoles()
        .then( function ( list )
        {
            response.ResponseForSuccessWithData( req, res, list );
        } )
        .catch( function ( error )
        {
            console.error( '[admin.roleRouter./get-all] failed', error.message );
            response.ResponseForServerError( req, res, error );
        } );
} );

router.post( '/create', function ( req, res )
{
    var name = req.body.name;
    var level = parseInt( req.body.level, 10 );
    if ( !name || isNaN( level ) )
    {
        response.ResponseForFailure( req, res, 'Fields Missing' );
    }
    else
    {
        roleController.createRole( name.toUpperCase(), level, req.body.needsDepartment !== false )
            .then( function ( r )
            {
                response.ResponseForSuccessWithDataMessage( req, res, r, 'Role created' );
            } )
            .catch( function ( error )
            {
                console.error( '[admin.roleRouter./create] failed', { name: name, error: error.message } );
                response.ResponseForServerError( req, res, error );
            } );
    }
} );

router.post( '/update', function ( req, res )
{
    var roleId = toId( req.body.roleId );
    var name = req.body.name;
    var level = parseInt( req.body.level, 10 );
    if ( !roleId || !name || isNaN( level ) )
    {
        response.ResponseForFailure( req, res, 'Fields Missing' );
    }
    else
    {
        roleController.updateRole( roleId, name.toUpperCase(), level, req.body.needsDepartment !== false )
            .then( function ( r )
            {
                response.ResponseForSuccessWithDataMessage( req, res, r, 'Role updated' );
            } )
            .catch( function ( error )
            {
                console.error( '[admin.roleRouter./update] failed', { roleId: roleId, error: error.message } );
                response.ResponseForServerError( req, res, error );
            } );
    }
} );

module.exports = router;
