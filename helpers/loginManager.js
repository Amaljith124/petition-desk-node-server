'use strict';
// Login and token refresh for employees and admin users. Used by employee/loginRouter and admin/loginRouter.
// kind is 'employee' or 'admin'. Wrong email and wrong password give the same message on purpose.
var employeeController = require( '../controllers/employee' );
var adminUserController = require( '../controllers/adminUser' );
var hashManager = require( './hashManager' );
var tokenManager = require( './tokenManager' );
var data = require( '../constants/data' );

function tokensFor( user )
{
    var accessToken = tokenManager.generateAccessToken( user );
    return {
        accessToken: accessToken,
        refreshToken: tokenManager.generateRefreshToken( user, accessToken )
    };
}

module.exports.login = function ( kind, email, password )
{
    var finder = kind === 'admin' ? adminUserController.getAdminAuthByEmail : employeeController.getEmployeeAuthByEmail;
    return finder( email ).then( function ( account )
    {
        if ( !account || !account.isActive )
        {
            throw new Error( 'Invalid email or password' );
        }
        else
        {
            return hashManager.compare( password, account.passwordHash ).then( function ( ok )
            {
                if ( !ok )
                {
                    throw new Error( 'Invalid email or password' );
                }
                else if ( kind === 'admin' )
                {
                    var adminUser = {
                        id: account.adminUserId,
                        role: data.roles.ADMIN
                    };
                    var adminTokens = tokensFor( adminUser );
                    return {
                        accessToken: adminTokens.accessToken,
                        refreshToken: adminTokens.refreshToken,
                        user:
                        {
                            id: account.adminUserId,
                            name: account.name,
                            email: account.email,
                            role: data.roles.ADMIN
                        }
                    };
                }
                else
                {
                    var user = {
                        id: account.employeeId,
                        role: account.role,
                        officeId: account.officeId,
                        departmentId: account.departmentId
                    };
                    var tokens = tokensFor( user );
                    delete account.passwordHash;
                    return {
                        accessToken: tokens.accessToken,
                        refreshToken: tokens.refreshToken,
                        user: account
                    };
                }
            } );
        }
    } );
};

// Issues a new pair when the refresh token matches the old access token. The account is reloaded so a
// deactivated user or changed role cannot keep refreshing.
module.exports.refresh = function ( kind, refreshToken, accessToken )
{
    return new Promise( function ( resolve, reject )
    {
        tokenManager.isRefreshTokenValid( refreshToken, accessToken, function ( err, info )
        {
            if ( err )
            {
                reject( err );
            }
            else if ( kind === 'admin' )
            {
                adminUserController.getAllAdminUsers().then( function ( list )
                {
                    var admin = list.filter( function ( a )
                    {
                        return a.adminUserId === Number( info.id ) && a.isActive;
                    } )[ 0 ];
                    if ( admin )
                    {
                        resolve( tokensFor( { id: admin.adminUserId, role: data.roles.ADMIN } ) );
                    }
                    else
                    {
                        reject( new Error( 'Account not available' ) );
                    }
                } ).catch( function ( error )
                {
                    console.error( '[loginManager.refresh] admin lookup failed', error.message );
                    reject( error );
                } )
            }
            else
            {
                employeeController.getEmployeeById( Number( info.id ) ).then( function ( e )
                {
                    if ( e && e.isActive )
                    {
                        resolve( tokensFor(
                        {
                            id: e.employeeId,
                            role: e.role,
                            officeId: e.officeId,
                            departmentId: e.departmentId
                        } ) );
                    }
                    else
                    {
                        reject( new Error( 'Account not available' ) );
                    }
                } ).catch( function ( error )
                {
                    console.error( '[loginManager.refresh] employee lookup failed', error.message );
                    reject( error );
                } )
            }
        } );
    } );
};
