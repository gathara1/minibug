
'use strict';

const baseConfig = require('../setting/config');

function readBoolean(name, fallback) {
    const value = process.env[name];

    if (value === undefined || value === '') {
        return fallback;
    }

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

        SESSION_DIR: process.env.SESSION_DIR || './session',

        AUTO_READ: readBoolean('AUTO_READ', baseConfig.AUTO_READ),
        AUTO_TYPING: readBoolean('AUTO_TYPING', baseConfig.AUTO_TYPING),
        AUTO_RECORDING: readBoolean(
            'AUTO_RECORDING',
            baseConfig.AUTO_RECORDING
        ),

        VIP_ENABLED: readBoolean(
            'VIP_ENABLED',
            baseConfig.VIP_ENABLED
        ),

        LOG_COMMANDS: readBoolean(
            'LOG_COMMANDS',
            baseConfig.LOG_COMMANDS
        ),

        LOG_ERRORS: readBoolean(
            'LOG_ERRORS',
            baseConfig.LOG_ERRORS
        ),

        VIP_DEFAULT_DURATION: Number(
            process.env.VIP_DEFAULT_DURATION ||
            baseConfig.VIP_DEFAULT_DURATION
        )
    };

    const errors = [];

    if (!config.OWNER_NUMBER) {
        errors.push('OWNER_NUMBER is required.');
    } else if (!/^\d{7,15}$/.test(config.OWNER_NUMBER)) {
        errors.push('OWNER_NUMBER must contain 7–15 digits.');
    }

    if (!config.PREFIX || config.PREFIX.length > 3) {
        errors.push('BOT_PREFIX must contain 1–3 characters.');
    }

    if (!['public', 'private'].includes(config.MODE)) {
        errors.push('BOT_MODE must be public or private.');
    }

    if (!Number.isFinite(config.VIP_DEFAULT_DURATION) ||
        config.VIP_DEFAULT_DURATION < 1) {
        errors.push('VIP_DEFAULT_DURATION must be a positive number.');
    }

    try {
        new Intl.DateTimeFormat('en', {
            timeZone: config.TIMEZONE
        });
    } catch {
        errors.push('BOT_TIMEZONE is invalid.');
    }

    if (errors.length) {
        const error = new Error(
            `Configuration errors:\n- ${errors.join('\n- ')}`
        );

        error.name = 'ConfigurationError';
        throw error;
    }

    return Object.freeze(config);
}

module.exports = {
    loadConfig
};
