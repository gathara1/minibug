
'use strict';

module.exports = {
    // Bot identity
    BOT_NAME: 'LYCIFER BUGBOT',
    OWNER_NAME: 'LYCIFER',
    VERSION: '1.0.0',

    // Command settings
    PREFIX: '.',

    // Bot operating mode: public or private
    MODE: 'public',

    // Owner WhatsApp number (international format, digits only)
    OWNER_NUMBER: process.env.OWNER_NUMBER || '',

    // Time settings
    TIMEZONE: 'Africa/Nairobi',

    // Automatic features
    AUTO_READ: false,
    AUTO_TYPING: true,
    AUTO_RECORDING: false,

    // Premium settings
    VIP_ENABLED: true,

    // Logging
    LOG_COMMANDS: true,
    LOG_ERRORS: true,

    // Message settings
    REPLY_DELAY: 1000,

    // Connection settings
    AUTO_RECONNECT: true,
    MAX_RECONNECT_ATTEMPTS: 10
};
