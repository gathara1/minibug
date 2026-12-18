'use strict';

const { premiumStorage } = require('./database');
const identity = require('./identity');

function loadPremium() {
    const data = premiumStorage.read();

    return Array.isArray(data.premium)
        ? data.premium
        : [];
}

function savePremium(members) {
    premiumStorage.write({
        premium: members,
        updatedAt: new Date().toISOString()
    });

    return true;
}

function isActive(member) {
    if (member.permanent === true) return true;

    return Number(member.expiresAt) > Date.now();
}

function addPremium(number, days = 30, permanent = false) {
    const phone = identity.normalizeNumber(number);

    if (!phone) {
        throw new Error('A valid phone number is required.');
    }

    const members = loadPremium();

    const existingIndex = members.findIndex(
        member => identity.normalizeNumber(member.number) === phone
    );

    const existing = existingIndex !== -1
        ? members[existingIndex]
        : null;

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

    if (existingIndex !== -1) {
        members[existingIndex] = member;
    } else {
        members.push(member);
    }

    savePremium(members);

    return member;
}

function removePremium(number) {
    const phone = identity.normalizeNumber(number);

    if (!phone) return false;

    const members = loadPremium();

    const filtered = members.filter(
        member => identity.normalizeNumber(member.number) !== phone
    );

    if (filtered.length === members.length) {
        return false;
    }

    savePremium(filtered);

    return true;
}

function isPremium(number) {
    const phone = identity.normalizeNumber(number);

    if (!phone) return false;

    return loadPremium().some(
        member =>
            identity.normalizeNumber(member.number) === phone &&
            isActive(member)
    );
}

function getPremium(number) {
    const phone = identity.normalizeNumber(number);

    return loadPremium().find(
        member => identity.normalizeNumber(member.number) === phone
    ) || null;
}

function getAllPremium() {
    return loadPremium().filter(isActive);
}

function cleanExpired() {
    const members = loadPremium();
    const active = members.filter(isActive);

    if (active.length !== members.length) {
        savePremium(active);
    }

    return members.length - active.length;
}

module.exports = {
    addPremium,
    removePremium,
    isPremium,
    getPremium,
    getAllPremium,
    cleanExpired
};
