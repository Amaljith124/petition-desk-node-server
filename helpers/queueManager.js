'use strict';
// pg-boss queue. Two jobs:
//  extract-petition      { petitionId } -> FastAPI extract, then match department. Marks status.
//  embed-office-document { officeId }   -> FastAPI embeds the office document sections.
// Job state lives in the pgboss schema, so a restart continues unfinished jobs.
var PgBoss = require( 'pg-boss' );
var appConfig = require( '../config/appConfig' );
var connection = require( '../config/dbConfig' ).connection;
var data = require( '../constants/data' );
var aiManager = require( './aiManager' );
var petitionController = require( '../controllers/petition' );
var petitionHistoryController = require( '../controllers/petitionHistory' );
var officeController = require( '../controllers/office' );

var boss = new PgBoss(
{
    host: connection.host,
    port: connection.port,
    database: connection.database,
    user: connection.user,
    password: connection.password,
    ssl: appConfig.isProduction ?
    {
        rejectUnauthorized: false
    } : false
} );
boss.on( 'error', function ( error )
{
    console.error( '[queueManager] boss error', error.message );
} );

function handleExtraction( job )
{
    var petitionId = job.data.petitionId;
    return petitionController.updateStatus( petitionId, data.statusId.EXTRACTING )
        .then( function ()
        {
            return aiManager.extractPetition( petitionId )
                .then( function ()
                {
                    return aiManager.matchDepartment( petitionId )
                        .then( function ()
                        {
                            return petitionHistoryController.addHistory( petitionId, null, 'ROUTED', 'Read and routed by the AI pipeline' );
                        } );
                } );
        } )
        .catch( function ( error )
        {
            console.error( '[queueManager.handleExtraction] failed', { petitionId: petitionId, error: error.message } );
            return petitionController.updateStatus( petitionId, data.statusId.EXTRACTION_FAILED )
                .then( function ()
                {
                    return petitionHistoryController.addHistory( petitionId, null, 'EXTRACTION_FAILED', 'AI pipeline failed: ' + error.message );
                } )
                .then( function ()
                {
                    throw error;
                } ); // rethrow so pg-boss retries
        } );
}

function handleEmbedding( job )
{
    var officeId = job.data.officeId;
    return aiManager.embedDocument( officeId )
        .then( function ()
        {
            return officeController.updateDocumentStatus( officeId, data.documentStatus.READY );
        } )
        .catch( function ( error )
        {
            console.error( '[queueManager.handleEmbedding] failed', { officeId: officeId, error: error.message } );
            return officeController.updateDocumentStatus( officeId, data.documentStatus.FAILED )
                .then( function ()
                {
                    throw error;
                } );
        } );
}

module.exports.start = function ()
{
    return boss.start()
        .then( function ()
        {
            // pg-boss 9 creates queues on first use: no createQueue call exists in this version
            return boss.work( data.queueNames.extractPetition, handleExtraction )
                .then( function ()
                {
                    return boss.work( data.queueNames.embedOfficeDocument, handleEmbedding );
                } );
        } );
};

module.exports.stop = function ()
{
    return boss.stop();
};

var sendOptions = {
    retryLimit: appConfig.queueRetryLimit,
    retryDelay: appConfig.queueRetryDelaySeconds
};

module.exports.enqueueExtraction = function ( petitionId )
{
    return boss.send( data.queueNames.extractPetition, { petitionId: petitionId }, sendOptions );
};

module.exports.enqueueEmbedding = function ( officeId )
{
    return boss.send( data.queueNames.embedOfficeDocument, { officeId: officeId }, sendOptions );
};
