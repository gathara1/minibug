
'use strict';

const fs = require('fs');
const path = require('path');

const OWNER_FILE = path.join(
    __dirname,
    'database',
    'owner.json'
);

function loadOwners() {
    if (!fs.existsSync(OWNER_FILE)) {
        fs.mkdirSync(path.dirname(OWNER_FILE), {
            recursive: true
        });

        fs.writeFileSync(
            OWNER_FILE,
            JSON.stringify({
                owners: [],
                updatedAt: null
            }, null, 2)
        );
    }

    const data = JSON.parse(
        fs.readFileSync(OWNER_FILE, 'utf8')
    );

    return Array.isArray(data.owners)
        ? data.owners
        : [];
}

function saveOwners(owners) {
    const temporaryFile = `${OWNER_FILE}.tmp`;

    fs.writeFileSync(
        temporaryFile,
        JSON.stringify({
            owners,
            updatedAt: new Date().toISOString()
        }, null, 2)
    );

    fs.renameSync(temporaryFile, OWNER_FILE);
}

function normalizeNumber(number) {
    return String(number).replace(/\D/g, '');
}

function isOwner(number) {
    const phone = normalizeNumber(number);

    if (!phone) return false;

    return loadOwners().some(
        owner => normalizeNumber(owner.number) === phone
    );
}

function addOwner(number) {
    const phone = normalizeNumber(number);

    if (!phone) {
        throw new Error('Invalid owner number.');
    }

    const owners = loadOwners();

    if (owners.some(
        owner => normalizeNumber(owner.number) === phone
    )) {
        return false;
    }

    owners.push({
        number: phone,
        addedAt: new Date().toISOString()
    });

    saveOwners(owners);

    return true;
}

function removeOwner(number) {
    const phone = normalizeNumber(number);
    const owners = loadOwners();

    const filtered = owners.filter(
        owner => normalizeNumber(owner.number) !== phone
    );

    if (filtered.length === owners.length) {
        return false;
    }

    if (filtered.length === 0) {
        throw new Error('At least one owner must remain.');
    }

    saveOwners(filtered);

    return true;
}

function getOwners() {
    return loadOwners();
}

module.exports = {
    isOwner,
    addOwner,
    removeOwner,
    getOwners
};
