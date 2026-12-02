'use strict';
require( './envLoader' );

module.exports = {
    portNo: parseInt( process.env.PORT || '4000', 10 ), // port - HTTP listener
    isProduction: process.env.NODE_ENV === 'production', // flag - enables DB SSL
    bodyLimit: '10mb', // size - JSON body limit (images never pass through Node; embeddings do)
    sizeOfLogFile: 5242880, // bytes - one log file before rotation
    noOfBackUpFiles: 5, // count - rotated logs kept
    dbPoolMax: 10, // connections - pg pool size

    tokenIssuer: 'petition-desk', // string - iss claim
    accessTokenSecret: process.env.ACCESS_TOKEN_SECRET || '',
    refreshTokenSecret: process.env.REFRESH_TOKEN_SECRET || '',
    accessTokenExpiry: 60 * 60 * 1000, // ms - 1 hour
    refreshTokenExpiry: 7 * 24 * 60 * 60 * 1000, // ms - 7 days

    agentSecretKey: process.env.AGENT_SECRET_KEY || '', // service-to-service bearer (both directions)
    aiServerUrl: process.env.AI_SERVER_URL || 'http://localhost:8000', // url - FastAPI server
    aiRequestTimeout: 120000, // ms - extraction can take a while

    r2AccountId: process.env.R2_ACCOUNT_ID || '',
    r2AccessKeyId: process.env.R2_ACCESS_KEY_ID || '',
    r2SecretAccessKey: process.env.R2_SECRET_ACCESS_KEY || '',
    r2Bucket: process.env.R2_BUCKET || '',
    presignExpirySeconds: 600, // seconds - upload / view link lifetime
    maxUploadBytes: 10485760, // bytes - 10 MB, enforced by the React site before upload

    queueRetryLimit: 3, // count - pg-boss retries per job
    queueRetryDelaySeconds: 30, // seconds - between retries
    pageSize: 50 // rows - list endpoints
};
