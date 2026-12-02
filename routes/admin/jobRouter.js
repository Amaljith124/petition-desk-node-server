'use strict';
var express = require( 'express' );
var router = express.Router();
var response = require( '../../helpers/responseManager' );
var jobController = require( '../../controllers/job' );
var appConfig = require( '../../config/appConfig' );
var toId = require( '../../utils/generalUtil' ).toId;

var JOB_STATES = [ 'created', 'retry', 'active', 'completed', 'expired', 'cancelled', 'failed' ];
var UUID_PATTERN = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;

router.post( '/get-all', function ( req, res )
{
    var page = toId( req.body.page ) || 1;
    var queueName = typeof req.body.queueName === 'string' && req.body.queueName ? req.body.queueName : null;
    var state = JOB_STATES.indexOf( req.body.state ) >= 0 ? req.body.state : null;
    jobController.getJobs( queueName, state, appConfig.pageSize, ( page - 1 ) * appConfig.pageSize )
        .then( function ( list )
        {
            response.ResponseForSuccessWithData( req, res, list );
        } )
        .catch( function ( error )
        {
            console.error( '[admin.jobRouter./get-all] failed', error.message );
            response.ResponseForServerError( req, res, error );
        } );
} );

router.post( '/get-summary', function ( req, res )
{
    jobController.getSummary()
        .then( function ( list )
        {
            response.ResponseForSuccessWithData( req, res, list );
        } )
        .catch( function ( error )
        {
            console.error( '[admin.jobRouter./get-summary] failed', error.message );
            response.ResponseForServerError( req, res, error );
        } );
} );

router.post( '/get', function ( req, res )
{
    var jobId = req.body.jobId;
    if ( typeof jobId !== 'string' || !UUID_PATTERN.test( jobId ) )
    {
        response.ResponseForFailure( req, res, 'Fields Missing' );
    }
    else
    {
        jobController.getJobById( jobId )
            .then( function ( job )
            {
                if ( job )
                {
                    response.ResponseForSuccessWithData( req, res, job );
                }
                else
                {
                    response.ResponseForFailure( req, res, 'Job not found' );
                }
            } )
            .catch( function ( error )
            {
                console.error( '[admin.jobRouter./get] failed', { jobId: jobId, error: error.message } );
                response.ResponseForServerError( req, res, error );
            } );
    }
} );

module.exports = router;
