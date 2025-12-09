export type NotificationType = "once" | "cron";

export interface Notification {
  id: number;
  guild_id: string;
  channel_id: string;
  type: NotificationType;
  cron_expression: string | null;
  run_at: number | null;
  message: string;
  mention: string; // "none" | "everyone" | roleId
  created_by: string;
  is_active: number;
  created_at: number;
}

export interface NotificationLog {
  id: number;
  notification_id: number;
  sent_at: number;
  status: string;
}
