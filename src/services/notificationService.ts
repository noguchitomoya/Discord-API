import db from "../db/database.js";
import { Notification, NotificationType } from "../types/notification.js";

interface CreateNotificationInput {
  guildId: string;
  channelId: string;
  type: NotificationType;
  cronExpression?: string | null;
  runAt?: number | null;
  message: string;
  mention: string;
  createdBy: string;
}

class NotificationService {
  createNotification(input: CreateNotificationInput): Notification {
    const stmt = db.prepare(`
      INSERT INTO notifications (
        guild_id, channel_id, type, cron_expression, run_at, message, mention, created_by, is_active, created_at
      ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, 1, ?)
    `);

    const now = Math.floor(Date.now() / 1000);
    const result = stmt.run(
      input.guildId,
      input.channelId,
      input.type,
      input.cronExpression ?? null,
      input.runAt ?? null,
      input.message,
      input.mention,
      input.createdBy,
      now
    );

    return {
      id: Number(result.lastInsertRowid),
      guild_id: input.guildId,
      channel_id: input.channelId,
      type: input.type,
      cron_expression: input.cronExpression ?? null,
      run_at: input.runAt ?? null,
      message: input.message,
      mention: input.mention,
      created_by: input.createdBy,
      is_active: 1,
      created_at: now,
    };
  }

  listActiveNotificationsByGuild(guildId: string): Notification[] {
    const stmt = db.prepare(`
      SELECT * FROM notifications
      WHERE guild_id = ? AND is_active = 1
      ORDER BY created_at DESC
    `);
    return stmt.all(guildId) as Notification[];
  }

  getNotificationById(id: number): Notification | undefined {
    const stmt = db.prepare(`
      SELECT * FROM notifications WHERE id = ?
    `);
    return stmt.get(id) as Notification | undefined;
  }

  deactivateNotification(id: number, guildId: string): boolean {
    const stmt = db.prepare(`
      UPDATE notifications SET is_active = 0 WHERE id = ? AND guild_id = ? AND is_active = 1
    `);
    const res = stmt.run(id, guildId);
    return res.changes > 0;
  }

  findActiveCron(): Notification[] {
    const stmt = db.prepare(`
      SELECT * FROM notifications
      WHERE is_active = 1 AND type = 'cron'
    `);
    return stmt.all() as Notification[];
  }

  findDueOnce(nowSeconds: number): Notification[] {
    // Option A from the requirement: poll DB roughly every minute.
    const stmt = db.prepare(`
      SELECT * FROM notifications
      WHERE is_active = 1 AND type = 'once' AND run_at IS NOT NULL AND run_at <= ?
    `);
    return stmt.all(nowSeconds) as Notification[];
  }

  markAsExecuted(id: number): void {
    const stmt = db.prepare(`
      UPDATE notifications SET is_active = 0 WHERE id = ?
    `);
    stmt.run(id);
  }

  addLog(notificationId: number, status: string): void {
    const stmt = db.prepare(`
      INSERT INTO notification_logs (notification_id, sent_at, status)
      VALUES (?, ?, ?)
    `);
    const now = Math.floor(Date.now() / 1000);
    stmt.run(notificationId, now, status);
  }
}

export const notificationService = new NotificationService();
