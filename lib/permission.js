
'use strict';

const { loadConfig } = require('./configLoader');
const identity = require('./identity');

function getSenderNumber(context) {
    if (!context) return '';

    if (context.senderNumber) {
        return identity.normalizeNumber(context.senderNumber);
    }

    if (context.sender) {
        return identity.getPhoneFromJid(context.sender);
    }

    return '';
}

function isOwner(context) {
    const config = loadConfig();
    const senderNumber = getSenderNumber(context);

    return identity.isSameNumber(
        senderNumber,
        config.OWNER_NUMBER
    );
}

function isVip(context, premiumStorage) {
    const config = loadConfig();

    if (!config.VIP_ENABLED || !premiumStorage) {
        return false;
    }

    const senderNumber = getSenderNumber(context);

    if (!senderNumber) return false;

    const data = premiumStorage.read();

    const records = Array.isArray(data.premium)
        ? data.premium
        : [];

    const now = Date.now();

    return records.some(record => {
        if (!record || typeof record !== 'object') {
            return false;
        }

        const number = identity.normalizeNumber(record.number);

        if (number !== senderNumber) return false;

        if (record.permanent === true) return true;

        return Number(record.expiresAt) > now;
    });
}

function canExecute(command, context, premiumStorage) {
    const config = loadConfig();

    if (!command) {
        return {
            allowed: false,
            reason: 'Command not found.'
        };
    }

    if (isOwner(context)) {
        return {
            allowed: true,
            reason: 'OWNER'
        };
    }

    if (config.MODE === 'private') {
        return {
            allowed: false,
            reason: 'Bot is in private mode.'
        };
    }

    if (command.access === 'owner') {
        return {
            allowed: false,
            reason: 'Owner access required.'
        };
    }

    if (
        command.access === 'vip' &&
        !isVip(context, premiumStorage)
    ) {
        return {
            allowed: false,
            reason: 'VIP access required.'
        };
    }

    return {
        allowed: true,
        reason: 'PUBLIC'
    };
}

module.exports = {
    getSenderNumber,
    isOwner,
    isVip,
    canExecute
};
