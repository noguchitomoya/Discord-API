import { ChatInputCommandInteraction } from "discord.js";
import { notificationService } from "../services/notificationService.js";
import { Scheduler } from "../services/scheduler.js";

export const handleNotifyDelete = async (
  interaction: ChatInputCommandInteraction,
  scheduler: Scheduler
) => {
  if (!interaction.guildId) {
    await interaction.reply({ content: "サーバー内で実行してください。", ephemeral: true });
    return;
  }

  const id = interaction.options.getInteger("id", true);

  const target = notificationService.getNotificationById(id);
  if (!target || target.guild_id !== interaction.guildId || target.is_active !== 1) {
    await interaction.reply({
      content: "指定された通知が見つかりません。",
      ephemeral: true,
    });
    return;
  }

  const success = notificationService.deactivateNotification(id, interaction.guildId);
  if (success && target.type === "cron") {
    scheduler.cancelCronJob(id);
  }

  await interaction.reply(`通知 ID ${id} を削除しました。`);
  console.log(
    `[command] /notify delete id=${id} guild=${interaction.guildId} success=${success}`
  );
};
