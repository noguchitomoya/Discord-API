import { EmbedBuilder } from "discord.js";
import { formatJst } from "./time.js";
/**
 * cron表現の曜日を日本語に変換
 */
const dayMap = {
    SUN: "日曜",
    MON: "月曜",
    TUE: "火曜",
    WED: "水曜",
    THU: "木曜",
    FRI: "金曜",
    SAT: "土曜",
    "0": "日曜",
    "1": "月曜",
    "2": "火曜",
    "3": "水曜",
    "4": "木曜",
    "5": "金曜",
    "6": "土曜",
};
const dayToJapanese = (day) => {
    return dayMap[day.toUpperCase()] || day;
};
/**
 * cron文字列を日本語のスケジュール表現に変換
 * 例: "0 21 * * FRI" → "毎週金曜 21:00"
 */
const formatCronSchedule = (cronExpression) => {
    if (!cronExpression || !cronExpression.trim()) {
        return cronExpression;
    }
    const parts = cronExpression.trim().split(/\s+/);
    if (parts.length < 5)
        return cronExpression;
    const [minute, hour, , , dayOfWeek] = parts;
    // 複数曜日（カンマ区切り）の場合
    if (dayOfWeek.includes(",") && !dayOfWeek.includes("-") && !dayOfWeek.includes("/")) {
        const days = dayOfWeek.split(",").map((d) => d.trim());
        const japaneseDays = days
            .map((d) => dayToJapanese(d))
            .filter((d) => d !== d.toUpperCase() || dayMap[d.toUpperCase()]); // 変換できたもののみ
        if (japaneseDays.length > 0 && japaneseDays.length === days.length) {
            const hourNum = parseInt(hour, 10);
            const minuteNum = parseInt(minute, 10);
            if (!isNaN(hourNum) && !isNaN(minuteNum)) {
                return `毎週${japaneseDays.join("・")} ${hourNum.toString().padStart(2, "0")}:${minuteNum.toString().padStart(2, "0")}`;
            }
        }
    }
    // 複雑な表現（範囲、リストなど）の場合はそのまま返す
    if (dayOfWeek.includes("-") || dayOfWeek.includes("/")) {
        return cronExpression;
    }
    // 毎日の場合
    if (dayOfWeek === "*") {
        const hourNum = parseInt(hour, 10);
        const minuteNum = parseInt(minute, 10);
        if (isNaN(hourNum) || isNaN(minuteNum))
            return cronExpression;
        return `毎日 ${hourNum.toString().padStart(2, "0")}:${minuteNum.toString().padStart(2, "0")}`;
    }
    // 曜日指定の場合
    const day = dayToJapanese(dayOfWeek);
    if (day === dayOfWeek && !dayMap[dayOfWeek.toUpperCase()]) {
        // 変換できなかった場合は元の表現を返す
        return cronExpression;
    }
    const hourNum = parseInt(hour, 10);
    const minuteNum = parseInt(minute, 10);
    if (isNaN(hourNum) || isNaN(minuteNum))
        return cronExpression;
    return `毎週${day} ${hourNum.toString().padStart(2, "0")}:${minuteNum.toString().padStart(2, "0")}`;
};
/**
 * メッセージを最大長でトリム
 */
const truncateMessage = (message, maxLength = 45) => {
    if (message.length <= maxLength)
        return message;
    return message.substring(0, maxLength - 3) + "...";
};
/**
 * メンション設定を表示用文字列に変換
 */
const formatMention = (mention, roleName) => {
    if (mention === "none")
        return "なし";
    if (mention === "everyone")
        return "@everyone";
    if (roleName)
        return roleName;
    return `<@&${mention}>`;
};
/**
 * 通知登録完了用のEmbedを生成
 */
export const buildNotificationEmbed = (notification, channelMention, roleName) => {
    const embed = new EmbedBuilder().setTitle(`ID: ${notification.id}`);
    // 種類
    embed.addFields({
        name: "【種類】",
        value: notification.type === "once" ? "一回のみ" : "定期",
        inline: false,
    });
    // 送信チャンネル
    embed.addFields({
        name: "【送信チャンネル】",
        value: channelMention,
        inline: false,
    });
    // スケジュール
    let scheduleText;
    if (notification.type === "once") {
        try {
            scheduleText = notification.run_at && notification.run_at > 0
                ? formatJst(notification.run_at)
                : "-";
        }
        catch (err) {
            console.error("[embed] formatJst error", err);
            scheduleText = "-";
        }
    }
    else {
        const humanReadable = formatCronSchedule(notification.cron_expression || "");
        scheduleText = `${humanReadable}\ncron: ${notification.cron_expression}`;
    }
    embed.addFields({
        name: "【スケジュール】",
        value: scheduleText,
        inline: false,
    });
    // メッセージ
    embed.addFields({
        name: "【メッセージ】",
        value: notification.message,
        inline: false,
    });
    // メンション
    embed.addFields({
        name: "【メンション】",
        value: formatMention(notification.mention, roleName),
        inline: false,
    });
    return embed;
};
/**
 * 通知一覧用のEmbedを生成
 */
export const buildNotificationListEmbed = (notifications) => {
    const embed = new EmbedBuilder().setTitle("通知一覧");
    if (notifications.length === 0) {
        embed.setDescription("登録済みの通知はありません。");
        return embed;
    }
    const descriptionParts = [];
    const MAX_DESCRIPTION_LENGTH = 4000; // Discordの制限4096文字に余裕を持たせる
    for (const n of notifications) {
        const lines = [];
        lines.push(`[ID: ${n.id}]`);
        // 種類
        lines.push(`  種類 : ${n.type === "once" ? "一回のみ" : "定期"}`);
        // 時刻
        if (n.type === "once") {
            try {
                const timeText = n.run_at && n.run_at > 0 ? formatJst(n.run_at) : "-";
                lines.push(`  時刻 : ${timeText}`);
            }
            catch (err) {
                console.error("[embed] formatJst error in list", err);
                lines.push(`  時刻 : -`);
            }
        }
        else {
            const humanReadable = formatCronSchedule(n.cron_expression || "");
            lines.push(`  時刻 : ${humanReadable}`);
            // cron表現も追加（変換できた場合のみ）
            if (humanReadable !== n.cron_expression) {
                lines.push(`  cron : ${n.cron_expression}`);
            }
        }
        // チャンネル
        lines.push(`  ch   : <#${n.channel_id}>`);
        // メッセージ（トリム）
        const msg = truncateMessage(n.message);
        lines.push(`  msg  : ${msg}`);
        const blockText = lines.join("\n");
        const separator = descriptionParts.length > 0 ? "\n\n" : "";
        const candidateText = descriptionParts.join("\n\n") + separator + blockText;
        // Discordの制限を超える場合は、ここで打ち切る
        if (candidateText.length > MAX_DESCRIPTION_LENGTH) {
            descriptionParts.push(`\n... 他 ${notifications.length - descriptionParts.length} 件`);
            break;
        }
        descriptionParts.push(blockText);
    }
    embed.setDescription(descriptionParts.join("\n\n"));
    return embed;
};
