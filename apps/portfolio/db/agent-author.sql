INSERT OR IGNORE INTO users (id, name, email, email_verified, password_hash, created_at, updated_at)
SELECT 'ai-writer', 'Kane''s AI Writer', 'ai-writer@agent.invalid', NULL, NULL, unixepoch() * 1000, unixepoch() * 1000
WHERE EXISTS (SELECT 1 FROM users);
