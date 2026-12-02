/*
  Warnings:

  - You are about to drop the `_FlockToTreatment` table. If the table is not empty, all the data it contains will be lost.
  - You are about to drop the `treatments` table. If the table is not empty, all the data it contains will be lost.

*/
-- DropForeignKey
ALTER TABLE `_FlockToTreatment` DROP FOREIGN KEY `_FlockToTreatment_A_fkey`;

-- DropForeignKey
ALTER TABLE `_FlockToTreatment` DROP FOREIGN KEY `_FlockToTreatment_B_fkey`;

-- DropForeignKey
ALTER TABLE `treatments` DROP FOREIGN KEY `treatments_jenis_id_fkey`;

-- DropForeignKey
ALTER TABLE `treatments` DROP FOREIGN KEY `treatments_kandang_id_fkey`;

-- DropForeignKey
ALTER TABLE `treatments` DROP FOREIGN KEY `treatments_metode_id_fkey`;

-- DropTable
DROP TABLE `_FlockToTreatment`;

-- DropTable
DROP TABLE `treatments`;

-- CreateTable
CREATE TABLE `treatment` (
    `id` INTEGER NOT NULL AUTO_INCREMENT,
    `kandang_id` INTEGER NOT NULL,
    `tanggal` DATE NOT NULL,
    `user_creator_id` INTEGER NULL,
    `created_at` DATETIME(3) NOT NULL DEFAULT CURRENT_TIMESTAMP(3),
    `updated_at` DATETIME(3) NOT NULL,

    INDEX `treatment_kandang_id_tanggal_idx`(`kandang_id`, `tanggal`),
    PRIMARY KEY (`id`)
) DEFAULT CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;

-- CreateTable
CREATE TABLE `treatment_jadwal` (
    `id` INTEGER NOT NULL AUTO_INCREMENT,
    `treatment_id` INTEGER NOT NULL,
    `jenis_treatment_id` INTEGER NOT NULL,
    `metode_treatment_id` INTEGER NOT NULL,
    `merk_ovk` VARCHAR(255) NOT NULL,
    `area` VARCHAR(255) NULL,
    `dosis` VARCHAR(255) NULL,
    `waktu` TIME(0) NOT NULL,
    `executed_at` TIME(0) NULL,
    `executed_by` INTEGER NULL,
    `cancelled_at` DATETIME(3) NULL,
    `cancelled_by` INTEGER NULL,
    `alasan_batal` TEXT NULL,
    `created_at` DATETIME(3) NOT NULL DEFAULT CURRENT_TIMESTAMP(3),
    `updated_at` DATETIME(3) NOT NULL,

    INDEX `treatment_jadwal_treatment_id_idx`(`treatment_id`),
    PRIMARY KEY (`id`)
) DEFAULT CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;

-- CreateTable
CREATE TABLE `treatment_jadwal_flock` (
    `id` INTEGER NOT NULL AUTO_INCREMENT,
    `treatment_jadwal_id` INTEGER NOT NULL,
    `flock_id` INTEGER NOT NULL,
    `executed_at` TIME(0) NULL,
    `executed_by` INTEGER NULL,
    `created_at` DATETIME(3) NOT NULL DEFAULT CURRENT_TIMESTAMP(3),
    `updated_at` DATETIME(3) NOT NULL,

    INDEX `treatment_jadwal_flock_treatment_jadwal_id_idx`(`treatment_jadwal_id`),
    INDEX `treatment_jadwal_flock_flock_id_idx`(`flock_id`),
    PRIMARY KEY (`id`)
) DEFAULT CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;

-- AddForeignKey
ALTER TABLE `treatment` ADD CONSTRAINT `treatment_kandang_id_fkey` FOREIGN KEY (`kandang_id`) REFERENCES `kandangs`(`id`) ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE `treatment` ADD CONSTRAINT `treatment_user_creator_id_fkey` FOREIGN KEY (`user_creator_id`) REFERENCES `users`(`id`) ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE `treatment_jadwal` ADD CONSTRAINT `treatment_jadwal_treatment_id_fkey` FOREIGN KEY (`treatment_id`) REFERENCES `treatment`(`id`) ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE `treatment_jadwal` ADD CONSTRAINT `treatment_jadwal_jenis_treatment_id_fkey` FOREIGN KEY (`jenis_treatment_id`) REFERENCES `jenis_treatment`(`id`) ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE `treatment_jadwal` ADD CONSTRAINT `treatment_jadwal_metode_treatment_id_fkey` FOREIGN KEY (`metode_treatment_id`) REFERENCES `metode_treatment`(`id`) ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE `treatment_jadwal` ADD CONSTRAINT `treatment_jadwal_executed_by_fkey` FOREIGN KEY (`executed_by`) REFERENCES `users`(`id`) ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE `treatment_jadwal` ADD CONSTRAINT `treatment_jadwal_cancelled_by_fkey` FOREIGN KEY (`cancelled_by`) REFERENCES `users`(`id`) ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE `treatment_jadwal_flock` ADD CONSTRAINT `treatment_jadwal_flock_treatment_jadwal_id_fkey` FOREIGN KEY (`treatment_jadwal_id`) REFERENCES `treatment_jadwal`(`id`) ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE `treatment_jadwal_flock` ADD CONSTRAINT `treatment_jadwal_flock_flock_id_fkey` FOREIGN KEY (`flock_id`) REFERENCES `flocks`(`id`) ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE `treatment_jadwal_flock` ADD CONSTRAINT `treatment_jadwal_flock_executed_by_fkey` FOREIGN KEY (`executed_by`) REFERENCES `users`(`id`) ON DELETE RESTRICT ON UPDATE CASCADE;
