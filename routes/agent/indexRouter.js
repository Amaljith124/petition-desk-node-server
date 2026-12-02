'use strict';
var express = require( 'express' );
var router = express.Router();
router.use( '/petition', require( './petitionRouter' ) );
router.use( '/session', require( './sessionRouter' ) );
router.use( '/office', require( './officeRouter' ) );
module.exports = router;
