
'use strict';

const fs = require('fs');
const path = require('path');

const {
    registerCommand
} = require('./commandHandler');

const COMMANDS_DIR = path.join(__dirname, '..', 'commands');

function loadCommands(directory = COMMANDS_DIR) {
    if (!fs.existsSync(directory)) {
        fs.mkdirSync(directory, {
            recursive: true
        });

        return 0;
    }

    let loaded = 0;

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
                !entry.name.endsWith('.js')
            ) {
                continue;
            }

            try {
                delete require.cache[require.resolve(fullPath)];

                const command = require(fullPath);

                registerCommand(command);

                loaded++;

                console.log(
                    `[COMMAND] Loaded: ${command.name}`
                );
            } catch (error) {
                console.error(
                    `[COMMAND] Failed: ${fullPath}`,
                    error.message
                );
            }
        }
    }

    scan(directory);

    console.log(
        `[LYCIFER BUGBOT] ${loaded} commands loaded.`
    );

    return loaded;
}

module.exports = {
    loadCommands
};
