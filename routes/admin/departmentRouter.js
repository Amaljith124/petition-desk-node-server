'use strict';
var express = require( 'express' );
var router = express.Router();
var response = require( '../../helpers/responseManager' );
var departmentController = require( '../../controllers/department' );
var toId = require( '../../utils/generalUtil' ).toId;

// body: { officeId? }
router.post( '/get-all', function ( req, res )
{
    departmentController.getAllDepartments( toId( req.body.officeId ) )
        .then( function ( list )
        {
            response.ResponseForSuccessWithData( req, res, list );
        } )
        .catch( function ( error )
        {
            console.error( '[admin.departmentRouter./get-all] failed', error.message );
            response.ResponseForServerError( req, res, error );
        } );
} );

router.post( '/create', function ( req, res )
{
    var officeId = toId( req.body.officeId );
    var name = req.body.name;
    if ( !officeId || !name )
    {
        response.ResponseForFailure( req, res, 'Fields Missing' );
    }
    else
    {
        departmentController.createDepartment( officeId, name, req.body.description || '' )
            .then( function ( d )
            {
                response.ResponseForSuccessWithDataMessage( req, res, d, 'Department created' );
            } )
            .catch( function ( error )
            {
                console.error( '[admin.departmentRouter./create] failed',
                {
                    officeId: officeId,
                    error: error.message
                } );
                response.ResponseForServerError( req, res, error );
            } );
    }
} );

router.post( '/update', function ( req, res )
{
    var departmentId = toId( req.body.departmentId );
    var name = req.body.name;
    if ( !departmentId || !name )
    {
        response.ResponseForFailure( req, res, 'Fields Missing' );
    }
    else
    {
        departmentController.updateDepartment( departmentId, name, req.body.description || '' )
            .then( function ( d )
            {
                response.ResponseForSuccessWithDataMessage( req, res, d, 'Department updated' );
            } )
            .catch( function ( error )
            {
                console.error( '[admin.departmentRouter./update] failed',
                {
                    departmentId: departmentId,
                    error: error.message
                } );
                response.ResponseForServerError( req, res, error );
            } );
    }
} );

module.exports = router;
