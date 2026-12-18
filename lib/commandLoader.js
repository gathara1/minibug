'use strict';

const fs = require('fs');
const path = require('path');

const { registerCommand } = require('./commandHandler');

const COMMANDS_DIR = path.join(__dirname, '..', 'commands');

function loadCommands(directory = COMMANDS_DIR) {
    const commandsDirectory = path.resolve(directory);

    if (!fs.existsSync(commandsDirectory)) {
        fs.mkdirSync(commandsDirectory, {
            recursive: true
        });

        console.log('[LYCIFER BUGBOT] Commands directory created.');
        return 0;
    }

    if (!fs.statSync(commandsDirectory).isDirectory()) {
        throw new Error(
            `Commands path is not a directory: ${commandsDirectory}`
        );
    }

    let loaded = 0;
    const failed = [];

    function scan(folder) {
        const entries = fs.readdirSync(folder, {
            withFileTypes: true
        });

        for (const entry of entries) {
            const fullPath = path.join(folder, entry.name);

            if (entry.isDirectory()) {
                scan(fullPath);
                continue;
            }

            if (
                !entry.isFile() ||
                !entry.name.endsWith('.js') ||
                entry.name.startsWith('_')
            ) {
                continue;
            }

            try {
                const resolvedPath = require.resolve(fullPath);

                delete require.cache[resolvedPath];

                const command = require(resolvedPath);

                registerCommand(command);

                loaded++;

                console.log(
                    `[COMMAND] Loaded: ${command.name}`
                );
            } catch (error) {
                failed.push({
                    file: path.relative(commandsDirectory, fullPath),
                    error: error.message
                });

                console.error(
                    `[COMMAND] Failed: ${fullPath}`,
                    error.message
                );
            }
        }
    }

    scan(commandsDirectory);

    console.log(
        `[LYCIFER BUGBOT] ${loaded} commands loaded.`
    );

    if (failed.length > 0) {
        console.error(
            `[LYCIFER BUGBOT] ${failed.length} command(s) failed.`
        );
    }

    return loaded;
}

module.exports = {
    loadCommands
};
