import Database from "better-sqlite3";
import path from "node:path";
import { fileURLToPath } from "node:url";

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

const dbPath = path.join(__dirname, "../../data.sqlite");

const db = new Database(dbPath);

// Initialize tables if they don't exist.
db.exec(`
  CREATE TABLE IF NOT EXISTS notifications (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    guild_id TEXT,
    channel_id TEXT,
    type TEXT,
    cron_expression TEXT,
    run_at INTEGER,
    message TEXT,
    mention TEXT,
    created_by TEXT,
    is_active INTEGER,
    created_at INTEGER
  );

  CREATE TABLE IF NOT EXISTS notification_logs (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    notification_id INTEGER,
    sent_at INTEGER,
    status TEXT
  );
`);

export default db;
