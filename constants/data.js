'use strict';
// Statuses. Mirrors core.status rows and the React site's src/constants/data.js statusCodes.
module.exports.statusId = {
    RECEIVED: 1,
    EXTRACTING: 2,
    EXTRACTION_FAILED: 3,
    ROUTED: 4,
    ASSIGNED: 5,
    IN_PROGRESS: 6,
    RETURNED: 7,
    RESOLVED: 8,
    REJECTED: 9
};

// Roles. Mirrors React src/constants/data.js roles. ADMIN is the separate admin_user table.
module.exports.roles = {
    ADMIN: 'ADMIN',
    GM: 'GM',
    HEAD: 'HEAD',
    DEPUTY: 'DEPUTY',
    OFFICER: 'OFFICER'
};

// Who may call which employee-route prefix (checked in tokenHandler).
module.exports.employeeRoleAccess = {
    '/api/employee/gm/': [ 'GM' ],
    '/api/employee/team/': [ 'GM', 'HEAD', 'DEPUTY' ],
    '/api/employee/': [ 'GM', 'HEAD', 'DEPUTY', 'OFFICER' ]
};

// Employee decisions on a petition and the status each one leads to.
module.exports.decisionActions = {
    START: 'IN_PROGRESS',
    RESOLVE: 'RESOLVED',
    REJECT: 'REJECTED',
    RETURN: 'RETURNED'
};

module.exports.queueNames = {
    extractPetition: 'extract-petition',
    embedOfficeDocument: 'embed-office-document'
};
module.exports.documentStatus = {
    NONE: 'NONE',
    QUEUED: 'QUEUED',
    READY: 'READY',
    FAILED: 'FAILED'
};
module.exports.allowedUploadTypes = [ 'image/jpeg', 'image/png', 'image/webp' ];
module.exports.urgencies = [ 'LOW', 'NORMAL', 'HIGH', 'URGENT' ];
// Below this confidence a routed petition is flagged for manual review. Mirrors FastAPI constants/data.py.
module.exports.manualReviewConfidence = 0.6;
