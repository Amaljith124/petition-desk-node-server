'use strict';
var nJwt = require( 'njwt' );
var appConfig = require( '../config/appConfig' );
var response = require( '../helpers/responseManager' );
var data = require( '../constants/data' );

var tokenFreeAPIs = [ '/api/general/', '/api/employee/login', '/api/employee/refresh', '/api/admin/login', '/api/admin/refresh', '/health' ];
var agentAPIs = [ '/api/agent/' ];

function check( url, paths )
{
    return paths.some( function ( p )
    {
        return url.indexOf( p ) === 0;
    } );
}

// Longest matching employee prefix decides the allowed roles.
function allowedEmployeeRoles( url )
{
    var best = '';
    Object.keys( data.employeeRoleAccess ).forEach( function ( prefix )
    {
        if ( url.indexOf( prefix ) === 0 && prefix.length > best.length )
        {
            best = prefix;
        }
        else
        {
            // prefix does not match or a longer one already did
        }
    } );
    return best ? data.employeeRoleAccess[ best ] : [];
}

module.exports = function ( req, res, next )
{
    var url = req.originalUrl;
    var header = req.headers.authorization;

    if ( check( url, tokenFreeAPIs ) )
    {
        next();
    }
    else if ( check( url, agentAPIs ) )
    {
        if ( appConfig.agentSecretKey && header === 'Bearer ' + appConfig.agentSecretKey )
        {
            next();
        }
        else
        {
            response.ResponseForUnauthorizedWithMessage( req, res, 'Invalid Secret' );
        }
    }
    else if ( header && header.indexOf( 'Bearer ' ) === 0 )
    {
        var token = header.slice( 7 );
        nJwt.verify( token, appConfig.accessTokenSecret, function ( err, verified )
        {
            if ( err || verified.body.iss !== appConfig.tokenIssuer )
            {
                response.ResponseForUnauthorizedWithMessage( req, res, 'Invalid Token' );
            }
            else
            {
                var role = verified.body.permissions;
                var allowed = false;
                if ( url.indexOf( '/api/admin/' ) === 0 )
                {
                    allowed = role === data.roles.ADMIN;
                }
                else if ( url.indexOf( '/api/employee/' ) === 0 )
                {
                    allowed = allowedEmployeeRoles( url ).indexOf( role ) > -1;
                }
                else
                {
                    allowed = false;
                }
                if ( allowed )
                {
                    next();
                }
                else
                {
                    response.ResponseForUnauthorizedWithMessage( req, res, 'Not Allowed' );
                }
            }
        } );
    }
    else
    {
        response.ResponseForUnauthorized( req, res );
    }
};
