'use strict';
var db = require( '../database/db' );

function officeRowToObject( row )
{
    return {
        officeId: row.office_id,
        name: row.name,
        code: row.code,
        address: row.address,
        documentStatus: row.document_status,
        hasDocument: row.document_text !== '',
        createdDate: row.created_date,
        updatedDate: row.updated_date
    };
}

module.exports.getAllOffices = function ()
{
    return new Promise( function ( resolve, reject )
    {
        db.get().query( 'SELECT * FROM core.office ORDER BY name', [], function ( err, result )
        {
            if ( err )
            {
                reject( err );
            }
            else
            {
                resolve( result.rows.map( officeRowToObject ) );
            }
        } );
    } );
};

module.exports.getOfficeById = function ( officeId )
{
    return new Promise( function ( resolve, reject )
    {
        db.get().query( 'SELECT * FROM core.office WHERE office_id = $1', [ officeId ], function ( err, result )
        {
            if ( err )
            {
                reject( err );
            }
            else
            {
                resolve( result.rows.length ? officeRowToObject( result.rows[ 0 ] ) : null );
            }
        } );
    } );
};

// The full document text is returned only to the GM / agent routes that need it.
module.exports.getOfficeDocument = function ( officeId )
{
    return new Promise( function ( resolve, reject )
    {
        db.get().query( 'SELECT office_id, document_text, document_status FROM core.office WHERE office_id = $1', [ officeId ], function ( err, result )
        {
            if ( err )
            {
                reject( err );
            }
            else
            {
                resolve( result.rows.length ?
                {
                    officeId: result.rows[ 0 ].office_id,
                    documentText: result.rows[ 0 ].document_text,
                    documentStatus: result.rows[ 0 ].document_status
                } : null );
            }
        } );
    } );
};

module.exports.createOffice = function ( name, code, address )
{
    return new Promise( function ( resolve, reject )
    {
        db.get().query( 'INSERT INTO core.office ( name, code, address ) VALUES ( $1, $2, $3 ) RETURNING *', [ name, code, address ], function ( err, result )
        {
            if ( err )
            {
                reject( err );
            }
            else
            {
                resolve( officeRowToObject( result.rows[ 0 ] ) );
            }
        } );
    } );
};

module.exports.updateOffice = function ( officeId, name, code, address )
{
    return new Promise( function ( resolve, reject )
    {
        db.get().query( 'UPDATE core.office SET name = $2, code = $3, address = $4, updated_date = now() WHERE office_id = $1 RETURNING *', [ officeId, name, code, address ], function ( err, result )
        {
            if ( err )
            {
                reject( err );
            }
            else
            {
                resolve( result.rows.length ? officeRowToObject( result.rows[ 0 ] ) : null );
            }
        } );
    } );
};

module.exports.updateDocument = function ( officeId, documentText, documentStatus )
{
    return new Promise( function ( resolve, reject )
    {
        db.get().query( 'UPDATE core.office SET document_text = $2, document_status = $3, updated_date = now() WHERE office_id = $1', [ officeId, documentText, documentStatus ], function ( err )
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

module.exports.updateDocumentStatus = function ( officeId, documentStatus )
{
    return new Promise( function ( resolve, reject )
    {
        db.get().query( 'UPDATE core.office SET document_status = $2, updated_date = now() WHERE office_id = $1', [ officeId, documentStatus ], function ( err )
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
