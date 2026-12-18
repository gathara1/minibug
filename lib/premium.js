
'use strict';

const fs = require('fs');
const path = require('path');

const PREMIUM_FILE = path.join(
    __dirname,
    'database',
    'premium.json'
);

function loadPremium() {
    try {
        if (!fs.existsSync(PREMIUM_FILE)) {
            fs.mkdirSync(path.dirname(PREMIUM_FILE), {
                recursive: true
            });

            fs.writeFileSync(
                PREMIUM_FILE,
                JSON.stringify({
                    premium: [],
                    updatedAt: null
                }, null, 2)
            );
        }

        const data = JSON.parse(
            fs.readFileSync(PREMIUM_FILE, 'utf8')
        );

        return Array.isArray(data.premium)
            ? data.premium
            : [];
    } catch (error) {
        throw new Error(
            `VIP data could not be loaded: ${error.message}`
        );
    }
}

function savePremium(members) {
    const data = {
        premium: members,
        updatedAt: new Date().toISOString()
    };

    const temporaryFile = `${PREMIUM_FILE}.tmp`;

    fs.writeFileSync(
        temporaryFile,
        JSON.stringify(data, null, 2)
    );

    fs.renameSync(temporaryFile, PREMIUM_FILE);
}

function normalizeNumber(number) {
    return String(number).replace(/\D/g, '');
}

function isActive(member) {
    if (member.permanent === true) return true;

    return Number(member.expiresAt) > Date.now();
}

function addPremium(number, days = 30, permanent = false) {
    const phone = normalizeNumber(number);

    if (!phone) {
        throw new Error('A valid phone number is required.');
    }

    const members = loadPremium();

    const existingIndex = members.findIndex(
        member => normalizeNumber(member.number) === phone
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
    const phone = normalizeNumber(number);

    const members = loadPremium();

    const filtered = members.filter(
        member => normalizeNumber(member.number) !== phone
    );

    if (filtered.length === members.length) {
        return false;
    }

    savePremium(filtered);

    return true;
}

function isPremium(number) {
    const phone = normalizeNumber(number);

    return loadPremium().some(
        member =>
            normalizeNumber(member.number) === phone &&
            isActive(member)
    );
}

function getPremium(number) {
    const phone = normalizeNumber(number);

    return loadPremium().find(
        member => normalizeNumber(member.number) === phone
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
