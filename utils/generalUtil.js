'use strict';

// Turns a request value into a positive integer id, or null when it is not one.
module.exports.toId = function ( value )
{
    var number = parseInt( value, 10 );
    if ( isNaN( number ) || number <= 0 )
    {
        return null;
    }
    else
    {
        return number;
    }
};

// Builds a pgvector literal such as [0.1,0.2] from an array of numbers.
module.exports.toVectorLiteral = function ( numbers )
{
    return '[' + numbers.join( ',' ) + ']';
};

module.exports.isValidEmail = function ( value )
{
    return typeof value === 'string' && /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test( value );
};
