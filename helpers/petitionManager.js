'use strict';
// Petition rules: submit, route override, assign, decide. Used by general/petitionRouter, employee/petitionRouter, agent/petitionRouter.
// Status writes always add a history row, so the employee sees "what happened to this petition".
var data = require( '../constants/data' );
var petitionController = require( '../controllers/petition' );
var petitionHistoryController = require( '../controllers/petitionHistory' );
var petitionRoutingController = require( '../controllers/petitionRouting' );
var petitionAssignmentController = require( '../controllers/petitionAssignment' );
var employeeController = require( '../controllers/employee' );
var queueManager = require( './queueManager' );
var isValidEmail = require( '../utils/generalUtil' ).isValidEmail;
// Stores the bronze row, writes the first history line and queues extraction. Resolves { petitionId }.
module.exports.submitPetition = function ( officeId, cloudKey, contentType, email )
{
    if ( !isValidEmail( email ) )
    {
        return Promise.reject( new Error( 'A valid email is required' ) );
    }
    else if ( data.allowedUploadTypes.indexOf( contentType ) === -1 )
    {
        return Promise.reject( new Error( 'Unsupported file type' ) );
    }
    else
    {
        return petitionController.createPetition( officeId, cloudKey, contentType, email, data.statusId.RECEIVED )
            .then( function ( petitionId )
            {
                return petitionHistoryController.addHistory( petitionId, null, 'RECEIVED', 'Petition received from ' + email )
                    .then( function ()
                    {
                        return queueManager.enqueueExtraction( petitionId ).then( function ()
                        {
                            return {
                                petitionId: petitionId
                            };
                        } );
                    } );
            } );
    }
};

// Who may see a petition: GM = whole office, HEAD / DEPUTY = their department, OFFICER = assigned to them.
// Returns { officeId, departmentId, assignedEmployeeId } filters for the controllers.
module.exports.scopeFor = function ( user )
{
    if ( user.role === data.roles.GM )
    {
        return {
            officeId: user.officeId,
            departmentId: null,
            assignedEmployeeId: null
        };
    }
    else if ( user.role === data.roles.OFFICER )
    {
        return {
            officeId: user.officeId,
            departmentId: user.departmentId,
            assignedEmployeeId: user.id
        };
    }
    else
    {
        return {
            officeId: user.officeId,
            departmentId: user.departmentId,
            assignedEmployeeId: null
        };
    }
};

// Loads a petition only when the user's scope allows it. Resolves the petition or null.
module.exports.getPetitionForUser = function ( user, petitionId )
{
    return petitionController.getPetitionById( petitionId ).then( function ( petition )
    {
        var scope = module.exports.scopeFor( user );
        if ( !petition || petition.officeId !== scope.officeId )
        {
            return null;
        }
        else if ( scope.departmentId && petition.departmentId !== scope.departmentId )
        {
            return null;
        }
        else if ( scope.assignedEmployeeId && petition.assignedEmployeeId !== scope.assignedEmployeeId )
        {
            return null;
        }
        else
        {
            return petition;
        }
    } );
};

// HEAD / DEPUTY / GM assign a petition to an employee of the petition's department.
module.exports.assignPetition = function ( user, petitionId, employeeId )
{
    return module.exports.getPetitionForUser( user, petitionId ).then( function ( petition )
    {
        if ( !petition )
        {
            throw new Error( 'Petition not found' );
        }
        else if ( !petition.departmentId )
        {
            throw new Error( 'Choose a department for this petition first' );
        }
        else
        {
            return employeeController.getEmployeeById( employeeId ).then( function ( employee )
            {
                if ( !employee || !employee.isActive || employee.officeId !== petition.officeId || employee.departmentId !== petition.departmentId )
                {
                    throw new Error( 'Employee must be active and belong to the petition department' );
                }
                else
                {
                    return petitionAssignmentController.assign( petitionId, employeeId, user.id )
                        .then( function ()
                        {
                            return petitionController.updateStatus( petitionId, data.statusId.ASSIGNED );
                        } )
                        .then( function ()
                        {
                            return petitionHistoryController.addHistory( petitionId, user.id, 'ASSIGNED', 'Assigned to ' + employee.name );
                        } );
                }
            } );
        }
    } );
};

// GM / HEAD / DEPUTY correct the AI's department. Clears any previous assignment target check on next assign.
module.exports.reroutePetition = function ( user, petitionId, departmentId )
{
    return module.exports.getPetitionForUser( user, petitionId ).then( function ( petition )
    {
        if ( !petition )
        {
            throw new Error( 'Petition not found' );
        }
        else
        {
            return petitionRoutingController.overrideDepartment( petitionId, departmentId )
                .then( function ()
                {
                    return petitionController.updateStatus( petitionId, data.statusId.ROUTED );
                } )
                .then( function ()
                {
                    return petitionHistoryController.addHistory( petitionId, user.id, 'REROUTED', 'Department changed by ' + user.role );
                } );
        }
    } );
};

// The employee's decision. The AI never calls this: the person always makes the final call.
// RETURN and REJECT need a note, because the petitioner is owed a reason.
module.exports.decide = function ( user, petitionId, action, note )
{
    var targetCode = data.decisionActions[ action ];
    if ( !targetCode )
    {
        return Promise.reject( new Error( 'Unknown action' ) );
    }
    else if ( ( action === 'REJECT' || action === 'RETURN' ) && !note )
    {
        return Promise.reject( new Error( 'A reason is required' ) );
    }
    else
    {
        return module.exports.getPetitionForUser( user, petitionId ).then( function ( petition )
        {
            if ( !petition )
            {
                throw new Error( 'Petition not found' );
            }
            else if ( user.role === data.roles.OFFICER && petition.assignedEmployeeId !== user.id )
            {
                throw new Error( 'Petition is not assigned to you' );
            }
            else
            {
                return petitionController.updateStatus( petitionId, data.statusId[ targetCode ] )
                    .then( function ()
                    {
                        return petitionHistoryController.addHistory( petitionId, user.id, targetCode, note || '' );
                    } );
            }
        } );
    }
};
