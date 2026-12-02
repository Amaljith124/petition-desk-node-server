'use strict';
var express = require( 'express' );
var router = express.Router();
router.use( '/', require( './loginRouter' ) );
router.use( '/petition', require( './petitionRouter' ) );
router.use( '/team', require( './teamRouter' ) );
router.use( '/gm', require( './gmRouter' ) );
module.exports = router;
