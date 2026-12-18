
'use strict';

const logger = require('./logger');

function getErrorMessage(error) {
    if (error instanceof Error) {
        return error.message;
    }

    return String(error || 'Unknown error');
}

function handleError(error, context = 'GENERAL') {
    const message = getErrorMessage(error);

    logger.error(`[${context}] ${message}`);

    return {
        success: false,
        error: message,
        context
    };
}

function handleAsyncError(context = 'ASYNC') {
    return error => handleError(error, context);
}

async function safeExecute(callback, context = 'TASK') {
    try {
        return await callback();
    } catch (error) {
        handleError(error, context);
        return null;
    }
}

module.exports = {
    handleError,
    handleAsyncError,
    safeExecute
};
