'use strict';
var db = require( '../database/db' );
var toVectorLiteral = require( '../utils/generalUtil' ).toVectorLiteral;

// Replaces every section of an office in one transaction so a half-written document is never searchable.
// sections = [ { sectionIndex, content, embedding: number[] } ]
module.exports.replaceForOffice = function ( officeId, sections )
{
    return db.get().connect().then( function ( client )
    {
        return client.query( 'BEGIN' )
            .then( function ()
            {
                return client.query( 'DELETE FROM rag.doc_embeddings WHERE office_id = $1', [ officeId ] );
            } )
            .then( function ()
            {
                return sections.reduce( function ( chain, s )
                {
                    return chain.then( function ()
                    {
                        return client.query( 'INSERT INTO rag.doc_embeddings ( office_id, section_index, content, embedding ) VALUES ( $1, $2, $3, $4::vector )', [ officeId, s.sectionIndex, s.content, toVectorLiteral( s.embedding ) ] );
                    } );
                }, Promise.resolve() );
            } )
            .then( function ()
            {
                return client.query( 'COMMIT' );
            } )
            .then( function ()
            {
                client.release();
                return sections.length;
            } )
            .catch( function ( error )
            {
                console.error( '[docEmbedding.replaceForOffice] failed, rolling back',
                {
                    officeId: officeId,
                    error: error.message
                } );
                return client.query( 'ROLLBACK' )
                    .then( function ()
                    {
                        client.release();
                        throw error;
                    } )
                    .catch( function ()
                    {
                        client.release();
                        throw error;
                    } );
            } );
    } );
};
