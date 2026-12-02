-- CreateTable
CREATE TABLE `produksi_telur` (
    `id` INTEGER NOT NULL AUTO_INCREMENT,
    `kandang_id` INTEGER NOT NULL,
    `tanggal` DATE NOT NULL,
    `umur_ayam` INTEGER NOT NULL,
    `jumlah_ayam` INTEGER NOT NULL,
    `jumlah_ayam_pengadaan` INTEGER NOT NULL,
    `user_creator_id` INTEGER NULL,
    `created_at` DATETIME(3) NOT NULL DEFAULT CURRENT_TIMESTAMP(3),
    `updated_at` DATETIME(3) NOT NULL,

    INDEX `produksi_telur_tanggal_idx`(`tanggal`),
    UNIQUE INDEX `produksi_telur_kandang_id_tanggal_key`(`kandang_id`, `tanggal`),
    PRIMARY KEY (`id`)
) DEFAULT CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;

-- CreateTable
CREATE TABLE `produksi_telur_item` (
    `id` INTEGER NOT NULL AUTO_INCREMENT,
    `produksi_telur_id` INTEGER NOT NULL,
    `flock_id` INTEGER NOT NULL,
    `jumlah_telur_bagus` INTEGER NOT NULL,
    `jumlah_telur_putih` INTEGER NOT NULL,
    `jumlah_telur_reject` INTEGER NOT NULL,
    `berat_telur_bagus` DECIMAL(10, 3) NOT NULL,
    `berat_telur_putih` DECIMAL(10, 3) NOT NULL,
    `berat_telur_reject` DECIMAL(10, 3) NOT NULL,
    `created_at` DATETIME(3) NOT NULL DEFAULT CURRENT_TIMESTAMP(3),
    `updated_at` DATETIME(3) NOT NULL,

    UNIQUE INDEX `produksi_telur_item_produksi_telur_id_flock_id_key`(`produksi_telur_id`, `flock_id`),
    PRIMARY KEY (`id`)
) DEFAULT CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;

-- AddForeignKey
ALTER TABLE `produksi_telur` ADD CONSTRAINT `produksi_telur_kandang_id_fkey` FOREIGN KEY (`kandang_id`) REFERENCES `kandangs`(`id`) ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE `produksi_telur` ADD CONSTRAINT `produksi_telur_user_creator_id_fkey` FOREIGN KEY (`user_creator_id`) REFERENCES `users`(`id`) ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE `produksi_telur_item` ADD CONSTRAINT `produksi_telur_item_produksi_telur_id_fkey` FOREIGN KEY (`produksi_telur_id`) REFERENCES `produksi_telur`(`id`) ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE `produksi_telur_item` ADD CONSTRAINT `produksi_telur_item_flock_id_fkey` FOREIGN KEY (`flock_id`) REFERENCES `flocks`(`id`) ON DELETE RESTRICT ON UPDATE CASCADE;
