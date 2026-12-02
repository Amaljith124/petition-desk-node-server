'use strict';
var express = require( 'express' );
var router = express.Router();
router.use( '/upload', require( './uploadRouter' ) );
router.use( '/petition', require( './petitionRouter' ) );
router.use( '/office', require( './officeRouter' ) );
router.use( '/chat', require( './chatRouter' ) );
module.exports = router;
