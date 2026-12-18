
'use strict';

const { loadConfig } = require('./configLoader');
const identity = require('./identity');
const premium = require('./premium');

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

async function isVip(context) {
    const config = loadConfig();

    if (!config.VIP_ENABLED) {
        return false;
    }

    const senderNumber = getSenderNumber(context);

    if (!senderNumber) {
        return false;
    }

    return premium.isPremium(senderNumber);
}

async function canExecute(command, context) {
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

    if (command.access === 'vip' && !(await isVip(context))) {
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
