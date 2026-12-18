
'use strict';

const premium = require('../../lib/premium');
const identity = require('../../lib/identity');

module.exports = {
    name: 'delprem',
    aliases: ['delvip', 'removevip'],
    category: 'owner',
    description: 'Remove a number from the VIP membership list.',
    access: 'owner',

    async execute({ args, reply }) {
        const number = identity.normalizeNumber(args[0]);

        if (!number) {
            return reply(
                '❌ Usage: .delprem 2547XXXXXXXX'
            );
        }

        try {
            const removed = await premium.removePremium(number);

            if (!removed) {
                return reply(
                    `❌ ${number} is not in the VIP membership list.`
                );
            }

            return reply(
                '╭━━〔 𝐋𝐘𝐂𝐈𝐅𝐄𝐑 𝐁𝐔𝐆𝐁𝐎𝐓 〕━━╮\n\n' +
                '✅ 𝐕𝐈𝐏 𝐌𝐄𝐌𝐁𝐄𝐑 𝐑𝐄𝐌𝐎𝐕𝐄𝐃\n\n' +
                `◈ Number: ${number}\n` +
                '◈ Status: VIP access revoked\n\n' +
                '╰━━━━━━━━━━━━━━━━━━━━╯'
            );
        } catch (error) {
            return reply(`❌ Could not remove VIP member: ${error.message}`);
        }
    }
};
