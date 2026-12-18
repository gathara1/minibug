
'use strict';

// ============================================
// LYCIFER BUGBOT - MAIN STARTUP
// ============================================

require('dotenv').config();

const pino = require('pino');
const qrcode = require('qrcode');

const {
    default: makeWASocket,
    DisconnectReason
} = require('@whiskeysockets/baileys');

// ============================================
// PROJECT MODULES
// ============================================

const { loadConfig } = require('./lib/configLoader');
const connection = require('./lib/connection');
const database = require('./lib/database');

const {
    usePostgresAuthState,
    clearPostgresAuthState
} = require('./lib/database/authState');

const commandLoader = require('./lib/commandLoader');
const commandHandler = require('./lib/commandHandler');
const commandParser = require('./lib/commandParser');
const permission = require('./lib/permission');
const logger = require('./lib/logger');
const errorHandler = require('./lib/errorHandler');
const { createBrandedSocket } = require('./lib/branding');

// ============================================
// CONFIGURATION
// ============================================

const config = loadConfig();

const baileysLogger = pino({
    level: 'silent'
});

let sock = null;
let isStarting = false;
let isShuttingDown = false;

// ============================================
// MESSAGE UTILITIES
// ============================================

function unwrapMessage(message) {
    if (!message) return {};

    const wrappers = [
        'ephemeralMessage',
        'viewOnceMessage',
        'viewOnceMessageV2',
        'viewOnceMessageV2Extension',
        'documentWithCaptionMessage'
    ];

    for (const wrapper of wrappers) {
        if (message[wrapper]?.message) {
            return unwrapMessage(message[wrapper].message);
        }
    }

    return message;
}

function getMessageText(message) {
    const content = unwrapMessage(message?.message);

    if (!content) return '';

    return (
        content.conversation ||
        content.extendedTextMessage?.text ||
        content.imageMessage?.caption ||
        content.videoMessage?.caption ||
        content.documentMessage?.caption ||
        content.buttonsResponseMessage?.selectedButtonId ||
        content.listResponseMessage?.singleSelectReply?.selectedRowId ||
        content.templateButtonReplyMessage?.selectedId ||
        content.interactiveResponseMessage?.body?.text ||
        ''
    ).trim();
}

// ============================================
// COMMAND EXECUTION
// ============================================

async function handleMessage(message) {
    try {
        if (!message || !message.message || message.key?.fromMe) {
            return;
        }

        const from = message.key?.remoteJid;

        if (!from || from === 'status@broadcast') {
            return;
        }

        if (!sock) return;

        const isGroup = from.endsWith('@g.us');

        const sender = isGroup
            ? message.key.participant
            : from;

        const senderNumber = sender
            ? sender.split('@')[0].split(':')[0].replace(/\D/g, '')
            : '';

        // Automatically mark messages as read.
        if (config.AUTO_READ) {
            await sock.readMessages([message.key]).catch(() => {});
        }

        const body = getMessageText(message);

        if (!body) return;

        // Parse command.
        const parsed = commandParser.parseCommand(
            body,
            config.PREFIX
        );

        if (!parsed) return;

        const command = commandHandler.getCommand(parsed.command);

        if (!command) return;

        // Permission context.
        const permissionContext = {
            sender,
            senderNumber,
            from,
            isGroup
        };

        // PostgreSQL VIP permission check.
        const access = await permission.canExecute(
            command,
            permissionContext
        );

        if (!access.allowed) {
            await sock.sendMessage(from, {
                text: `⛔ ${access.reason}`
            }, {
                quoted: message
            });

            return;
        }

        if (config.LOG_COMMANDS) {
            logger.info(
                `Command: ${config.PREFIX}${parsed.command}`,
                `Sender: ${senderNumber || sender}`
            );
        }

        // Presence indicators.
        if (config.AUTO_TYPING) {
            await sock.sendPresenceUpdate('composing', from)
                .catch(() => {});
        } else if (config.AUTO_RECORDING) {
            await sock.sendPresenceUpdate('recording', from)
                .catch(() => {});
        }

        // Branded reply helper.
        const reply = async (text) => {
            return sock.sendMessage(from, {
                text: String(text)
            }, {
                quoted: message
            });
        };

        // Command context.
        // Commands receive the branded socket automatically.
        const context = {
            sock,
            message,
            from,
            sender,
            senderNumber,
            isGroup,
            pushName: message.pushName || 'User',
            command: parsed.command,
            args: parsed.args,
            text: parsed.text,
            reply
        };

        try {
            if (config.REPLY_DELAY > 0) {
                await new Promise(resolve =>
                    setTimeout(resolve, config.REPLY_DELAY)
                );
            }

            await command.execute(context);

        } catch (error) {
            errorHandler.handleError(
                error,
                `COMMAND:${command.name}`
            );

            if (config.LOG_ERRORS) {
                await reply(
                    '❌ An error occurred while executing this command.'
                ).catch(() => {});
            }

        } finally {
            if (config.AUTO_TYPING || config.AUTO_RECORDING) {
                await sock.sendPresenceUpdate('paused', from)
                    .catch(() => {});
            }
        }

    } catch (error) {
        errorHandler.handleError(error, 'MESSAGE_HANDLER');
    }
}

// ============================================
// WHATSAPP CONNECTION
// ============================================

async function connectWhatsApp() {
    if (isStarting || isShuttingDown) return;

    isStarting = true;

    try {
        logger.info('Preparing WhatsApp connection...');

        // Load WhatsApp authentication from PostgreSQL.
        const {
            state,
            saveCreds
        } = await usePostgresAuthState();

        // Create the original WhatsApp socket.
        const rawSock = makeWASocket({
            auth: state,
            logger: baileysLogger,
            browser: ['LYCIFER BUGBOT', 'Chrome', '1.0.0'],
            printQRInTerminal: false,
            markOnlineOnConnect: true,
            syncFullHistory: false
        });

        // Apply automatic LYCIFER branding.
        sock = createBrandedSocket(rawSock, {
            botName: config.BOT_NAME
        });

        logger.success('LYCIFER branding system activated.');
        logger.success('PostgreSQL WhatsApp session storage activated.');

        // Save authentication credentials in PostgreSQL.
        rawSock.ev.on('creds.update', async () => {
            try {
                await saveCreds();
            } catch (error) {
                errorHandler.handleError(error, 'AUTH_SAVE');
            }
        });

        // Incoming messages.
        rawSock.ev.on('messages.upsert', async ({ messages, type }) => {
            if (type !== 'notify') return;

            for (const message of messages) {
                await handleMessage(message);
            }
        });

        // Connection status.
        rawSock.ev.on('connection.update', async (update) => {
            const {
                connection: state,
                lastDisconnect,
                qr
            } = update;

            if (qr) {
                logger.info('Scan the QR code below to connect.');

                try {
                    const terminalQR = await qrcode.toString(qr, {
                        type: 'terminal',
                        small: true
                    });

                    console.log(terminalQR);

                } catch (error) {
                    errorHandler.handleError(error, 'QR_GENERATION');
                }
            }

            if (state === 'connecting') {
                connection.setConnectionState('connecting');
                logger.info('Connecting to WhatsApp...');
            }

            if (state === 'open') {
                connection.setConnectionState('connected');
                connection.clearReconnect();
                connection.resetReconnectAttempts();

                logger.success('WhatsApp connected successfully.');
                logger.success(`${config.BOT_NAME} is now online.`);
                logger.success('LYCIFER branding is active.');
                logger.info('WhatsApp authentication is stored in PostgreSQL.');
                logger.info(`Prefix: ${config.PREFIX}`);
                logger.info(`Mode: ${config.MODE}`);
                logger.info(`Owner: ${config.OWNER_NUMBER}`);
            }

            if (state === 'close') {
                connection.setConnectionState('disconnected');

                const statusCode =
                    lastDisconnect?.error?.output?.statusCode;

                const loggedOut =
                    statusCode === DisconnectReason.loggedOut;

                logger.warn(
                    'WhatsApp connection closed.',
                    `Status: ${statusCode || 'Unknown'}`
                );

                sock = null;

                // Clear old authentication after a confirmed logout.
                if (loggedOut) {
                    try {
                        await clearPostgresAuthState();

                        logger.success(
                            'Old WhatsApp authentication cleared from PostgreSQL.'
                        );

                    } catch (error) {
                        errorHandler.handleError(
                            error,
                            'AUTH_CLEANUP'
                        );
                    }

                    logger.error(
                        'WhatsApp session logged out. A new QR scan is required.'
                    );

                    return;
                }

                if (isShuttingDown) {
                    return;
                }

                if (!config.AUTO_RECONNECT) {
                    logger.warn('Automatic reconnection is disabled.');
                    return;
                }

                if (
                    connection.getReconnectAttempts() >=
                    config.MAX_RECONNECT_ATTEMPTS
                ) {
                    logger.error('Maximum reconnection attempts reached.');
                    return;
                }

                const delay = connection.scheduleReconnect(() => {
                    connectWhatsApp().catch(error => {
                        errorHandler.handleError(error, 'RECONNECT');
                    });
                });

                if (delay) {
                    logger.warn(
                        `Reconnecting in ${Math.ceil(delay / 1000)} seconds...`
                    );
                }
            }
        });

    } catch (error) {
        connection.setConnectionState('disconnected');

        errorHandler.handleError(error, 'WHATSAPP_STARTUP');

        if (
            !isShuttingDown &&
            config.AUTO_RECONNECT &&
            connection.getReconnectAttempts() <
                config.MAX_RECONNECT_ATTEMPTS
        ) {
            connection.scheduleReconnect(() => {
                connectWhatsApp().catch(err => {
                    errorHandler.handleError(err, 'RECONNECT');
                });
            });
        }

    } finally {
        isStarting = false;
    }
}

// ============================================
// INITIALIZE BOT
// ============================================

async function startBot() {
    try {
        logger.info('Initializing LYCIFER BUGBOT...');

        // Initialize PostgreSQL database and migrate legacy data.
        await database.initializeStorage();

        logger.success('PostgreSQL database initialized.');

        // Load commands.
        const loaded = commandLoader.loadCommands();

        logger.success(`${loaded} command(s) loaded.`);

        // Start WhatsApp.
        await connectWhatsApp();

    } catch (error) {
        errorHandler.handleError(error, 'BOT_INITIALIZATION');
        process.exitCode = 1;

        await database.close().catch(closeError => {
            errorHandler.handleError(closeError, 'DATABASE_SHUTDOWN');
        });
    }
}

// ============================================
// SHUTDOWN
// ============================================

async function shutdown(signal) {
    if (isShuttingDown) return;

    isShuttingDown = true;

    logger.warn(`Received ${signal}. Shutting down...`);

    connection.clearReconnect();
    connection.setConnectionState('disconnected');

    try {
        if (sock?.ws) {
            sock.ws.close();
        }
    } catch (error) {
        errorHandler.handleError(error, 'SHUTDOWN');
    }

    try {
        await database.close();
        logger.success('PostgreSQL connection closed.');
    } catch (error) {
        errorHandler.handleError(error, 'DATABASE_SHUTDOWN');
    }

    logger.success('LYCIFER BUGBOT stopped.');
    process.exit(0);
}

// ============================================
// PROCESS EVENTS
// ============================================

process.on('SIGINT', () => shutdown('SIGINT'));
process.on('SIGTERM', () => shutdown('SIGTERM'));

process.on('unhandledRejection', error => {
    errorHandler.handleError(error, 'UNHANDLED_REJECTION');
});

process.on('uncaughtException', error => {
    errorHandler.handleError(error, 'UNCAUGHT_EXCEPTION');
});

// ============================================
// START
// ============================================

startBot();
