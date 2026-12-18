
'use strict';

const fs = require('fs');
const path = require('path');

const SESSION_DIR = path.resolve(
    process.env.SESSION_DIR || './session'
);

function ensureSessionDirectory() {
    if (!fs.existsSync(SESSION_DIR)) {
        fs.mkdirSync(SESSION_DIR, {
            recursive: true,
            mode: 0o700
        });
    }

    return SESSION_DIR;
}

function getSessionDirectory() {
    return SESSION_DIR;
}

function sessionExists() {
    if (!fs.existsSync(SESSION_DIR)) return false;

    return fs.readdirSync(SESSION_DIR).some(file =>
        file.endsWith('.json')
    );
}

function getSessionStatus() {
    return {
        directory: SESSION_DIR,
        exists: fs.existsSync(SESSION_DIR),
        authenticated: sessionExists()
    };
}

module.exports = {
    ensureSessionDirectory,
    getSessionDirectory,
    sessionExists,
    getSessionStatus
};
