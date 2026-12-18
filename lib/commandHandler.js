
'use strict';

const fs = require('fs');
const path = require('path');
const commandHandler = require('./commandHandler');

const DEFAULT_COMMANDS_DIR = path.resolve(__dirname, '../commands');

/**
 * Find JavaScript command files.
 * Supports nested command folders.
 */
function findCommandFiles(directory, recursive = true) {
    if (!fs.existsSync(directory)) {
        fs.mkdirSync(directory, { recursive: true });
        return [];
    }

    const entries = fs.readdirSync(directory, {
        withFileTypes: true
    });

    const files = [];

    for (const entry of entries) {
        const fullPath = path.join(directory, entry.name);

        if (entry.isDirectory() && recursive) {
            files.push(
                ...findCommandFiles(fullPath, recursive)
            );
            continue;
        }

        if (
            entry.isFile() &&
            entry.name.endsWith('.js') &&
            !entry.name.startsWith('_')
        ) {
            files.push(fullPath);
        }
    }

    return files.sort((a, b) => a.localeCompare(b));
}

/**
 * Normalize supported command module exports.
 *
 * Supported:
 * module.exports = { name, execute }
 *
 * module.exports = [
 *   { name, execute },
 *   { name, execute }
 * ]
 *
 * module.exports = {
 *   commands: [...]
 * }
 */
function normalizeCommands(exported, filePath) {
    let commands = exported;

    if (
        commands &&
        !Array.isArray(commands) &&
        Array.isArray(commands.commands)
    ) {
        commands = commands.commands;
    }

    if (!Array.isArray(commands)) {
        commands = [commands];
    }

    if (commands.length === 0) {
        throw new Error('Command module exports an empty command list.');
    }

    for (const command of commands) {
        if (
            !command ||
            typeof command !== 'object' ||
            typeof command.name !== 'string' ||
            !command.name.trim() ||
            typeof command.execute !== 'function'
        ) {
            throw new Error(
                `Invalid command export in ${path.basename(filePath)}. ` +
                'Each command must have a name and an execute function.'
            );
        }
    }

    return commands;
}

/**
 * Load and register all commands.
 */
function loadCommands(options = {}) {
    const directory = path.resolve(
        options.directory || DEFAULT_COMMANDS_DIR
    );

    const recursive = options.recursive !== false;
    const register = options.register || commandHandler.registerCommand;

    if (typeof register !== 'function') {
        throw new TypeError('Command registration function is invalid.');
    }

    if (!fs.existsSync(directory)) {
        fs.mkdirSync(directory, { recursive: true });
    }

    if (!fs.statSync(directory).isDirectory()) {
        throw new Error(
            `Commands path is not a directory: ${directory}`
        );
    }

    const files = findCommandFiles(directory, recursive);

    const report = {
        directory,
        discovered: files.length,
        loaded: 0,
        commands: [],
        failed: []
    };

    for (const file of files) {
        try {
            // Load the command module.
            const resolvedPath = require.resolve(file);

            // Reload the module if the loader is called again.
            delete require.cache[resolvedPath];

            const exported = require(resolvedPath);
            const commands = normalizeCommands(exported, file);

            // Register every command from this module.
            for (const command of commands) {
                register(command);

                report.commands.push({
                    name: command.name,
                    file: path.relative(directory, file)
                });

                report.loaded++;
            }
        } catch (error) {
            report.failed.push({
                file: path.relative(directory, file),
                error: error.message
            });
        }
    }

    console.log(
        `[LYCIFER] Command files discovered: ${report.discovered}`
    );

    console.log(
        `[LYCIFER] Commands registered: ${report.loaded}`
    );

    if (report.failed.length > 0) {
        console.error(
            `[LYCIFER] Failed command files: ${report.failed.length}`
        );

        for (const failure of report.failed) {
            console.error(
                `- ${failure.file}: ${failure.error}`
            );
        }
    }

    return report;
}

/**
 * Throw an error if any command module failed to load.
 * Call this during startup when all commands must load successfully.
 */
function loadCommandsStrict(options = {}) {
    const report = loadCommands(options);

    if (report.failed.length > 0) {
        const error = new Error(
            `${report.failed.length} command file(s) failed to load.`
        );

        error.name = 'CommandLoaderError';
        error.report = report;

        throw error;
    }

    return report;
}

module.exports = {
    loadCommands,
    loadCommandsStrict,
    findCommandFiles,
    normalizeCommands
};
