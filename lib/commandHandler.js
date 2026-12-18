
'use strict';

const config = require('../setting/config');
const owner = require('./owner');
const premium = require('./premium');

const commands = new Map();

function registerCommand(command) {
    if (!command || !command.name || typeof command.execute !== 'function') {
        throw new Error('Invalid command registration.');
    }

    const name = command.name.toLowerCase();

    if (commands.has(name)) {
        throw new Error(`Command already registered: ${name}`);
    }

    commands.set(name, {
        name,
        aliases: command.aliases || [],
        category: command.category || 'general',
        description: command.description || 'No description.',
        ownerOnly: Boolean(command.ownerOnly),
        premiumOnly: Boolean(command.premiumOnly),
        execute: command.execute
    });
}

function getCommand(name) {
    const search = String(name).toLowerCase();

    for (const command of commands.values()) {
        if (
            command.name === search ||
            command.aliases.some(
                alias => alias.toLowerCase() === search
            )
        ) {
            return command;
        }
    }

    return null;
}

function getCommands() {
    return Array.from(commands.values()).map(
        ({ execute, ...command }) => command
    );
}

async function handleCommand(context) {
    const {
        message,
        sender,
        body,
        reply
    } = context;

    if (!body || !body.startsWith(config.PREFIX)) {
        return false;
    }

    const input = body.slice(config.PREFIX.length).trim();

    if (!input) return false;

    const args = input.split(/\s+/);
    const commandName = args.shift().toLowerCase();

    const command = getCommand(commandName);

    if (!command) {
        return false;
    }

    const isOwner = owner.isOwner(sender);
    const isVIP = premium.isPremium(sender);

    if (command.ownerOnly && !isOwner) {
        await reply('❌ This command is restricted to bot owners.');
        return true;
    }

    if (command.premiumOnly && !isVIP && !isOwner) {
        await reply('⭐ This command requires VIP membership.');
        return true;
    }

    try {
        await command.execute({
            ...context,
            args,
            command: command.name,
            isOwner,
            isVIP
        });

        return true;
    } catch (error) {
        console.error(
            `[LYCIFER BUGBOT] Command error: ${command.name}`,
            error
        );

        if (config.LOG_ERRORS) {
            await reply('⚠️ An error occurred while executing this command.');
        }

        return true;
    }
}

module.exports = {
    registerCommand,
    getCommand,
    getCommands,
    handleCommand
};
