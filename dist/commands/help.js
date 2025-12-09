import { EmbedBuilder } from "discord.js";
export const handleHelp = async (interaction) => {
    const embed = new EmbedBuilder()
        .setTitle("📖 コマンド一覧")
        .setDescription("Discord通知Botの使い方")
        .setColor(0x5865f2)
        .addFields({
        name: "📝 `/notify add` - 通知を登録",
        value: [
            "通知を新規登録します。",
            "",
            "**パラメータ:**",
            "• `type`: 通知タイプ（一回限り / 定期）",
            "• `channel`: 投稿先チャンネル",
            "• `time`: 実行時刻",
            "• `message`: 投稿内容",
            "• `mention`: メンション設定（任意）",
            "• `role`: ロール指定（mention=role のとき）",
        ].join("\n"),
        inline: false,
    }, {
        name: "📋 `/notify list` - 通知一覧",
        value: "登録済みの通知を一覧表示します。",
        inline: false,
    }, {
        name: "🗑️ `/notify delete` - 通知を削除",
        value: [
            "登録済みの通知を削除します。",
            "",
            "**パラメータ:**",
            "• `id`: 削除する通知のID（`/notify list` で確認できます）",
        ].join("\n"),
        inline: false,
    });
    const timeExamplesEmbed = new EmbedBuilder()
        .setTitle("⏰ 時刻指定の方法")
        .setColor(0x5865f2)
        .addFields({
        name: "【一回限り通知】",
        value: [
            "**相対指定:**",
            "• `明日 22:00` - 明日の22時",
            "• `明後日 10:00` - 明後日の10時",
            "• `来週月曜 10:00` - 来週月曜日の10時",
            "• `3日後 15:00` - 3日後の15時",
            "",
            "**日付指定:**",
            "• `2025-01-10 22:00` - 標準形式",
            "• `2025/1/10 22:00` - スラッシュ区切り（ゼロ埋め不要）",
            "• `2025-1-10 22:00` - ハイフン区切り（ゼロ埋め不要）",
        ].join("\n"),
        inline: false,
    }, {
        name: "【定期通知】",
        value: [
            "**簡易指定:**",
            "• `毎週金曜 21:00` - 毎週金曜日の21時",
            "• `毎週火曜・水曜・木曜 10:21` - 複数曜日指定",
            "• `毎日 12:00` - 毎日12時",
            "",
            "**cron文字列:**",
            "• `0 21 * * FRI` - 毎週金曜21時",
            "• `21 10 * * TUE,WED,THU` - 毎週火曜・水曜・木曜10:21",
            "• `0 12 * * *` - 毎日12時",
            "",
            "※ 時刻はJST（日本標準時）で解釈されます",
        ].join("\n"),
        inline: false,
    });
    const mentionExamplesEmbed = new EmbedBuilder()
        .setTitle("🔔 メンション設定")
        .setColor(0x5865f2)
        .addFields({
        name: "メンションオプション",
        value: [
            "• `なし` - メンションなし",
            "• `@everyone` - @everyone をメンション",
            "• `ロール指定` - 特定のロールをメンション（`role` パラメータで指定）",
        ].join("\n"),
        inline: false,
    });
    await interaction.reply({
        embeds: [embed, timeExamplesEmbed, mentionExamplesEmbed],
        ephemeral: true,
    });
    console.log(`[command] /help executed by ${interaction.user.id}`);
};
