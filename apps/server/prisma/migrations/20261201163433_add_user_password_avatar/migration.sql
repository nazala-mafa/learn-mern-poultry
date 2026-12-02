-- AlterTable
-- Existing rows get an empty (unusable) password hash; the default is dropped right after.
ALTER TABLE `users` ADD COLUMN `avatar_uri` VARCHAR(500) NULL,
    ADD COLUMN `password` VARCHAR(191) NOT NULL DEFAULT '';

ALTER TABLE `users` ALTER COLUMN `password` DROP DEFAULT;
