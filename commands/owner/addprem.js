
'use strict';

const premium = require('../../lib/premium');
const identity = require('../../lib/identity');

module.exports = {
    name: 'addprem',
    aliases: ['addvip'],
    category: 'owner',
    description: 'Add a number to the VIP membership list.',
    access: 'owner',

    async execute({ args, reply }) {
        const number = identity.normalizeNumber(args[0]);

        if (!number) {
            return reply(
                '❌ Usage: .addprem 2547XXXXXXXX 30\n' +
                'For permanent VIP: .addprem 2547XXXXXXXX permanent'
            );
        }

        const durationArg = String(args[1] || '30').toLowerCase();
        const permanent = ['permanent', 'perm'].includes(durationArg);

        const days = permanent ? 0 : Number(durationArg);

        if (!permanent && (!Number.isInteger(days) || days < 1)) {
            return reply('❌ Enter a valid number of days, or use permanent.');
        }

        try {
            const member = await premium.addPremium(
                number,
                days,
                permanent
            );

            const expiry = member.permanent
                ? 'Never (Permanent VIP)'
                : new Date(member.expiresAt).toLocaleString('en-KE', {
                    timeZone: 'Africa/Nairobi'
                });

            return reply(
                '╭━━〔 𝐋𝐘𝐂𝐈𝐅𝐄𝐑 𝐁𝐔𝐆𝐁𝐎𝐓 〕━━╮\n\n' +
                '💎 𝐕𝐈𝐏 𝐌𝐄𝐌𝐁𝐄𝐑 𝐀𝐃𝐃𝐄𝐃\n\n' +
                `◈ Number: ${number}\n` +
                `◈ Duration: ${permanent ? 'Permanent' : `${days} days`}\n` +
                `◈ Expires: ${expiry}\n\n` +
                '╰━━━━━━━━━━━━━━━━━━━━╯'
            );
        } catch (error) {
            return reply(`❌ Could not add VIP member: ${error.message}`);
        }
    }
};
