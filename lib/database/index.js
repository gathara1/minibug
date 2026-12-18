
'use strict';

const path = require('path');
const { createStorage } = require('./storage');

const ownerStorage = createStorage('owner.json', {
    owners: [],
    updatedAt: null
});

const premiumStorage = createStorage('premium.json', {
    premium: [],
    updatedAt: null
});

function initializeStorage() {
    ownerStorage.read();
    premiumStorage.read();

    return {
        owners: path.basename(ownerStorage.filePath),
        premium: path.basename(premiumStorage.filePath)
    };
}

module.exports = {
    ownerStorage,
    premiumStorage,
    initializeStorage
};
