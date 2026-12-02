'use strict';
var db = require( '../database/db' );

var selectSql = 'SELECT e.*, r.name AS role_name, r.level AS role_level, d.name AS department_name, o.name AS office_name ' +
    'FROM core.employee e JOIN core.role r ON r.role_id = e.role_id ' +
    'JOIN core.office o ON o.office_id = e.office_id ' +
    'LEFT JOIN core.department d ON d.department_id = e.department_id ';

function employeeRowToObject( row )
{
    return {
        employeeId: row.employee_id,
        name: row.name,
        email: row.email,
        phone: row.phone,
        officeId: row.office_id,
        officeName: row.office_name,
        departmentId: row.department_id,
        departmentName: row.department_name,
        roleId: row.role_id,
        role: row.role_name,
        roleLevel: row.role_level,
        isActive: row.is_active,
        createdDate: row.created_date,
        updatedDate: row.updated_date
    };
}
module.exports.getEmployeeAuthByEmail = function ( email )
{
    return new Promise( function ( resolve, reject )
    {
        db.get().query( selectSql + 'WHERE lower(e.email) = lower($1)', [ email ], function ( err, result )
        {
            if ( err )
            {
                reject( err );
            }
            else
            {
                if ( result.rows.length )
                {
                    var employee = employeeRowToObject( result.rows[ 0 ] );
                    employee.passwordHash = result.rows[ 0 ].password_hash;
                    resolve( employee );
                }
                else
                {
                    resolve( null );
                }
            }
        } );
    } );
};

module.exports.getEmployeeById = function ( employeeId )
{
    return new Promise( function ( resolve, reject )
    {
        db.get().query( selectSql + 'WHERE e.employee_id = $1', [ employeeId ], function ( err, result )
        {
            if ( err )
            {
                reject( err );
            }
            else
            {
                resolve( result.rows.length ? employeeRowToObject( result.rows[ 0 ] ) : null );
            }
        } );
    } );
};

// officeId / departmentId null = no filter on that column.
module.exports.getEmployees = function ( officeId, departmentId )
{
    return new Promise( function ( resolve, reject )
    {
        var sql = selectSql + 'WHERE ( $1::integer IS NULL OR e.office_id = $1 ) AND ( $2::integer IS NULL OR e.department_id = $2 ) ORDER BY r.level, e.name';
        db.get().query( sql, [ officeId, departmentId ], function ( err, result )
        {
            if ( err )
            {
                reject( err );
            }
            else
            {
                resolve( result.rows.map( employeeRowToObject ) );
            }
        } );
    } );
};

module.exports.createEmployee = function ( name, email, passwordHash, phone, officeId, departmentId, roleId )
{
    return new Promise( function ( resolve, reject )
    {
        var sql = 'INSERT INTO core.employee ( name, email, password_hash, phone, office_id, department_id, role_id ) VALUES ( $1, $2, $3, $4, $5, $6, $7 ) RETURNING employee_id';
        db.get().query( sql, [ name, email, passwordHash, phone, officeId, departmentId, roleId ], function ( err, result )
        {
            if ( err )
            {
                reject( err );
            }
            else
            {
                resolve( result.rows[ 0 ].employee_id );
            }
        } );
    } );
};

// passwordHash null = keep the current password.
module.exports.updateEmployee = function ( employeeId, name, phone, departmentId, roleId, isActive, passwordHash )
{
    return new Promise( function ( resolve, reject )
    {
        var sql = 'UPDATE core.employee SET name = $2, phone = $3, department_id = $4, role_id = $5, is_active = $6, ' +
            'password_hash = COALESCE( $7, password_hash ), updated_date = now() WHERE employee_id = $1';
        db.get().query( sql, [ employeeId, name, phone, departmentId, roleId, isActive, passwordHash ], function ( err, result )
        {
            if ( err )
            {
                reject( err );
            }
            else
            {
                resolve( result.rowCount > 0 );
            }
        } );
    } );
};
