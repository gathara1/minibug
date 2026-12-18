
'use strict';

const path = require('path');

const MIME_TYPES = {
    jpg: 'image/jpeg',
    jpeg: 'image/jpeg',
    png: 'image/png',
    gif: 'image/gif',
    webp: 'image/webp',
    mp4: 'video/mp4',
    mov: 'video/quicktime',
    mp3: 'audio/mpeg',
    ogg: 'audio/ogg',
    opus: 'audio/ogg',
    pdf: 'application/pdf',
    txt: 'text/plain',
    zip: 'application/zip'
};

function getExtension(filename) {
    return path.extname(String(filename || ''))
        .replace('.', '')
        .toLowerCase();
}

function getMimeType(filename) {
    const extension = getExtension(filename);
    return MIME_TYPES[extension] || 'application/octet-stream';
}

function isImage(filename) {
    return getMimeType(filename).startsWith('image/');
}

function isVideo(filename) {
    return getMimeType(filename).startsWith('video/');
}

function isAudio(filename) {
    return getMimeType(filename).startsWith('audio/');
}

function isDocument(filename) {
    const mime = getMimeType(filename);

    return mime === 'application/pdf' ||
        mime === 'text/plain' ||
        mime === 'application/zip';
}

function getMediaInfo(filename) {
    return {
        filename: path.basename(String(filename || '')),
        extension: getExtension(filename),
        mimetype: getMimeType(filename),
        image: isImage(filename),
        video: isVideo(filename),
        audio: isAudio(filename),
        document: isDocument(filename)
    };
}

module.exports = {
    getExtension,
    getMimeType,
    isImage,
    isVideo,
    isAudio,
    isDocument,
    getMediaInfo
};
