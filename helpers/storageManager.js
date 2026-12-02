'use strict';
// Cloudflare R2 (S3 compatible). The browser uploads straight to R2 with a presigned PUT url,
// so image bytes never pass through this server. Used by general/uploadRouter, employee/petitionRouter and agent/petitionRouter.
var S3 = require( '@aws-sdk/client-s3' );
var presigner = require( '@aws-sdk/s3-request-presigner' );
var uuid = require( 'uuid' );
var appConfig = require( '../config/appConfig' );

var client = new S3.S3Client(
{
    region: 'auto',
    endpoint: 'https://' + appConfig.r2AccountId + '.r2.cloudflarestorage.com',
    credentials: { accessKeyId: appConfig.r2AccessKeyId, secretAccessKey: appConfig.r2SecretAccessKey }
} );

var extensions = {
    'image/jpeg': 'jpg',
    'image/png': 'png',
    'image/webp': 'webp'
};

// Returns Promise<{ uploadUrl, cloudKey }>
module.exports.createUploadUrl = function ( contentType )
{
    var cloudKey = 'petitions/' + uuid.v4() + '.' + extensions[ contentType ];
    var command = new S3.PutObjectCommand( { Bucket: appConfig.r2Bucket, Key: cloudKey, ContentType: contentType } );
    return presigner.getSignedUrl( client, command, { expiresIn: appConfig.presignExpirySeconds } )
        .then( function ( uploadUrl )
        {
            return {
                uploadUrl: uploadUrl,
                cloudKey: cloudKey
            };
        } );
};

// Returns Promise<string> a temporary GET url for an existing key.
module.exports.createViewUrl = function ( cloudKey )
{
    var command = new S3.GetObjectCommand( { Bucket: appConfig.r2Bucket, Key: cloudKey } );
    return presigner.getSignedUrl( client, command, { expiresIn: appConfig.presignExpirySeconds } );
};
