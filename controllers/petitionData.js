'use strict';
var db = require( '../database/db' );

// Upsert: the extraction job may run again after a retry.
module.exports.saveExtraction = function ( petitionId, d )
{
    return new Promise( function ( resolve, reject )
    {
        var sql = 'INSERT INTO silver.petition_data ( petition_id, petitioner_name, petitioner_phone, petitioner_address, petition_date, subject, body_text, language, raw_extraction ) ' +
            'VALUES ( $1, $2, $3, $4, $5, $6, $7, $8, $9::jsonb ) ' +
            'ON CONFLICT ON CONSTRAINT unique_petition_data_petition DO UPDATE SET ' +
            'petitioner_name = EXCLUDED.petitioner_name, petitioner_phone = EXCLUDED.petitioner_phone, petitioner_address = EXCLUDED.petitioner_address, ' +
            'petition_date = EXCLUDED.petition_date, subject = EXCLUDED.subject, body_text = EXCLUDED.body_text, language = EXCLUDED.language, ' +
            'raw_extraction = EXCLUDED.raw_extraction, updated_date = now()';
        var params = [ petitionId, d.petitionerName, d.petitionerPhone, d.petitionerAddress, d.petitionDate, d.subject, d.bodyText, d.language, JSON.stringify( d.raw ||
        {} ) ];
        db.get().query( sql, params, function ( err )
        {
            if ( err )
            {
                reject( err );
            }
            else
            {
                resolve();
            }
        } );
    } );
};

module.exports.getExtraction = function ( petitionId )
{
    return new Promise( function ( resolve, reject )
    {
        db.get().query( 'SELECT * FROM silver.petition_data WHERE petition_id = $1', [ petitionId ], function ( err, result )
        {
            if ( err )
            {
                reject( err );
            }
            else
            {
                if ( result.rows.length )
                {
                    var r = result.rows[ 0 ];
                    resolve(
                    {
                        petitionId: r.petition_id,
                        petitionerName: r.petitioner_name,
                        petitionerPhone: r.petitioner_phone,
                        petitionerAddress: r.petitioner_address,
                        petitionDate: r.petition_date,
                        subject: r.subject,
                        bodyText: r.body_text,
                        language: r.language
                    } );
                }
                else
                {
                    resolve( null );
                }
            }
        } );
    } );
};
