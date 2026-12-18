
'use strict';

const {
    initAuthCreds,
    BufferJSON,
    proto
} = require('@whiskeysockets/baileys');

const { query } = require('./postgres');

const CREDS_ID = 'creds';
const KEY_PREFIX = 'key:';

function serialize(value) {
    return JSON.stringify(value, BufferJSON.replacer);
}

function deserialize(value) {
    if (value === null || value === undefined) {
        return value;
    }

    return JSON.parse(
        JSON.stringify(value),
        BufferJSON.reviver
    );
}

async function readAuthValue(id) {
    const result = await query(
        'SELECT value FROM whatsapp_auth WHERE id = $1',
        [id]
    );

    if (result.rows.length === 0) {
        return null;
    }

    return deserialize(result.rows[0].value);
}

async function writeAuthValue(id, value) {
    await query(
        `INSERT INTO whatsapp_auth (id, value, updated_at)
         VALUES ($1, $2::jsonb, NOW())
         ON CONFLICT (id)
         DO UPDATE SET
            value = EXCLUDED.value,
            updated_at = NOW()`,
        [id, serialize(value)]
    );
}

async function deleteAuthValue(id) {
    await query(
        'DELETE FROM whatsapp_auth WHERE id = $1',
        [id]
    );
}

async function clearPostgresAuthState() {
    await query('DELETE FROM whatsapp_auth');
}

async function usePostgresAuthState() {
    let creds = await readAuthValue(CREDS_ID);

    if (!creds) {
        creds = initAuthCreds();
        await writeAuthValue(CREDS_ID, creds);
    }

    const keys = {
        async get(type, ids) {
            const result = {};

            for (const id of ids) {
                const value = await readAuthValue(
                    `${KEY_PREFIX}${type}:${id}`
                );

                if (value === null || value === undefined) {
                    continue;
                }

                result[id] = type === 'app-state-sync-key'
                    ? proto.Message.AppStateSyncKeyData.fromObject(value)
                    : value;
            }

            return result;
        },

        async set(data) {
            for (const [type, entries] of Object.entries(data)) {
                if (!entries || typeof entries !== 'object') {
                    continue;
                }

                for (const [id, value] of Object.entries(entries)) {
                    const keyId = `${KEY_PREFIX}${type}:${id}`;

                    if (value === null || value === undefined) {
                        await deleteAuthValue(keyId);
                    } else {
                        await writeAuthValue(keyId, value);
                    }
                }
            }
        }
    };

    return {
        state: {
            creds,
            keys
        },

        async saveCreds() {
            await writeAuthValue(CREDS_ID, creds);
        }
    };
}

module.exports = {
    usePostgresAuthState,
    clearPostgresAuthState
};
