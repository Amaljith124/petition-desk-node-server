'use strict';
// Integration manager for the FastAPI AI server. One shared request function, one function per operation.
var axios = require( 'axios' );
var appConfig = require( '../config/appConfig' );

var urls = {
    extractPetition: '/api/extract-petition',
    matchDepartment: '/api/match-department',
    embedDocument: '/api/embed-document',
    chat: '/api/chat'
};

function request( path, body )
{
    return axios.post( appConfig.aiServerUrl + path, body,
    {
        headers: { Authorization: 'Bearer ' + appConfig.agentSecretKey },
        timeout: appConfig.aiRequestTimeout
    } ).then( function ( res )
    {
        return res.data;
    } );
}

module.exports.extractPetition = function ( petitionId )
{
    return request( urls.extractPetition, { petition_id: petitionId } );
};
module.exports.matchDepartment = function ( petitionId )
{
    return request( urls.matchDepartment, { petition_id: petitionId } );
};
module.exports.embedDocument = function ( officeId )
{
    return request( urls.embedDocument, { office_id: officeId } );
};
module.exports.chat = function ( sessionId, officeId, message, cloudKey )
{
    return request( urls.chat,
    {
        session_id: sessionId,
        office_id: officeId,
        message: message,
        cloud_key: cloudKey || null
    } );
};
