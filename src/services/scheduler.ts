import { Client, TextChannel } from "discord.js";
import cron, { ScheduledTask } from "node-cron";
import { notificationService } from "./notificationService.js";
import { Notification } from "../types/notification.js";
import { JST } from "../utils/time.js";

type CronJobMap = Map<number, ScheduledTask>;

export class Scheduler {
  private cronJobs: CronJobMap = new Map();
  private onceInterval?: NodeJS.Timeout;

  constructor(private client: Client) {}

  async initialize(): Promise<void> {
    // Load cron notifications at boot and register jobs.
    const cronNotifications = notificationService.findActiveCron();
    cronNotifications.forEach((n) => this.registerCronJob(n));

    // Option A from the requirement: poll DB roughly every minute for one-shot notifications.
    this.onceInterval = setInterval(() => {
      this.checkOnceNotifications().catch((err) =>
        console.error("[scheduler] once check failed", err)
      );
    }, 60 * 1000);

    console.log(`[scheduler] initialized cron jobs=${cronNotifications.length}`);
  }

  registerCronJob(notification: Notification): void {
    if (!notification.cron_expression) return;
    if (this.cronJobs.has(notification.id)) {
      this.cronJobs.get(notification.id)?.stop();
    }

    const task = cron.schedule(
      notification.cron_expression,
      async () => {
        console.log(
          `[scheduler] cron trigger id=${notification.id} guild=${notification.guild_id}`
        );
        await this.sendNotification(notification);
      },
      { timezone: JST } // Times are interpreted as JST for user convenience.
    );

    this.cronJobs.set(notification.id, task);
  }

  cancelCronJob(id: number): void {
    const task = this.cronJobs.get(id);
    if (task) {
      task.stop();
      this.cronJobs.delete(id);
    }
  }

  private async checkOnceNotifications(): Promise<void> {
    const now = Math.floor(Date.now() / 1000);
    const due = notificationService.findDueOnce(now);
    if (!due.length) return;

    for (const notification of due) {
      await this.sendNotification(notification);
      notificationService.markAsExecuted(notification.id);
    }
  }

  private async sendNotification(notification: Notification): Promise<void> {
    try {
      const channel = await this.client.channels.fetch(notification.channel_id);
      if (!channel || !channel.isTextBased() || channel.isDMBased()) {
        console.warn(
          `[scheduler] invalid channel for notification id=${notification.id}`
        );
        notificationService.addLog(notification.id, "failed:channel_not_found");
        return;
      }

      const textChannel = channel as TextChannel;
      const prefix =
        notification.mention === "none"
          ? ""
          : notification.mention === "everyone"
          ? "@everyone "
          : `<@&${notification.mention}> `;

      await textChannel.send(`${prefix}${notification.message}`);
      notificationService.addLog(notification.id, "success");
      console.log(
        `[scheduler] sent notification id=${notification.id} channel=${notification.channel_id}`
      );
    } catch (err) {
      console.error(
        `[scheduler] failed to send notification id=${notification.id}`,
        err
      );
      notificationService.addLog(notification.id, "failed:error");
    }
  }
}
