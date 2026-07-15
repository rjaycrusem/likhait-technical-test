-- Rails migrations and db/seeds.rb are the authoritative schema and seed sources.
-- This file only ensures the development database exists before Rails starts.
CREATE DATABASE IF NOT EXISTS expense_system_development
  CHARACTER SET utf8mb4
  COLLATE utf8mb4_unicode_ci;

CREATE DATABASE IF NOT EXISTS expense_system_test
  CHARACTER SET utf8mb4
  COLLATE utf8mb4_unicode_ci;

GRANT ALL PRIVILEGES ON expense_system_test.* TO 'expense_user'@'%';
FLUSH PRIVILEGES;
