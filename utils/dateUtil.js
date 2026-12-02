'use strict';
var moment = require( 'moment-timezone' );

module.exports.nowIso = function ()
{
    return moment().toISOString();
};
