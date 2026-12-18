
'use strict';

const chalk = require('chalk');

const color = {
    red: chalk.red,
    green: chalk.green,
    yellow: chalk.yellow,
    blue: chalk.blue,
    cyan: chalk.cyan,
    magenta: chalk.magenta,
    white: chalk.white,
    gray: chalk.gray,
    bold: chalk.bold,
    italic: chalk.italic,
    success: chalk.green.bold,
    error: chalk.red.bold,
    warning: chalk.yellow.bold,
    info: chalk.cyan.bold,

    banner() {
        console.log(chalk.cyan.bold(`
╔══════════════════════════════════╗
║       𝐋𝐘𝐂𝐈𝐅𝐄𝐑 𝐁𝐔𝐆𝐁𝐎𝐓          ║
║          𝐕𝐄𝐑𝐒𝐈𝐎𝐍 𝟏.𝟎.𝟎          ║
╚══════════════════════════════════╝
        `));
    }
};

module.exports = color;
