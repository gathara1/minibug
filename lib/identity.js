
'use strict';

function normalizeNumber(value) {
    if (!value) return '';

    return String(value).replace(/\D/g, '');
}

function getPhoneFromJid(jid) {
    if (!jid || typeof jid !== 'string') return '';

    const [user, server] = jid.split('@');

    // Only accept standard phone-number JIDs.
    if (server !== 's.whatsapp.net') return '';

    return normalizeNumber(user.split(':')[0]);
}

function isSameNumber(first, second) {
    const a = normalizeNumber(first);
    const b = normalizeNumber(second);

    return Boolean(a && b && a === b);
}

function isOwner(sender, ownerNumber) {
    return isSameNumber(sender, ownerNumber);
}

module.exports = {
    normalizeNumber,
    getPhoneFromJid,
    isSameNumber,
    isOwner
};
