-- CreateTable
CREATE TABLE `sampling_bobot_ayam` (
    `id` INTEGER NOT NULL AUTO_INCREMENT,
    `kandang_id` INTEGER NOT NULL,
    `pencatat_user_id` INTEGER NULL,
    `tanggal` DATE NOT NULL,
    `umur` INTEGER NOT NULL,
    `jumlah_ayam_saat_ini` INTEGER NOT NULL,
    `created_at` DATETIME(3) NOT NULL DEFAULT CURRENT_TIMESTAMP(3),
    `updated_at` DATETIME(3) NOT NULL,

    INDEX `sampling_bobot_ayam_tanggal_idx`(`tanggal`),
    UNIQUE INDEX `sampling_bobot_ayam_kandang_id_tanggal_key`(`kandang_id`, `tanggal`),
    PRIMARY KEY (`id`)
) DEFAULT CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;

-- CreateTable
CREATE TABLE `sampling_bobot_ayam_per_ekor` (
    `id` INTEGER NOT NULL AUTO_INCREMENT,
    `sampling_bobot_ayam_id` INTEGER NOT NULL,
    `bobot_per_kg` DECIMAL(8, 3) NOT NULL,

    INDEX `sampling_bobot_ayam_per_ekor_sampling_bobot_ayam_id_idx`(`sampling_bobot_ayam_id`),
    PRIMARY KEY (`id`)
) DEFAULT CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;

-- AddForeignKey
ALTER TABLE `sampling_bobot_ayam` ADD CONSTRAINT `sampling_bobot_ayam_kandang_id_fkey` FOREIGN KEY (`kandang_id`) REFERENCES `kandangs`(`id`) ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE `sampling_bobot_ayam` ADD CONSTRAINT `sampling_bobot_ayam_pencatat_user_id_fkey` FOREIGN KEY (`pencatat_user_id`) REFERENCES `users`(`id`) ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE `sampling_bobot_ayam_per_ekor` ADD CONSTRAINT `sampling_bobot_ayam_per_ekor_sampling_bobot_ayam_id_fkey` FOREIGN KEY (`sampling_bobot_ayam_id`) REFERENCES `sampling_bobot_ayam`(`id`) ON DELETE CASCADE ON UPDATE CASCADE;
