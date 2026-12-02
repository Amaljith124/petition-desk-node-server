'use strict';
var express = require( 'express' );
var router = express.Router();
var response = require( '../../helpers/responseManager' );
var tokenManager = require( '../../helpers/tokenManager' );
var petitionManager = require( '../../helpers/petitionManager' );
var employeeController = require( '../../controllers/employee' );
var departmentController = require( '../../controllers/department' );
var data = require( '../../constants/data' );
var toId = require( '../../utils/generalUtil' ).toId;

// employees the caller may assign work to: GM = whole office, HEAD / DEPUTY = own department
router.post( '/get-employees', function ( req, res )
{
    var user = tokenManager.getUserInfo( req );
    var departmentId = user.role === data.roles.GM ? toId( req.body.departmentId ) : user.departmentId;
    employeeController.getEmployees( user.officeId, departmentId )
        .then( function ( employees )
        {
            response.ResponseForSuccessWithData( req, res, employees );
        } )
        .catch( function ( error )
        {
            console.error( '[team.teamRouter./get-employees] failed', { userId: user.id, error: error.message } );
            response.ResponseForServerError( req, res, error );
        } );
} );

router.post( '/get-departments', function ( req, res )
{
    var user = tokenManager.getUserInfo( req );
    departmentController.getAllDepartments( user.officeId )
        .then( function ( departments )
        {
            response.ResponseForSuccessWithData( req, res, departments );
        } )
        .catch( function ( error )
        {
            console.error( '[team.teamRouter./get-departments] failed', { userId: user.id, error: error.message } );
            response.ResponseForServerError( req, res, error );
        } );
} );

// body: { petitionId, employeeId }
router.post( '/assign', function ( req, res )
{
    var user = tokenManager.getUserInfo( req );
    var petitionId = toId( req.body.petitionId );
    var employeeId = toId( req.body.employeeId );
    if ( !petitionId || !employeeId )
    {
        response.ResponseForFailure( req, res, 'Fields Missing' );
    }
    else
    {
        petitionManager.assignPetition( user, petitionId, employeeId )
            .then( function ()
            {
                response.ResponseForSuccessWithMessage( req, res, 'Assigned' );
            } )
            .catch( function ( error )
            {
                console.error( '[team.teamRouter./assign] failed',
                {
                    petitionId: petitionId,
                    employeeId: employeeId,
                    error: error.message
                } );
                response.ResponseForFailure( req, res, error.message );
            } );
    }
} );

// body: { petitionId, departmentId } — fix the AI's department
router.post( '/reroute', function ( req, res )
{
    var user = tokenManager.getUserInfo( req );
    var petitionId = toId( req.body.petitionId );
    var departmentId = toId( req.body.departmentId );
    if ( !petitionId || !departmentId )
    {
        response.ResponseForFailure( req, res, 'Fields Missing' );
    }
    else
    {
        departmentController.getDepartmentById( departmentId )
            .then( function ( department )
            {
                if ( !department || department.officeId !== user.officeId )
                {
                    response.ResponseForFailure( req, res, 'Department not found' );
                }
                else
                {
                    petitionManager.reroutePetition( user, petitionId, departmentId )
                        .then( function ()
                        {
                            response.ResponseForSuccessWithMessage( req, res, 'Department changed' );
                        } )
                        .catch( function ( error )
                        {
                            console.error( '[team.teamRouter./reroute] failed',
                            {
                                petitionId: petitionId,
                                error: error.message
                            } );
                            response.ResponseForFailure( req, res, error.message );
                        } );
                }
            } )
            .catch( function ( error )
            {
                console.error( '[team.teamRouter./reroute] department lookup failed',
                {
                    departmentId: departmentId,
                    error: error.message
                } );
                response.ResponseForServerError( req, res, error );
            } );
    }
} );

module.exports = router;
