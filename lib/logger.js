
'use strict';

const chalk = require('chalk');

const timestamp = () =>
    new Date().toLocaleString('en-KE', {
        timeZone: 'Africa/Nairobi',
        hour12: false
    });

function log(level, message, details = '') {
    const styles = {
        INFO: chalk.cyan.bold,
        SUCCESS: chalk.green.bold,
        WARN: chalk.yellow.bold,
        ERROR: chalk.red.bold,
        SYSTEM: chalk.magenta.bold
    };

    const style = styles[level] || chalk.white.bold;

    console.log(
        `${chalk.gray(`[${timestamp()}]`)} ${style(`[${level}]`)} ${message}`,
        details || ''
    );
}

module.exports = {
    info: (message, details) => log('INFO', message, details),
    success: (message, details) => log('SUCCESS', message, details),
    warn: (message, details) => log('WARN', message, details),
    error: (message, details) => log('ERROR', message, details),
    system: (message, details) => log('SYSTEM', message, details)
};
