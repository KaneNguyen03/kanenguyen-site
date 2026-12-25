INSERT OR IGNORE INTO users (id, name, email, email_verified, password_hash, created_at, updated_at)
SELECT 'ai-writer', 'Kane''s AI Writer', 'ai-writer@agent.invalid', NULL, NULL, unixepoch() * 1000, unixepoch() * 1000
WHERE EXISTS (SELECT 1 FROM users);

INSERT OR IGNORE INTO ottablog_plugins (id, plugin_id, name, description, version, enabled, config, app_id, organization_id, created_at, updated_at)
SELECT 'blog-writer', 'blog-writer', 'Blog writer', 'While enabled, the writer''s key may create drafts and publish one post a UTC day.', '1.0.0', 0,
  '{"aiLine":{"en":"Written by AI from these sources and published after automatic checks, without a human review:","vi":"Bài này do AI viết từ các nguồn sau và được đăng sau khi qua các bước kiểm tra tự động, chưa qua người duyệt:"}}', 'portfolio', NULL, unixepoch() * 1000, unixepoch() * 1000
WHERE EXISTS (SELECT 1 FROM users WHERE id = 'ai-writer');
