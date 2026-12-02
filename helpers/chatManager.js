'use strict';
// Public chatbot turn: log the visitor message, ask the FastAPI chatbot agent, log its reply.
// The agent may create petitions and fill the session email / name itself through /api/agent/*.
var sessionController = require( '../controllers/session' );
var sessionLogController = require( '../controllers/sessionLog' );
var aiManager = require( './aiManager' );
module.exports.sendMessage = function ( sessionId, message, cloudKey )
{
    return sessionController.getSessionById( sessionId ).then( function ( session )
    {
        if ( !session )
        {
            throw new Error( 'Session not found' );
        }
        else
        {
            var visitorText = cloudKey ? message + ' [image attached: cloud_key=' + cloudKey + ']' : message;
            return sessionLogController.addLog( sessionId, visitorText, false ).then( function ()
            {
                return aiManager.chat( sessionId, session.officeId, message, cloudKey ).then( function ( ai )
                {
                    var reply = ai.data && ai.data.reply ? ai.data.reply : 'Sorry, I could not answer that.';
                    return sessionLogController.addLog( sessionId, reply, true ).then( function ()
                    {
                        return {
                            reply: reply,
                            petitionId: ai.data ? ai.data.petition_id : null
                        };
                    } );
                } );
            } );
        }
    } );
};
