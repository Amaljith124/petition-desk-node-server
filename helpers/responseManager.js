'use strict';
var body = function ( result, status, data, message )
{
    var out = {
        result: result,
        status: status
    };
    if ( data !== undefined )
    {
        out.data = data;
    }
    else
    {
        // no data in this answer
    }
    if ( message !== undefined )
    {
        out.message = message;
    }
    else
    {
        // no message in this answer
    }
    return out;
};

module.exports.ResponseForSuccessWithData = function ( req, res, data )
{
    res.status( 200 ).json( body( 'Success', 200, data ) );
};
module.exports.ResponseForSuccessWithMessage = function ( req, res, message )
{
    res.status( 200 ).json( body( 'Success', 200, undefined, message ) );
};
module.exports.ResponseForSuccessWithDataMessage = function ( req, res, data, message )
{
    res.status( 200 ).json( body( 'Success', 200, data, message ) );
};
module.exports.ResponseForFailure = function ( req, res, message )
{
    res.status( 400 ).json( body( 'Failure', 400, undefined, message ) );
};
module.exports.ResponseForFailureWithCode = function ( req, res, message, code )
{
    var b = body( 'Failure', 400, undefined, message );
    b.code = code;
    res.status( 400 ).json( b );
};
module.exports.ResponseForUnauthorized = function ( req, res )
{
    res.status( 401 ).json( body( 'Failure', 401, undefined, 'Unauthorized' ) );
};
module.exports.ResponseForUnauthorizedWithMessage = function ( req, res, message )
{
    res.status( 401 ).json( body( 'Failure', 401, undefined, message ) );
};
module.exports.ResponseForServerError = function ( req, res, error )
{
    res.status( 500 ).json( body( 'Failure', 500, undefined, error && error.message ? error.message : 'Server Error' ) );
};
