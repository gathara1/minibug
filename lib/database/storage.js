
'use strict';

const fs = require('fs');
const path = require('path');

function createStorage(filename, defaultData = {}) {
    const filePath = path.resolve(__dirname, filename);

    function ensureFile() {
        const directory = path.dirname(filePath);

        if (!fs.existsSync(directory)) {
            fs.mkdirSync(directory, { recursive: true });
        }

        if (!fs.existsSync(filePath)) {
            fs.writeFileSync(
                filePath,
                JSON.stringify(defaultData, null, 2),
                'utf8'
            );
        }
    }

    function read() {
        ensureFile();

        try {
            return JSON.parse(
                fs.readFileSync(filePath, 'utf8')
            );
        } catch (error) {
            throw new Error(
                `Unable to read storage file: ${path.basename(filePath)}`
            );
        }
    }

    function write(data) {
        ensureFile();

        const temporaryFile = `${filePath}.tmp`;

        fs.writeFileSync(
            temporaryFile,
            JSON.stringify(data, null, 2),
            { encoding: 'utf8', mode: 0o600 }
        );

        fs.renameSync(temporaryFile, filePath);

        return true;
    }

    return {
        read,
        write,
        filePath
    };
}

module.exports = {
    createStorage
};
