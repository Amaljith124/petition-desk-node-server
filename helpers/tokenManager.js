'use strict';
var nJwt = require( 'njwt' );
var appConfig = require( '../config/appConfig' );

// user = { id, role, officeId, departmentId }
module.exports.generateAccessToken = function ( user )
{
    var claims = {
        sub: user.id,
        iss: appConfig.tokenIssuer,
        permissions: user.role,
        officeId: user.officeId || null,
        departmentId: user.departmentId || null
    };
    var jwt = nJwt.create( claims, appConfig.accessTokenSecret );
    jwt.setExpiration( new Date().getTime() + appConfig.accessTokenExpiry );
    return jwt.compact();
};

// The refresh token embeds the access token it belongs to.
module.exports.generateRefreshToken = function ( user, accessToken )
{
    var claims = {
        sub: user.id,
        iss: appConfig.tokenIssuer,
        permissions: user.role,
        accessToken: accessToken
    };
    var jwt = nJwt.create( claims, appConfig.refreshTokenSecret );
    jwt.setExpiration( new Date().getTime() + appConfig.refreshTokenExpiry );
    return jwt.compact();
};

// Calls done( null, { id, role } ) when the refresh token is genuine and paired with the given access token.
module.exports.isRefreshTokenValid = function ( refreshToken, accessToken, done )
{
    nJwt.verify( refreshToken, appConfig.refreshTokenSecret, function ( err, verified )
    {
        if ( err || verified.body.iss !== appConfig.tokenIssuer || verified.body.accessToken !== accessToken )
        {
            done( new Error( 'Invalid refresh token' ) );
        }
        else
        {
            done( null, { id: verified.body.sub, role: verified.body.permissions } );
        }
    } );
};

// Reads the (already verified by tokenHandler) access token in the header.
module.exports.getUserInfo = function ( req )
{
    var token = ( req.headers.authorization || '' ).slice( 7 );
    var parts = token.split( '.' );
    var body = JSON.parse( Buffer.from( parts[ 1 ] || 'e30', 'base64' ).toString( 'utf8' ) );
    return {
        id: body.sub,
        role: body.permissions,
        officeId: body.officeId,
        departmentId: body.departmentId
    };
};
