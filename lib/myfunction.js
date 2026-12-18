
'use strict';

const moment = require('moment-timezone');
const config = require('../setting/config');

const sleep = (ms) =>
    new Promise(resolve => setTimeout(resolve, ms));

function getTime() {
    return moment()
        .tz(config.TIMEZONE)
        .format('HH:mm:ss');
}

function getDate() {
    return moment()
        .tz(config.TIMEZONE)
        .format('DD/MM/YYYY');
}

function getDateTime() {
    return moment()
        .tz(config.TIMEZONE)
        .format('DD/MM/YYYY HH:mm:ss');
}

function formatDuration(milliseconds) {
    const totalSeconds = Math.max(
        0,
        Math.floor(milliseconds / 1000)
    );

    const days = Math.floor(totalSeconds / 86400);
    const hours = Math.floor((totalSeconds % 86400) / 3600);
    const minutes = Math.floor((totalSeconds % 3600) / 60);
    const seconds = totalSeconds % 60;

    return [
        days ? `${days}d` : null,
        hours ? `${hours}h` : null,
        minutes ? `${minutes}m` : null,
        `${seconds}s`
    ].filter(Boolean).join(' ');
}

function formatNumber(number) {
    return String(number).replace(/\B(?=(\d{3})+(?!\d))/g, ',');
}

function normalizeNumber(number) {
    return String(number || '').replace(/\D/g, '');
}

function getUptime(startTime) {
    return formatDuration(Date.now() - startTime);
}

function createMessage(title, body) {
    return [
        `╭━━〔 𝐋𝐘𝐂𝐈𝐅𝐄𝐑 𝐁𝐔𝐆𝐁𝐎𝐓 〕━━╮`,
        ``,
        `✦ ${title}`,
        ``,
        body,
        ``,
        `╰━━━━━━━━━━━━━━━━━━━━╯`
    ].join('\n');
}

module.exports = {
    sleep,
    getTime,
    getDate,
    getDateTime,
    formatDuration,
    formatNumber,
    normalizeNumber,
    getUptime,
    createMessage
};
