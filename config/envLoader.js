'use strict';
// Loads .env into process.env once. Never overrides a variable the environment already sets.
var fs = require( 'fs' );
var path = require( 'path' );

var file = path.join( __dirname, '..', '.env' );
if ( fs.existsSync( file ) )
{
    fs.readFileSync( file, 'utf8' ).split( /\r?\n/ ).forEach( function ( line )
    {
        var trimmed = line.trim();
        if ( !trimmed || trimmed.charAt( 0 ) === '#' )
        {
            // empty or comment line: nothing to load
        }
        else
        {
            var cleaned = trimmed.replace( /^export\s+/, '' );
            var index = cleaned.indexOf( '=' );
            if ( index > 0 )
            {
                var key = cleaned.slice( 0, index ).trim();
                var value = cleaned.slice( index + 1 ).trim().replace( /^['"]|['"]$/g, '' );
                if ( process.env[ key ] === undefined )
                {
                    process.env[ key ] = value;
                }
                else
                {
                    // already set by the environment: keep it
                }
            }
            else
            {
                // not a KEY=value line: skip
            }
        }
    } );
}
else
{
    // no .env file: rely on the real environment
}
