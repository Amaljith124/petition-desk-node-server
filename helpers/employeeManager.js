'use strict';
// Create / update rules for employees. Used by employee/gmRouter and admin/employeeRouter.
// Rule A1: a role with needs_department = false (GM) must have no department; every other role must have one in the same office.
var employeeController = require( '../controllers/employee' );
var roleController = require( '../controllers/role' );
var departmentController = require( '../controllers/department' );
var hashManager = require( './hashManager' );
var isValidEmail = require( '../utils/generalUtil' ).isValidEmail;

// Resolves { departmentId } cleaned for the role, or throws a readable error.
function resolveDepartment( officeId, roleId, departmentId )
{
    return roleController.getRoleById( roleId ).then( function ( role )
    {
        if ( !role )
        {
            throw new Error( 'Role not found' );
        }
        else if ( !role.needsDepartment )
        {
            return {
                role: role,
                departmentId: null
            };
        }
        else if ( !departmentId )
        {
            throw new Error( 'A department is required for the role ' + role.name );
        }
        else
        {
            return departmentController.getDepartmentById( departmentId ).then( function ( department )
            {
                if ( !department || department.officeId !== officeId )
                {
                    throw new Error( 'Department does not belong to this office' );
                }
                else
                {
                    return {
                        role: role,
                        departmentId: departmentId
                    };
                }
            } );
        }
    } );
}

// actingGmOfficeId: a GM may only create employees in their own office and never a GM. null for admin.
module.exports.createEmployee = function ( input, actingGmOfficeId )
{
    var officeId = actingGmOfficeId || input.officeId;
    if ( !input.name || !isValidEmail( input.email ) || !input.password || input.password.length < 8 || !officeId || !input.roleId )
    {
        return Promise.reject( new Error( 'Name, valid email, password (8+ characters), office and role are required' ) );
    }
    else
    {
        return resolveDepartment( officeId, input.roleId, input.departmentId ).then( function ( resolved )
        {
            if ( actingGmOfficeId && !resolved.role.needsDepartment )
            {
                throw new Error( 'A GM cannot create another GM' );
            }
            else
            {
                return hashManager.hash( input.password ).then( function ( hash )
                {
                    return employeeController.createEmployee( input.name, input.email, hash, input.phone || '', officeId, resolved.departmentId, input.roleId );
                } );
            }
        } );
    }
};

module.exports.updateEmployee = function ( input, actingGmOfficeId )
{
    if ( !input.employeeId || !input.name || !input.roleId )
    {
        return Promise.reject( new Error( 'Employee, name and role are required' ) );
    }
    else
    {
        return employeeController.getEmployeeById( input.employeeId ).then( function ( existing )
        {
            if ( !existing || ( actingGmOfficeId && existing.officeId !== actingGmOfficeId ) )
            {
                throw new Error( 'Employee not found' );
            }
            else
            {
                return resolveDepartment( existing.officeId, input.roleId, input.departmentId ).then( function ( resolved )
                {
                    if ( actingGmOfficeId && !resolved.role.needsDepartment && existing.role !== 'GM' )
                    {
                        throw new Error( 'A GM cannot promote someone to GM' );
                    }
                    else
                    {
                        var hashPromise = input.password ? hashManager.hash( input.password ) : Promise.resolve( null );
                        return hashPromise.then( function ( hash )
                        {
                            return employeeController.updateEmployee( input.employeeId, input.name, input.phone || '', resolved.departmentId, input.roleId, input.isActive !== false, hash );
                        } );
                    }
                } );
            }
        } );
    }
};
