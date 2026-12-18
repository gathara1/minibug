
'use strict';

const baseConfig = require('../setting/config');

function readBoolean(name, fallback) {
    const value = process.env[name];

    if (value === undefined || value === '') return fallback;

    return ['true', '1', 'yes', 'on'].includes(
        String(value).toLowerCase()
    );
}

function loadConfig() {
    const config = {
        ...baseConfig,
        BOT_NAME: process.env.BOT_NAME || baseConfig.BOT_NAME,
        PREFIX: process.env.BOT_PREFIX || baseConfig.PREFIX,
        MODE: process.env.BOT_MODE || baseConfig.MODE,
        TIMEZONE: process.env.BOT_TIMEZONE || baseConfig.TIMEZONE,
        OWNER_NUMBER: String(
            process.env.OWNER_NUMBER || baseConfig.OWNER_NUMBER || ''
        ).replace(/\D/g, ''),
        AUTO_READ: readBoolean('AUTO_READ', baseConfig.AUTO_READ),
        AUTO_TYPING: readBoolean('AUTO_TYPING', baseConfig.AUTO_TYPING),
        AUTO_RECORDING: readBoolean('AUTO_RECORDING', baseConfig.AUTO_RECORDING),
        VIP_ENABLED: readBoolean('VIP_ENABLED', baseConfig.VIP_ENABLED),
        LOG_COMMANDS: readBoolean('LOG_COMMANDS', baseConfig.LOG_COMMANDS),
        LOG_ERRORS: readBoolean('LOG_ERRORS', baseConfig.LOG_ERRORS)
    };

    if (!/^\d{7,15}$/.test(config.OWNER_NUMBER)) {
        throw new Error('Invalid OWNER_NUMBER configuration.');
    }

    if (!['public', 'private'].includes(config.MODE)) {
        throw new Error('Invalid BOT_MODE configuration.');
    }

    return Object.freeze(config);
}

module.exports = { loadConfig };
