
'use strict';

const { query } = require('./postgres');

async function initializeTables() {
    await query(`
        CREATE TABLE IF NOT EXISTS vip_members (
            number TEXT PRIMARY KEY,
            permanent BOOLEAN NOT NULL DEFAULT FALSE,
            added_at BIGINT NOT NULL,
            expires_at BIGINT,
            updated_at BIGINT NOT NULL
        )
    `);

    await query(`
        CREATE TABLE IF NOT EXISTS bot_owners (
            number TEXT PRIMARY KEY,
            added_at BIGINT NOT NULL
        )
    `);

    await query(`
        CREATE TABLE IF NOT EXISTS whatsapp_auth (
            id TEXT PRIMARY KEY,
            value JSONB NOT NULL,
            updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
        )
    `);

    return true;
}

module.exports = {
    initializeTables
};
