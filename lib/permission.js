
'use strict';

const config = require('../setting/config');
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
    const senderNumber = getSenderNumber(context);

    return identity.isSameNumber(
        senderNumber,
        config.OWNER_NUMBER
    );
}

function isVip(context, premiumStorage) {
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
        const number = identity.normalizeNumber(record.number);

        if (number !== senderNumber) return false;

        if (record.expiresAt === 'permanent') return true;

        return Number(record.expiresAt) > now;
    });
}

function canExecute(command, context, premiumStorage) {
    if (!command) {
        return {
            allowed: false,
            reason: 'Command not found.'
        };
    }

    const owner = isOwner(context);

    if (owner) {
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

    if (command.access === 'vip') {
        if (!isVip(context, premiumStorage)) {
            return {
                allowed: false,
                reason: 'VIP access required.'
            };
        }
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
