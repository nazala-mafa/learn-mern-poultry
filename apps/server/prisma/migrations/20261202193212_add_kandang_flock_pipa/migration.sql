-- CreateTable
CREATE TABLE `kandangs` (
    `id` INTEGER NOT NULL AUTO_INCREMENT,
    `strain_id` INTEGER NOT NULL,
    `type` ENUM('internal', 'external') NOT NULL DEFAULT 'internal',
    `nama` VARCHAR(100) NOT NULL,
    `created_at` DATETIME(3) NOT NULL DEFAULT CURRENT_TIMESTAMP(3),
    `updated_at` DATETIME(3) NOT NULL,

    INDEX `kandangs_strain_id_idx`(`strain_id`),
    PRIMARY KEY (`id`)
) DEFAULT CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;

-- CreateTable
CREATE TABLE `kandangs_users` (
    `kandang_id` INTEGER NOT NULL,
    `user_id` INTEGER NOT NULL,

    INDEX `kandangs_users_user_id_idx`(`user_id`),
    PRIMARY KEY (`kandang_id`, `user_id`)
) DEFAULT CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;

-- CreateTable
CREATE TABLE `flocks` (
    `id` INTEGER NOT NULL AUTO_INCREMENT,
    `kandang_id` INTEGER NOT NULL,
    `nama` VARCHAR(120) NOT NULL,

    INDEX `flocks_kandang_id_idx`(`kandang_id`),
    PRIMARY KEY (`id`)
) DEFAULT CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;

-- CreateTable
CREATE TABLE `pipas` (
    `id` INTEGER NOT NULL AUTO_INCREMENT,
    `flock_id` INTEGER NOT NULL,
    `nama` VARCHAR(120) NOT NULL,
    `kapasitas` INTEGER NOT NULL,

    INDEX `pipas_flock_id_idx`(`flock_id`),
    PRIMARY KEY (`id`)
) DEFAULT CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;

-- AddForeignKey
ALTER TABLE `kandangs_users` ADD CONSTRAINT `kandangs_users_kandang_id_fkey` FOREIGN KEY (`kandang_id`) REFERENCES `kandangs`(`id`) ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE `kandangs_users` ADD CONSTRAINT `kandangs_users_user_id_fkey` FOREIGN KEY (`user_id`) REFERENCES `users`(`id`) ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE `flocks` ADD CONSTRAINT `flocks_kandang_id_fkey` FOREIGN KEY (`kandang_id`) REFERENCES `kandangs`(`id`) ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE `pipas` ADD CONSTRAINT `pipas_flock_id_fkey` FOREIGN KEY (`flock_id`) REFERENCES `flocks`(`id`) ON DELETE CASCADE ON UPDATE CASCADE;
