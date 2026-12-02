'use strict';
var bcrypt = require( 'bcryptjs' );

module.exports.hash = function ( plain )
{
    return bcrypt.hash( plain, 10 );
};

module.exports.compare = function ( plain, hash )
{
    return bcrypt.compare( plain, hash );
};
