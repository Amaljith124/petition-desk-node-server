'use strict';
var sensitive = [ 'password', 'passwordhash', 'token', 'accesstoken', 'refreshtoken', 'secret', 'authorization', 'embedding' ];

// Replaces sensitive keys with [REDACTED] recursively. Never mutates its input.
// "embedding" is included so vectors never flood the logs.
module.exports.redact = function redact( value )
{
    if ( Array.isArray( value ) )
    {
        return value.map( redact );
    }
    else if ( value && typeof value === 'object' )
    {
        var copy = {};
        Object.keys( value ).forEach( function ( key )
        {
            if ( sensitive.indexOf( key.toLowerCase() ) > -1 )
            {
                copy[ key ] = '[REDACTED]';
            }
            else
            {
                copy[ key ] = redact( value[ key ] );
            }
        } );
        return copy;
    }
    else
    {
        return value;
    }
};
