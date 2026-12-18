
'use strict';

const os = require('os');

module.exports = {
    name: 'ping',
    aliases: ['speed', 'latency'],
    category: 'information',
    description: 'Check bot response speed and system uptime.',

    async execute({ sock, from, reply }) {
        const start = Date.now();

        await reply('⚡ Checking LYCIFER BUGBOT...');

        const latency = Date.now() - start;
        const uptime = process.uptime();

        const formatTime = (seconds) => {
            const hours = Math.floor(seconds / 3600);
            const minutes = Math.floor((seconds % 3600) / 60);
            const secs = Math.floor(seconds % 60);

            return `${hours}h ${minutes}m ${secs}s`;
        };

        const text = `
╭━━〔 𝐋𝐘𝐂𝐈𝐅𝐄𝐑 𝐁𝐔𝐆𝐁𝐎𝐓 〕━━╮

⚡ 𝐏𝐈𝐍𝐆 𝐑𝐄𝐒𝐔𝐋𝐓𝐒

◈ Response: ${latency} ms
◈ Platform: ${os.platform()}
◈ Architecture: ${os.arch()}
◈ Uptime: ${formatTime(uptime)}
◈ Status: ONLINE

╰━━━━━━━━━━━━━━━━━━━━╯
        `;

        await sock.sendMessage(from, {
            text: text.trim()
        });
    }
};
