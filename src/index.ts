import "dotenv/config";
import {
  ChannelType,
  ChatInputCommandInteraction,
  Client,
  GatewayIntentBits,
  REST,
  Routes,
  SlashCommandBuilder,
} from "discord.js";
import { handleNotifyAdd } from "./commands/notifyAdd.js";
import { handleNotifyDelete } from "./commands/notifyDelete.js";
import { handleNotifyList } from "./commands/notifyList.js";
import { handleHelp } from "./commands/help.js";
import { Scheduler } from "./services/scheduler.js";

const token = process.env.DISCORD_BOT_TOKEN;
if (!token) {
  console.error("DISCORD_BOT_TOKEN is not set in .env");
  process.exit(1);
}

const client = new Client({
  intents: [GatewayIntentBits.Guilds, GatewayIntentBits.GuildMessages],
});

const scheduler = new Scheduler(client);

const commands = [
  new SlashCommandBuilder()
    .setName("help")
    .setDescription("コマンドの使い方を表示します")
    .toJSON(),
  new SlashCommandBuilder()
    .setName("notify")
    .setDescription("通知を管理します")
    .addSubcommand((sub) =>
      sub
        .setName("add")
        .setDescription("通知を追加")
        .addStringOption((option) =>
          option
            .setName("type")
            .setDescription('通知タイプ ("once" または "cron")')
            .addChoices(
              { name: "一回限り", value: "once" },
              { name: "定期 (cron)", value: "cron" }
            )
            .setRequired(true)
        )
        .addChannelOption((option) =>
          option
            .setName("channel")
            .setDescription("投稿先チャンネル")
            .addChannelTypes(ChannelType.GuildText, ChannelType.GuildAnnouncement)
            .setRequired(true)
        )
        .addStringOption((option) =>
          option
            .setName("time")
            .setDescription(
              'type=once: "明日 22:00" または "2025-01-10 22:00" / type=cron: "毎週金曜 21:00" または cron文字列'
            )
            .setRequired(true)
        )
        .addStringOption((option) =>
          option
            .setName("message")
            .setDescription("投稿内容")
            .setRequired(true)
        )
        .addStringOption((option) =>
          option
            .setName("mention")
            .setDescription("メンション設定")
            .addChoices(
              { name: "なし", value: "none" },
              { name: "@everyone", value: "everyone" },
              { name: "ロール指定", value: "role" }
            )
        )
        .addRoleOption((option) =>
          option.setName("role").setDescription("ロール指定 (mention=role のとき)")
        )
    )
    .addSubcommand((sub) =>
      sub.setName("list").setDescription("登録済みの通知を一覧表示")
    )
    .addSubcommand((sub) =>
      sub
        .setName("delete")
        .setDescription("通知を削除")
        .addIntegerOption((option) =>
          option.setName("id").setDescription("通知ID").setRequired(true)
        )
    )
    // We register these as global commands for simplicity (may take a few minutes to propagate).
    .toJSON(),
];

client.once("ready", async () => {
  console.log(`Bot logged in as ${client.user?.tag}`);
  await scheduler.initialize();

  // Register slash commands globally.
  const rest = new REST({ version: "10" }).setToken(token);
  const applicationId = client.user?.id;
  if (!applicationId) {
    console.error("Unable to determine application ID");
    return;
  }

  try {
    await rest.put(Routes.applicationCommands(applicationId), { body: commands });
    console.log("[commands] registered slash commands (global)");
  } catch (err) {
    console.error("Failed to register slash commands", err);
  }
});

client.on("interactionCreate", async (interaction) => {
  if (!interaction.isChatInputCommand()) return;

  try {
    if (interaction.commandName === "help") {
      await handleHelp(interaction);
      return;
    }

    if (interaction.commandName === "notify") {
      await routeNotify(interaction);
      return;
    }
  } catch (err) {
    console.error("Command handling failed", err);
    if (!interaction.replied) {
      await interaction.reply({
        content: "エラーが発生しました。後ほど再度お試しください。",
        ephemeral: true,
      });
    }
  }
});

const routeNotify = async (interaction: ChatInputCommandInteraction) => {
  const sub = interaction.options.getSubcommand();
  switch (sub) {
    case "add":
      await handleNotifyAdd(interaction, scheduler);
      break;
    case "list":
      await handleNotifyList(interaction);
      break;
    case "delete":
      await handleNotifyDelete(interaction, scheduler);
      break;
    default:
      await interaction.reply({ content: "未対応のサブコマンドです。", ephemeral: true });
  }
};

client.login(token);
