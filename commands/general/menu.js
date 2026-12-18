'use strict';

const commandHandler = require('../../lib/commandHandler');
const { loadConfig } = require('../../lib/configLoader');

module.exports = {
    name: 'menu',
    aliases: ['help', 'commands'],
    category: 'general',
    description: 'Display all available LYCIFER BUGBOT commands.',
    access: 'public',

    async execute({ reply }) {
        const config = loadConfig();
        const commands = commandHandler.getAllCommands();

        if (!commands.length) {
            return reply('No commands are currently available.');
        }

        const categories = {};

        for (const command of commands) {
            const category = command.category || 'general';

            if (!categories[category]) {
                categories[category] = [];
            }

            categories[category].push(command);
        }

        const lines = [
            '╭━━〔 𝐋𝐘𝐂𝐈𝐅𝐄𝐑 𝐁𝐔𝐆𝐁𝐎𝐓 〕━━╮',
            '',
            '          ⚡ 𝐂𝐎𝐌𝐌𝐀𝐍𝐃 𝐌𝐄𝐍𝐔',
            '',
            `◈ Prefix: ${config.PREFIX}`,
            `◈ Commands: ${commands.length}`,
            ''
        ];

        for (const category of Object.keys(categories).sort()) {
            lines.push(`╭──〔 ${category.toUpperCase()} 〕`);

            for (const command of categories[category].sort(
                (a, b) => a.name.localeCompare(b.name)
            )) {
                const access = command.access === 'owner'
                    ? ' 👑'
                    : command.access === 'vip'
                        ? ' 💎'
                        : '';

                lines.push(
                    `${config.PREFIX}${command.name}${access}`,
                    `  └ ${command.description}`
                );
            }

            lines.push('');
        }

        lines.push(
            '╰━━━━━━━━━━━━━━━━━━━━╯',
            '',
            '👑 POWERED BY LYCIFER'
        );

        await reply(lines.join('\n'));
    }
};
