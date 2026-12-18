
'use strict';

const path = require('path');
const { createStorage } = require('./storage');
const { query, closeDatabase } = require('./postgres');
const { initializeTables } = require('./schema');

const legacyPremiumStorage = createStorage('premium.json', {
    premium: [],
    updatedAt: null
});

const legacyOwnerStorage = createStorage('owner.json', {
    owners: [],
    updatedAt: null
});

async function migrateLegacyData() {
    const premiumData = legacyPremiumStorage.read();
    const premiumRecords = Array.isArray(premiumData.premium)
        ? premiumData.premium
        : [];

    const count = await query(
        'SELECT COUNT(*) FROM vip_members'
    );

    if (Number(count.rows[0].count) === 0) {
        for (const member of premiumRecords) {
            if (!member || !member.number) continue;

            await query(
                `INSERT INTO vip_members
                    (number, permanent, added_at, expires_at, updated_at)
                 VALUES ($1, $2, $3, $4, $5)
                 ON CONFLICT (number) DO NOTHING`,
                [
                    String(member.number),
                    member.permanent === true,
                    Number(member.addedAt) || Date.now(),
                    member.expiresAt == null
                        ? null
                        : Number(member.expiresAt),
                    Number(member.updatedAt) || Date.now()
                ]
            );
        }
    }

    const ownerData = legacyOwnerStorage.read();
    const owners = Array.isArray(ownerData.owners)
        ? ownerData.owners
        : [];

    const ownerCount = await query(
        'SELECT COUNT(*) FROM bot_owners'
    );

    if (Number(ownerCount.rows[0].count) === 0) {
        for (const owner of owners) {
            const number = typeof owner === 'string'
                ? owner
                : owner?.number;

            if (!number) continue;

            await query(
                `INSERT INTO bot_owners (number, added_at)
                 VALUES ($1, $2)
                 ON CONFLICT (number) DO NOTHING`,
                [
                    String(number),
                    Number(owner?.addedAt) || Date.now()
                ]
            );
        }
    }
}

async function initializeStorage() {
    await initializeTables();
    await migrateLegacyData();

    return {
        database: 'postgresql',
        premium: 'vip_members',
        owners: 'bot_owners',
        legacyFiles: [
            path.basename(legacyPremiumStorage.filePath),
            path.basename(legacyOwnerStorage.filePath)
        ]
    };
}

async function getPremiumRecords() {
    const result = await query(
        `SELECT number,
                permanent,
                added_at,
                expires_at,
                updated_at
         FROM vip_members
         ORDER BY added_at ASC`
    );

    return result.rows.map(row => ({
        number: row.number,
        permanent: row.permanent,
        addedAt: Number(row.added_at),
        expiresAt: row.expires_at === null
            ? null
            : Number(row.expires_at),
        updatedAt: Number(row.updated_at)
    }));
}

async function savePremiumMember(member) {
    await query(
        `INSERT INTO vip_members
            (number, permanent, added_at, expires_at, updated_at)
         VALUES ($1, $2, $3, $4, $5)
         ON CONFLICT (number)
         DO UPDATE SET
            permanent = EXCLUDED.permanent,
            added_at = EXCLUDED.added_at,
            expires_at = EXCLUDED.expires_at,
            updated_at = EXCLUDED.updated_at`,
        [
            member.number,
            member.permanent,
            member.addedAt,
            member.expiresAt,
            member.updatedAt
        ]
    );

    return true;
}

async function removePremiumMember(number) {
    const result = await query(
        'DELETE FROM vip_members WHERE number = $1',
        [number]
    );

    return result.rowCount > 0;
}

async function getOwnerRecords() {
    const result = await query(
        'SELECT number, added_at FROM bot_owners ORDER BY added_at ASC'
    );

    return result.rows.map(row => ({
        number: row.number,
        addedAt: Number(row.added_at)
    }));
}

async function close() {
    await closeDatabase();
}

module.exports = {
    initializeStorage,
    getPremiumRecords,
    savePremiumMember,
    removePremiumMember,
    getOwnerRecords,
    close
};
