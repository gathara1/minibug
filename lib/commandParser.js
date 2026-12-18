
'use strict';

function parseCommand(text, prefix = '.') {
    if (typeof text !== 'string' || !text.trim()) {
        return null;
    }

    if (typeof prefix !== 'string' || !prefix) {
        return null;
    }

    const input = text.trim();

    if (!input.startsWith(prefix)) {
        return null;
    }

    const body = input.slice(prefix.length).trim();

    if (!body) return null;

    const tokens = [];
    const regex = /"([^"]*)"|'([^']*)'|(\S+)/g;

    let match;

    while ((match = regex.exec(body)) !== null) {
        tokens.push(
            match[1] !== undefined
                ? match[1]
                : match[2] !== undefined
                    ? match[2]
                    : match[3]
        );
    }

    if (!tokens.length) return null;

    const command = tokens.shift().toLowerCase();

    return {
        command,
        args: tokens,
        text: tokens.join(' '),
        original: input,
        prefix
    };
}

function hasPrefix(text, prefix = '.') {
    return typeof text === 'string' &&
        text.trimStart().startsWith(prefix);
}

module.exports = {
    parseCommand,
    hasPrefix
};
