import { ChatInputCommandInteraction } from "discord.js";
import { notificationService } from "../services/notificationService.js";
import { buildNotificationListEmbed } from "../utils/embed.js";

export const handleNotifyList = async (
  interaction: ChatInputCommandInteraction
) => {
  if (!interaction.guildId) {
    await interaction.reply({ content: "サーバー内で実行してください。", ephemeral: true });
    return;
  }

  const notifications = notificationService.listActiveNotificationsByGuild(
    interaction.guildId
  );

  if (!notifications.length) {
    await interaction.reply("登録済みの通知はありません。");
    return;
  }

  const embed = buildNotificationListEmbed(notifications);

  await interaction.reply({
    content: `登録済みの通知（${notifications.length}件）`,
    embeds: [embed],
  });
  console.log(`[command] /notify list guild=${interaction.guildId}`);
};
