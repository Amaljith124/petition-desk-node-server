'use strict';
// Office document upload. The GM pastes or uploads text (sections separated by a line "---").
// The text is stored on core.office and a pg-boss job generates the embeddings. Used by employee/gmRouter and admin/officeRouter.
var data = require( '../constants/data' );
var officeController = require( '../controllers/office' );
var queueManager = require( './queueManager' );

module.exports.saveAndQueueDocument = function ( officeId, documentText )
{
    if ( !documentText || !documentText.trim() )
    {
        return Promise.reject( new Error( 'Document text is empty' ) );
    }
    else if ( documentText.split( /^\s*---\s*$/m ).filter( function ( s )
        {
            return s.trim();
        } ).length === 0 )
    {
        return Promise.reject( new Error( 'No sections found' ) );
    }
    else
    {
        return officeController.updateDocument( officeId, documentText, data.documentStatus.QUEUED )
            .then( function ()
            {
                return queueManager.enqueueEmbedding( officeId );
            } );
    }
};
