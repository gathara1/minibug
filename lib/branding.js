
'use strict';

const fs = require('fs');
const path = require('path');

const FOOTER = '\n\n━━━━━━━━━━━━━━━━━━\n'
    + '👑 LYCIFER BUGBOT\n'
    + '⚡ POWERED BY LYCIFER';

const MAX_CAPTION_LENGTH = 900;

function createBrandedSocket(sock, options = {}) {
    const botName = options.botName || 'LYCIFER BUGBOT';
    const logoPath = options.logoPath ||
        path.join(__dirname, '..', 'lycifer-logo.png');

    if (!fs.existsSync(logoPath)) {
        throw new Error(`LYCIFER logo not found: ${logoPath}`);
    }

    const logo = fs.readFileSync(logoPath);

    return new Proxy(sock, {
        get(target, property) {
            if (property === 'sendMessage') {
                return async (jid, content = {}, sendOptions = {}) => {
                    if (!content || typeof content !== 'object') {
                        return target.sendMessage(
                            jid,
                            content,
                            sendOptions
                        );
                    }

                    const isTextOnly =
                        typeof content.text === 'string' &&
                        !content.image &&
                        !content.video &&
                        !content.audio &&
                        !content.document &&
                        !content.sticker &&
                        !content.location &&
                        !content.contact &&
                        !content.contacts &&
                        !content.poll &&
                        !content.react;

                    if (isTextOnly) {
                        const brandedText = content.text + FOOTER;

                        if (brandedText.length <= MAX_CAPTION_LENGTH) {
                            const { text, ...extra } = content;

                            return target.sendMessage(
                                jid,
                                {
                                    ...extra,
                                    image: logo,
                                    caption: brandedText
                                },
                                sendOptions
                            );
                        }

                        await target.sendMessage(
                            jid,
                            {
                                image: logo,
                                caption: `👑 ${botName}\n⚡ POWERED BY LYCIFER`
                            },
                            sendOptions
                        );

                        return target.sendMessage(
                            jid,
                            {
                                ...content,
                                text: content.text + FOOTER
                            },
                            sendOptions
                        );
                    }

                    await target.sendMessage(
                        jid,
                        {
                            image: logo,
                            caption: `👑 ${botName}\n⚡ POWERED BY LYCIFER`
                        },
                        sendOptions
                    );

                    const brandedContent = { ...content };

                    if (typeof brandedContent.caption === 'string') {
                        brandedContent.caption += FOOTER;
                    }

                    return target.sendMessage(
                        jid,
                        brandedContent,
                        sendOptions
                    );
                };
            }

            const value = Reflect.get(target, property, target);

            return typeof value === 'function'
                ? value.bind(target)
                : value;
        }
    });
}

module.exports = {
    createBrandedSocket
};
