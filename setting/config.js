
'use strict';

const config = {
    // Bot identity
    BOT_NAME: 'LYCIFER BUGBOT',
    VERSION: '1.0.0',
    DEVELOPER: 'LYCIFER',

    // WhatsApp settings
    PREFIX: '.',
    OWNER_NAME: 'LYCIFER',
    OWNER_NUMBER: process.env.OWNER_NUMBER || '',

    // Bot appearance
    MODE: 'public',
    AUTO_READ: false,
    AUTO_TYPING: false,
    AUTO_RECORDING: false,

    // Regional settings
    TIMEZONE: 'Africa/Nairobi',
    LANGUAGE: 'en',

    // VIP settings
    VIP_ENABLED: true,
    VIP_DEFAULT_DURATION: 30,

    // Logging
    LOG_COMMANDS: true,
    LOG_ERRORS: true
};

module.exports = config;
