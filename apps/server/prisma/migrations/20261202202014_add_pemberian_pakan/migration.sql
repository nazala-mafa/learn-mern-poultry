-- CreateTable
CREATE TABLE `perhitungan_pakan` (
    `id` INTEGER NOT NULL AUTO_INCREMENT,
    `tanggal_pemberian_pakan` DATE NOT NULL,
    `umur_ayam` INTEGER NOT NULL,
    `user_creator_id` INTEGER NULL,
    `user_executor_id` INTEGER NULL,
    `jenis_pakan_id` INTEGER NOT NULL,
    `kandang_id` INTEGER NOT NULL,
    `proporsi_pemberian_pagi` DECIMAL(8, 2) NOT NULL,
    `proporsi_pemberian_sore` DECIMAL(8, 2) NOT NULL,
    `waktu_pemberian_pagi` TIME(0) NOT NULL,
    `waktu_pemberian_sore` TIME(0) NOT NULL,
    `catatan` TEXT NULL,
    `created_at` DATETIME(3) NOT NULL DEFAULT CURRENT_TIMESTAMP(3),
    `updated_at` DATETIME(3) NOT NULL,

    INDEX `perhitungan_pakan_tanggal_pemberian_pakan_idx`(`tanggal_pemberian_pakan`),
    UNIQUE INDEX `perhitungan_pakan_kandang_id_tanggal_pemberian_pakan_key`(`kandang_id`, `tanggal_pemberian_pakan`),
    PRIMARY KEY (`id`)
) DEFAULT CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;

-- CreateTable
CREATE TABLE `perhitungan_pakan_item` (
    `id` INTEGER NOT NULL AUTO_INCREMENT,
    `perhitungan_pakan_id` INTEGER NOT NULL,
    `flock_id` INTEGER NOT NULL,
    `pipe_id` INTEGER NOT NULL,
    `jumlah_ayam` INTEGER NOT NULL,
    `pemberian_pakan_per_ekor` INTEGER NOT NULL,
    `created_at` DATETIME(3) NOT NULL DEFAULT CURRENT_TIMESTAMP(3),
    `updated_at` DATETIME(3) NOT NULL,

    UNIQUE INDEX `perhitungan_pakan_item_perhitungan_pakan_id_pipe_id_key`(`perhitungan_pakan_id`, `pipe_id`),
    PRIMARY KEY (`id`)
) DEFAULT CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;

-- CreateTable
CREATE TABLE `pemberian_pakan_sisa_pakan` (
    `id` INTEGER NOT NULL AUTO_INCREMENT,
    `perhitungan_pakan_id` INTEGER NOT NULL,
    `flock_id` INTEGER NOT NULL,
    `sisa_pakan_per_flock_kg` DECIMAL(10, 2) NOT NULL,
    `created_at` DATETIME(3) NOT NULL DEFAULT CURRENT_TIMESTAMP(3),
    `updated_at` DATETIME(3) NOT NULL,

    UNIQUE INDEX `pemberian_pakan_sisa_pakan_perhitungan_pakan_id_flock_id_key`(`perhitungan_pakan_id`, `flock_id`),
    PRIMARY KEY (`id`)
) DEFAULT CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;

-- AddForeignKey
ALTER TABLE `perhitungan_pakan` ADD CONSTRAINT `perhitungan_pakan_user_creator_id_fkey` FOREIGN KEY (`user_creator_id`) REFERENCES `users`(`id`) ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE `perhitungan_pakan` ADD CONSTRAINT `perhitungan_pakan_user_executor_id_fkey` FOREIGN KEY (`user_executor_id`) REFERENCES `users`(`id`) ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE `perhitungan_pakan` ADD CONSTRAINT `perhitungan_pakan_jenis_pakan_id_fkey` FOREIGN KEY (`jenis_pakan_id`) REFERENCES `jenis_pakan`(`id`) ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE `perhitungan_pakan` ADD CONSTRAINT `perhitungan_pakan_kandang_id_fkey` FOREIGN KEY (`kandang_id`) REFERENCES `kandangs`(`id`) ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE `perhitungan_pakan_item` ADD CONSTRAINT `perhitungan_pakan_item_perhitungan_pakan_id_fkey` FOREIGN KEY (`perhitungan_pakan_id`) REFERENCES `perhitungan_pakan`(`id`) ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE `perhitungan_pakan_item` ADD CONSTRAINT `perhitungan_pakan_item_flock_id_fkey` FOREIGN KEY (`flock_id`) REFERENCES `flocks`(`id`) ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE `perhitungan_pakan_item` ADD CONSTRAINT `perhitungan_pakan_item_pipe_id_fkey` FOREIGN KEY (`pipe_id`) REFERENCES `pipas`(`id`) ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE `pemberian_pakan_sisa_pakan` ADD CONSTRAINT `pemberian_pakan_sisa_pakan_perhitungan_pakan_id_fkey` FOREIGN KEY (`perhitungan_pakan_id`) REFERENCES `perhitungan_pakan`(`id`) ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE `pemberian_pakan_sisa_pakan` ADD CONSTRAINT `pemberian_pakan_sisa_pakan_flock_id_fkey` FOREIGN KEY (`flock_id`) REFERENCES `flocks`(`id`) ON DELETE RESTRICT ON UPDATE CASCADE;
