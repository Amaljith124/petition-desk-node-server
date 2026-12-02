'use strict';
var express = require( 'express' );
var router = express.Router();
var response = require( '../../helpers/responseManager' );
var employeeController = require( '../../controllers/employee' );
var employeeManager = require( '../../helpers/employeeManager' );
var toId = require( '../../utils/generalUtil' ).toId;

// body: { officeId?, departmentId? }
router.post( '/get-all', function ( req, res )
{
    employeeController.getEmployees( toId( req.body.officeId ), toId( req.body.departmentId ) )
        .then( function ( list )
        {
            response.ResponseForSuccessWithData( req, res, list );
        } )
        .catch( function ( error )
        {
            console.error( '[admin.employeeRouter./get-all] failed', error.message );
            response.ResponseForServerError( req, res, error );
        } );
} );

// body: { name, email, password, phone?, officeId, departmentId?, roleId }
router.post( '/create', function ( req, res )
{
    employeeManager.createEmployee( req.body, null )
        .then( function ( employeeId )
        {
            response.ResponseForSuccessWithDataMessage( req, res, { employeeId: employeeId }, 'Employee created' );
        } )
        .catch( function ( error )
        {
            console.error( '[admin.employeeRouter./create] failed', error.message );
            response.ResponseForFailure( req, res, error.message );
        } );
} );

// body: { employeeId, name, phone?, departmentId?, roleId, isActive?, password? }
router.post( '/update', function ( req, res )
{
    employeeManager.updateEmployee( req.body, null )
        .then( function ()
        {
            response.ResponseForSuccessWithMessage( req, res, 'Employee updated' );
        } )
        .catch( function ( error )
        {
            console.error( '[admin.employeeRouter./update] failed', error.message );
            response.ResponseForFailure( req, res, error.message );
        } );
} );

module.exports = router;
