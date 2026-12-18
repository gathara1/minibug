
'use strict';

const fs = require('fs');
const path = require('path');
const crypto = require('crypto');

function getBuffer(input) {
    if (Buffer.isBuffer(input)) {
        return input;
    }

    if (typeof input === 'string') {
        if (input.startsWith('data:')) {
            const base64 = input.split(',')[1];

            if (!base64) {
                throw new Error('Invalid data URL.');
            }

            return Buffer.from(base64, 'base64');
        }

        if (fs.existsSync(input)) {
            return fs.readFileSync(input);
        }

        throw new Error('File path does not exist.');
    }

    throw new TypeError('Unsupported input type.');
}

function getFileExtension(mimetype) {
    const extensions = {
        'image/jpeg': '.jpg',
        'image/png': '.png',
        'image/webp': '.webp',
        'video/mp4': '.mp4',
        'audio/mpeg': '.mp3',
        'audio/ogg': '.ogg',
        'application/pdf': '.pdf'
    };

    return extensions[mimetype] || '.bin';
}

function getMimeType(extension) {
    const types = {
        '.jpg': 'image/jpeg',
        '.jpeg': 'image/jpeg',
        '.png': 'image/png',
        '.webp': 'image/webp',
        '.mp4': 'video/mp4',
        '.mp3': 'audio/mpeg',
        '.ogg': 'audio/ogg',
        '.pdf': 'application/pdf'
    };

    return types[extension.toLowerCase()] ||
        'application/octet-stream';
}

function generateFileName(extension = '.bin') {
    const id = crypto.randomBytes(8).toString('hex');

    return `${id}${extension}`;
}

function saveBuffer(buffer, directory, filename) {
    if (!Buffer.isBuffer(buffer)) {
        throw new TypeError('Expected a Buffer.');
    }

    fs.mkdirSync(directory, {
        recursive: true
    });

    const safeName = path.basename(filename);
    const filePath = path.join(directory, safeName);

    fs.writeFileSync(filePath, buffer);

    return filePath;
}

function getFileSize(buffer) {
    if (!Buffer.isBuffer(buffer)) {
        throw new TypeError('Expected a Buffer.');
    }

    return buffer.length;
}

module.exports = {
    getBuffer,
    getFileExtension,
    getMimeType,
    generateFileName,
    saveBuffer,
    getFileSize
};
