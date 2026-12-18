
'use strict';

const commands = new Map();
const aliases = new Map();

const ACCESS_LEVELS = ['public', 'vip', 'owner'];

function registerCommand(command) {
    if (!command || typeof command !== 'object') {
        throw new TypeError('Command must be an object.');
    }

    const {
        name,
        aliases: commandAliases = [],
        category = 'general',
        description = 'No description available.',
        access = 'public',
        execute
    } = command;

    if (!name || typeof name !== 'string') {
        throw new Error('Command name is required.');
    }

    if (typeof execute !== 'function') {
        throw new Error(`Command ${name} requires an execute function.`);
    }

    const normalizedName = name.toLowerCase().trim();

    if (!/^[a-z0-9_-]+$/.test(normalizedName)) {
        throw new Error(`Invalid command name: ${name}`);
    }

    if (!ACCESS_LEVELS.includes(access)) {
        throw new Error(`Invalid access level: ${access}`);
    }

    if (commands.has(normalizedName) || aliases.has(normalizedName)) {
        throw new Error(`Duplicate command: ${normalizedName}`);
    }

    const normalizedAliases = commandAliases.map(alias =>
        String(alias).toLowerCase().trim()
    );

    for (const alias of normalizedAliases) {
        if (!/^[a-z0-9_-]+$/.test(alias)) {
            throw new Error(`Invalid alias: ${alias}`);
        }

        if (
            commands.has(alias) ||
            aliases.has(alias) ||
            alias === normalizedName
        ) {
            throw new Error(`Duplicate alias: ${alias}`);
        }
    }

    const entry = Object.freeze({
        name: normalizedName,
        aliases: Object.freeze(normalizedAliases),
        category: String(category).toLowerCase(),
        description: String(description),
        access,
        execute
    });

    commands.set(normalizedName, entry);

    for (const alias of normalizedAliases) {
        aliases.set(alias, normalizedName);
    }

    return entry;
}

function getCommand(name) {
    if (!name) return null;

    const normalized = String(name).toLowerCase().trim();

    const commandName = aliases.get(normalized) || normalized;

    return commands.get(commandName) || null;
}

function getAllCommands() {
    return [...commands.values()];
}

function getCommandsByCategory(category) {
    const normalized = String(category).toLowerCase();

    return getAllCommands().filter(
        command => command.category === normalized
    );
}

function getCommandsByAccess(access) {
    return getAllCommands().filter(
        command => command.access === access
    );
}

function unregisterCommand(name) {
    const command = getCommand(name);

    if (!command) return false;

    commands.delete(command.name);

    for (const alias of command.aliases) {
        aliases.delete(alias);
    }

    return true;
}

function clearCommands() {
    commands.clear();
    aliases.clear();
}

module.exports = {
    registerCommand,
    getCommand,
    getAllCommands,
    getCommandsByCategory,
    getCommandsByAccess,
    unregisterCommand,
    clearCommands,
    ACCESS_LEVELS
};
