
'use strict';

const database = require('./database');
const identity = require('./identity');

function isActive(member) {
    if (!member) return false;
    if (member.permanent === true) return true;

    return Number(member.expiresAt) > Date.now();
}

async function loadPremium() {
    return database.getPremiumRecords();
}

async function addPremium(number, days = 30, permanent = false) {
    const phone = identity.normalizeNumber(number);

    if (!phone) {
        throw new Error('A valid phone number is required.');
    }

    const members = await loadPremium();

    const existing = members.find(
        member => identity.normalizeNumber(member.number) === phone
    ) || null;

    const now = Date.now();
    let expiresAt = null;

    if (!permanent) {
        const duration = Number(days);

        if (!Number.isInteger(duration) || duration < 1) {
            throw new Error('VIP duration must be at least one day.');
        }

        const baseTime = existing && isActive(existing)
            ? Number(existing.expiresAt)
            : now;

        expiresAt = baseTime + duration * 86400000;
    }

    const member = {
        number: phone,
        permanent: Boolean(permanent),
        addedAt: existing?.addedAt || now,
        expiresAt,
        updatedAt: now
    };

    await database.savePremiumMember(member);

    return member;
}

async function removePremium(number) {
    const phone = identity.normalizeNumber(number);

    if (!phone) return false;

    return database.removePremiumMember(phone);
}

async function isPremium(number) {
    const phone = identity.normalizeNumber(number);

    if (!phone) return false;

    const members = await loadPremium();

    return members.some(
        member =>
            identity.normalizeNumber(member.number) === phone &&
            isActive(member)
    );
}

async function getPremium(number) {
    const phone = identity.normalizeNumber(number);

    if (!phone) return null;

    const members = await loadPremium();

    return members.find(
        member => identity.normalizeNumber(member.number) === phone
    ) || null;
}

async function getAllPremium() {
    const members = await loadPremium();

    return members.filter(isActive);
}

async function cleanExpired() {
    const members = await loadPremium();
    const expired = members.filter(member => !isActive(member));

    for (const member of expired) {
        await database.removePremiumMember(member.number);
    }

    return expired.length;
}

module.exports = {
    addPremium,
    removePremium,
    isPremium,
    getPremium,
    getAllPremium,
    cleanExpired
};
