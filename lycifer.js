'use strict';

require('dotenv').config();

const {
    default: makeWASocket,
    useMultiFileAuthState,
    DisconnectReason
} = require('@whiskeysockets/baileys');

const { loadConfig } = require('./lib/configLoader');
const config = loadConfig();

process.env.SESSION_DIR = config.SESSION_DIR;

const logger = require('./lib/logger');
const database = require('./lib/database');
const connection = require('./lib/connection');
const session = require('./lib/session');
const permission = require('./lib/permission');
const { parseCommand } = require('./lib/commandParser');
const { loadCommands } = require('./lib/commandLoader');
const commandHandler = require('./lib/commandHandler');

let sock;
let starting = false;

function getMessageText(message) {
    const msg = message.message || {};

    return (
        msg.conversation ||
        msg.extendedTextMessage?.text ||
        msg.imageMessage?.caption ||
        msg.videoMessage?.caption ||
        msg.documentMessage?.caption ||
        ''
    );
}

async function startBot() {
    if (starting) return;
    starting = true;

    try {
        logger.info('Starting LYCIFER BUGBOT...');

        database.initializeStorage();
        session.ensureSessionDirectory();
        loadCommands();

        const { state, saveCreds } =
            await useMultiFileAuthState(session.getSessionDirectory());

        sock = makeWASocket({
            auth: state,
            logger: require('pino')({ level: 'silent' }),
            browser: ['LYCIFER BUGBOT', 'Chrome', '1.0.0'],
            markOnlineOnConnect: false
        });

        sock.ev.on('creds.update', saveCreds);

        sock.ev.on('connection.update', async (update) => {
            const { connection: state, lastDisconnect, qr } = update;

            if (qr) {
                logger.info('Scan the QR code in your terminal to connect.');
                require('qrcode-terminal').generate(qr, { small: true });
            }

            if (state === 'open') {
                connection.setConnectionState('connected');
                connection.resetReconnectAttempts();
                connection.clearReconnect();
                logger.success('LYCIFER BUGBOT connected to WhatsApp.');
            }

            if (state === 'close') {
                connection.setConnectionState('disconnected');

                const statusCode =
                    lastDisconnect?.error?.output?.statusCode;

                if (statusCode === DisconnectReason.loggedOut) {
                    logger.error('WhatsApp session logged out. Scan a new QR code.');
                    return;
                }

                if (config.AUTO_RECONNECT) {
                    const attempts = connection.getReconnectAttempts();

                    if (attempts >= config.MAX_RECONNECT_ATTEMPTS) {
                        logger.error('Maximum reconnect attempts reached.');
                        return;
                    }

                    logger.warn('Connection closed. Reconnecting...');
                    connection.scheduleReconnect(() => {
                        starting = false;
                        startBot();
                    });
                } else {
                    logger.warn('Automatic reconnect is disabled.');
                }
            }
        });

        sock.ev.on('messages.upsert', async ({ messages, type }) => {
            if (type !== 'notify') return;

            for (const message of messages) {
                try {
                    if (!message.message || message.key.fromMe) continue;

                    const from = message.key.remoteJid;
                    if (!from || from === 'status@broadcast') continue;

                    const text = getMessageText(message);
                    const parsed = parseCommand(text, config.PREFIX);

                    if (!parsed) continue;

                    const command = commandHandler.getCommand(parsed.command);
                    if (!command) continue;

                    const sender = message.key.participant || from;
                    const senderNumber = sender.split('@')[0].split(':')[0];

                    const context = {
                        sock,
                        message,
                        from,
                        sender,
                        senderNumber,
                        args: parsed.args,
                        text: parsed.text,
                        reply: (replyText) =>
                            sock.sendMessage(from, {
                                text: String(replyText)
                            }, { quoted: message })
                    };

                    const access = permission.canExecute(
                        command,
                        context,
                        database.premiumStorage
                    );

                    if (!access.allowed) {
                        await context.reply(`⛔ ${access.reason}`);
                        continue;
                    }

                    if (config.LOG_COMMANDS) {
                        logger.info(`Command: ${config.PREFIX}${parsed.command}`);
                    }

                    await command.execute(context);
                } catch (error) {
                    if (config.LOG_ERRORS) {
                        logger.error('Command execution failed:', error);
                    }
                }
            }
        });

    } catch (error) {
        starting = false;
        logger.error('Bot startup failed:', error);
        throw error;
    }
}

process.on('unhandledRejection', error => {
    logger.error('Unhandled promise rejection:', error);
});

process.on('uncaughtException', error => {
    logger.error('Uncaught exception:', error);
});

startBot().catch(error => {
    logger.error('Unable to start bot:', error);
    process.exitCode = 1;
});
