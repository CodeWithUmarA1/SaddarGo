-- Add account credentials to existing SaddarGo database. Existing demo rows remain unchanged.
ALTER TABLE demo_users
 ADD COLUMN IF NOT EXISTS email VARCHAR(190) NULL,
 ADD COLUMN IF NOT EXISTS phone VARCHAR(16) NULL,
 ADD COLUMN IF NOT EXISTS area VARCHAR(100) NULL,
 ADD COLUMN IF NOT EXISTS password_hash VARCHAR(255) NULL,
 ADD COLUMN IF NOT EXISTS failed_logins SMALLINT UNSIGNED NOT NULL DEFAULT 0,
 ADD COLUMN IF NOT EXISTS locked_until DATETIME NULL,
 ADD UNIQUE INDEX IF NOT EXISTS uq_demo_users_email (email);
