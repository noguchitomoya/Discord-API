import { ChannelType } from "discord.js";
import cron from "node-cron";
import { notificationService } from "../services/notificationService.js";
import { parseJst, parseSimpleSchedule, parseRelativeTime, parseFlexibleDate } from "../utils/time.js";
import { buildNotificationEmbed } from "../utils/embed.js";
export const handleNotifyAdd = async (interaction, scheduler) => {
    if (!interaction.guildId) {
        await interaction.reply({ content: "サーバー内で実行してください。", ephemeral: true });
        return;
    }
    const type = interaction.options.getString("type", true);
    const channel = interaction.options.getChannel("channel", true);
    const timeInput = interaction.options.getString("time", true);
    const message = interaction.options.getString("message", true);
    const mentionChoice = interaction.options.getString("mention") ?? "none";
    const role = interaction.options.getRole("role");
    if (channel.type !== ChannelType.GuildText &&
        channel.type !== ChannelType.GuildAnnouncement) {
        await interaction.reply({
            content: "テキストチャンネルを指定してください。",
            ephemeral: true,
        });
        return;
    }
    let mention = "none";
    if (mentionChoice === "everyone") {
        mention = "everyone";
    }
    else if (mentionChoice === "role") {
        if (!role) {
            await interaction.reply({
                content: "mention=role の場合はロールを指定してください。",
                ephemeral: true,
            });
            return;
        }
        mention = role.id;
    }
    if (mentionChoice === "none") {
        mention = "none";
    }
    if (type === "once") {
        // 簡易指定形式（定期通知用）が入力された場合のチェック
        const simpleSchedule = parseSimpleSchedule(timeInput);
        if (simpleSchedule) {
            await interaction.reply({
                content: [
                    "「毎週火曜 10:18」のような形式は定期通知用です。",
                    "種類を「定期 (cron)」に変更してください。",
                    "",
                    "一回限りの通知の場合は、以下の形式で入力してください：",
                    "• 明日 22:00",
                    "• 来週月曜 10:00",
                    "• 2025-01-10 22:00",
                    "• 2025/1/10 22:00",
                ].join("\n"),
                ephemeral: true,
            });
            return;
        }
        // 相対的な日時指定を試す（例: "明日 22:00"）
        let parsed = parseRelativeTime(timeInput);
        // 柔軟な日付形式を試す（例: "2025/1/10 22:00"）
        if (!parsed || !parsed.isValid()) {
            parsed = parseFlexibleDate(timeInput);
        }
        // 標準形式を試す（例: "2025-01-10 22:00"）
        if (!parsed || !parsed.isValid()) {
            parsed = parseJst(timeInput, "YYYY-MM-DD HH:mm");
        }
        // Input is treated as JST then converted to UTC for storage.
        let now;
        try {
            if (!parsed || !parsed.isValid()) {
                await interaction.reply({
                    content: [
                        "日時の形式が正しくありません。",
                        "",
                        "【相対指定の例】",
                        "• 明日 22:00",
                        "• 明後日 10:00",
                        "• 来週月曜 10:00",
                        "• 3日後 15:00",
                        "",
                        "【日付指定の例】",
                        "• 2025-01-10 22:00",
                        "• 2025/1/10 22:00",
                        "• 2025-1-10 22:00",
                    ].join("\n"),
                    ephemeral: true,
                });
                return;
            }
            now = parsed.tz("UTC").unix();
            if (isNaN(now) || now <= 0) {
                await interaction.reply({
                    content: "日時の形式が正しくありません。例: 明日 22:00 または 2025-01-10 22:00",
                    ephemeral: true,
                });
                return;
            }
            const current = Math.floor(Date.now() / 1000);
            if (now <= current) {
                await interaction.reply({
                    content: "過去の時刻は指定できません。",
                    ephemeral: true,
                });
                return;
            }
        }
        catch (err) {
            console.error("[command] parseJst error", err);
            await interaction.reply({
                content: "日時の形式が正しくありません。例: 明日 22:00 または 2025-01-10 22:00",
                ephemeral: true,
            });
            return;
        }
        const notification = notificationService.createNotification({
            guildId: interaction.guildId,
            channelId: channel.id,
            type: "once",
            runAt: now,
            cronExpression: null,
            message,
            mention,
            createdBy: interaction.user.id,
        });
        const embed = buildNotificationEmbed(notification, channel.toString(), role?.name);
        await interaction.reply({
            content: "✅ 通知を登録しました（一回のみ）",
            embeds: [embed],
        });
        console.log(`[command] /notify add once id=${notification.id} guild=${interaction.guildId}`);
        return;
    }
    // Cron based notification
    // 簡易指定を試す（例: "毎週金曜 21:00" → "0 21 * * FRI"）
    let cronExpression = parseSimpleSchedule(timeInput);
    if (!cronExpression) {
        // 簡易指定でない場合は、cron文字列として検証
        if (!cron.validate(timeInput)) {
            await interaction.reply({
                content: [
                    "時間指定が不正です。",
                    "",
                    "【簡易指定の例】",
                    "• 毎週金曜 21:00",
                    "• 毎週月曜 9:00",
                    "• 毎週火曜・水曜・木曜 10:21 （複数曜日）",
                    "• 毎日 12:00",
                    "",
                    "【cron文字列の例】",
                    "• 0 21 * * FRI （毎週金曜21時 JST）",
                    "• 21 10 * * TUE,WED,THU （毎週火曜・水曜・木曜10:21 JST）",
                    "• 0 12 * * * （毎日12時 JST）",
                    "",
                    "cron形式: 分 時 日 月 曜日（時刻はJSTで解釈されます）",
                ].join("\n"),
                ephemeral: true,
            });
            return;
        }
        cronExpression = timeInput;
    }
    const notification = notificationService.createNotification({
        guildId: interaction.guildId,
        channelId: channel.id,
        type: "cron",
        cronExpression: cronExpression,
        runAt: null,
        message,
        mention,
        createdBy: interaction.user.id,
    });
    scheduler.registerCronJob(notification);
    const embed = buildNotificationEmbed(notification, channel.toString(), role?.name);
    await interaction.reply({
        content: "✅ 通知を登録しました（定期）",
        embeds: [embed],
    });
    console.log(`[command] /notify add cron id=${notification.id} guild=${interaction.guildId}`);
};
