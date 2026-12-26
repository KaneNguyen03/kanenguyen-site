CREATE TABLE IF NOT EXISTS writer_check_reports (
  post_id TEXT PRIMARY KEY NOT NULL,
  passed INTEGER NOT NULL,
  content_sha256 TEXT NOT NULL,
  report TEXT NOT NULL,
  created_at INTEGER NOT NULL
);
