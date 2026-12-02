-- CreateTable
CREATE TABLE `pengadaan_ayam` (
    `id` INTEGER NOT NULL AUTO_INCREMENT,
    `kandang_id` INTEGER NOT NULL,
    `user_creator_id` INTEGER NULL,
    `tanggal` DATE NOT NULL,
    `kondisi_ayam` VARCHAR(255) NOT NULL,
    `umur_ayam` INTEGER NOT NULL,
    `penyesuaian_hari_umur_ayam` INTEGER NOT NULL DEFAULT 0,
    `jumlah_ayam_datang` INTEGER NOT NULL,
    `jumlah_ayam_mati` INTEGER NOT NULL DEFAULT 0,
    `jumlah_ayam_sakit` INTEGER NOT NULL DEFAULT 0,
    `catatan` TEXT NULL,
    `created_at` DATETIME(3) NOT NULL DEFAULT CURRENT_TIMESTAMP(3),
    `updated_at` DATETIME(3) NOT NULL,

    INDEX `pengadaan_ayam_tanggal_idx`(`tanggal`),
    UNIQUE INDEX `pengadaan_ayam_kandang_id_tanggal_key`(`kandang_id`, `tanggal`),
    PRIMARY KEY (`id`)
) DEFAULT CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;

-- CreateTable
CREATE TABLE `pengadaan_ayam_distribusi` (
    `id` INTEGER NOT NULL AUTO_INCREMENT,
    `pengadaan_ayam_id` INTEGER NOT NULL,
    `flock_id` INTEGER NOT NULL,
    `pipe_id` INTEGER NOT NULL,
    `jumlah_ayam` INTEGER NOT NULL,

    UNIQUE INDEX `pengadaan_ayam_distribusi_pengadaan_ayam_id_pipe_id_key`(`pengadaan_ayam_id`, `pipe_id`),
    PRIMARY KEY (`id`)
) DEFAULT CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;

-- CreateTable
CREATE TABLE `pengadaan_ayam_berkas` (
    `id` INTEGER NOT NULL AUTO_INCREMENT,
    `pengadaan_ayam_id` INTEGER NOT NULL,
    `jenis` ENUM('SUPPLIER', 'DOKUMENTASI') NOT NULL,
    `nama` VARCHAR(255) NOT NULL,
    `uri` VARCHAR(500) NOT NULL,
    `created_at` DATETIME(3) NOT NULL DEFAULT CURRENT_TIMESTAMP(3),

    INDEX `pengadaan_ayam_berkas_pengadaan_ayam_id_idx`(`pengadaan_ayam_id`),
    PRIMARY KEY (`id`)
) DEFAULT CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;

-- CreateTable
CREATE TABLE `populasi_ayam` (
    `id` INTEGER NOT NULL AUTO_INCREMENT,
    `pengadaan_ayam_distribusi_id` INTEGER NULL,
    `pic_user_id` INTEGER NULL,
    `tanggal` DATE NOT NULL,
    `kandang_id` INTEGER NOT NULL,
    `flock_id` INTEGER NOT NULL,
    `pipe_id` INTEGER NOT NULL,
    `umur_ayam_record` INTEGER NOT NULL,
    `ayam_sehat` INTEGER NOT NULL DEFAULT 0,
    `ayam_mati` INTEGER NOT NULL DEFAULT 0,
    `ayam_afkir` INTEGER NOT NULL DEFAULT 0,
    `ayam_masuk_karantina` INTEGER NOT NULL DEFAULT 0,
    `ayam_keluar_karantina` INTEGER NOT NULL DEFAULT 0,
    `created_at` DATETIME(3) NOT NULL DEFAULT CURRENT_TIMESTAMP(3),
    `updated_at` DATETIME(3) NOT NULL,

    INDEX `populasi_ayam_kandang_id_tanggal_idx`(`kandang_id`, `tanggal`),
    UNIQUE INDEX `populasi_ayam_pipe_id_tanggal_key`(`pipe_id`, `tanggal`),
    PRIMARY KEY (`id`)
) DEFAULT CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;

-- CreateTable
CREATE TABLE `ayam_pindah` (
    `id` INTEGER NOT NULL AUTO_INCREMENT,
    `populasi_ayam_id` INTEGER NOT NULL,
    `tujuan_pipe_id` INTEGER NOT NULL,
    `jumlah_perubahan` INTEGER NOT NULL,

    INDEX `ayam_pindah_populasi_ayam_id_idx`(`populasi_ayam_id`),
    PRIMARY KEY (`id`)
) DEFAULT CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;

-- CreateTable
CREATE TABLE `ayam_afkir` (
    `id` INTEGER NOT NULL AUTO_INCREMENT,
    `kandang_id` INTEGER NOT NULL,
    `tanggal` DATE NOT NULL,
    `umur_ayam` INTEGER NOT NULL,
    `pic_user_id` INTEGER NULL,
    `customer_ayam_afkir_id` INTEGER NULL,
    `harga_jual` DECIMAL(15, 2) NULL,
    `penyebab_afkir` VARCHAR(500) NULL,
    `created_at` DATETIME(3) NOT NULL DEFAULT CURRENT_TIMESTAMP(3),
    `updated_at` DATETIME(3) NOT NULL,

    UNIQUE INDEX `ayam_afkir_kandang_id_tanggal_key`(`kandang_id`, `tanggal`),
    PRIMARY KEY (`id`)
) DEFAULT CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;

-- CreateTable
CREATE TABLE `karantina_ayam` (
    `id` INTEGER NOT NULL AUTO_INCREMENT,
    `kandang_id` INTEGER NOT NULL,
    `tanggal` DATE NOT NULL,
    `pic_user_id` INTEGER NULL,
    `total_ayam_karantina` INTEGER NOT NULL DEFAULT 0,
    `ayam_mati` INTEGER NOT NULL DEFAULT 0,
    `ayam_afkir` INTEGER NOT NULL DEFAULT 0,
    `pemberian_pakan` DECIMAL(8, 2) NOT NULL DEFAULT 0,
    `sisa_pakan` DECIMAL(8, 2) NOT NULL DEFAULT 0,
    `jumlah_telur_bagus` INTEGER NOT NULL DEFAULT 0,
    `jumlah_telur_retak` INTEGER NOT NULL DEFAULT 0,
    `jumlah_telur_rusak` INTEGER NOT NULL DEFAULT 0,
    `berat_telur_bagus` INTEGER NOT NULL DEFAULT 0,
    `berat_telur_retak` INTEGER NOT NULL DEFAULT 0,
    `berat_telur_rusak` INTEGER NOT NULL DEFAULT 0,
    `pengobatan_yang_dilakukan` VARCHAR(255) NULL,
    `jumlah_ayam_diobati` INTEGER NOT NULL DEFAULT 0,
    `penyemprotan` VARCHAR(255) NULL,
    `vaksin` VARCHAR(255) NULL,
    `catatan` VARCHAR(500) NULL,
    `created_at` DATETIME(3) NOT NULL DEFAULT CURRENT_TIMESTAMP(3),
    `updated_at` DATETIME(3) NOT NULL,

    UNIQUE INDEX `karantina_ayam_kandang_id_tanggal_key`(`kandang_id`, `tanggal`),
    PRIMARY KEY (`id`)
) DEFAULT CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;

-- AddForeignKey
ALTER TABLE `pengadaan_ayam` ADD CONSTRAINT `pengadaan_ayam_kandang_id_fkey` FOREIGN KEY (`kandang_id`) REFERENCES `kandangs`(`id`) ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE `pengadaan_ayam` ADD CONSTRAINT `pengadaan_ayam_user_creator_id_fkey` FOREIGN KEY (`user_creator_id`) REFERENCES `users`(`id`) ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE `pengadaan_ayam_distribusi` ADD CONSTRAINT `pengadaan_ayam_distribusi_pengadaan_ayam_id_fkey` FOREIGN KEY (`pengadaan_ayam_id`) REFERENCES `pengadaan_ayam`(`id`) ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE `pengadaan_ayam_distribusi` ADD CONSTRAINT `pengadaan_ayam_distribusi_flock_id_fkey` FOREIGN KEY (`flock_id`) REFERENCES `flocks`(`id`) ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE `pengadaan_ayam_distribusi` ADD CONSTRAINT `pengadaan_ayam_distribusi_pipe_id_fkey` FOREIGN KEY (`pipe_id`) REFERENCES `pipas`(`id`) ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE `pengadaan_ayam_berkas` ADD CONSTRAINT `pengadaan_ayam_berkas_pengadaan_ayam_id_fkey` FOREIGN KEY (`pengadaan_ayam_id`) REFERENCES `pengadaan_ayam`(`id`) ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE `populasi_ayam` ADD CONSTRAINT `populasi_ayam_pengadaan_ayam_distribusi_id_fkey` FOREIGN KEY (`pengadaan_ayam_distribusi_id`) REFERENCES `pengadaan_ayam_distribusi`(`id`) ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE `populasi_ayam` ADD CONSTRAINT `populasi_ayam_pic_user_id_fkey` FOREIGN KEY (`pic_user_id`) REFERENCES `users`(`id`) ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE `populasi_ayam` ADD CONSTRAINT `populasi_ayam_kandang_id_fkey` FOREIGN KEY (`kandang_id`) REFERENCES `kandangs`(`id`) ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE `populasi_ayam` ADD CONSTRAINT `populasi_ayam_flock_id_fkey` FOREIGN KEY (`flock_id`) REFERENCES `flocks`(`id`) ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE `populasi_ayam` ADD CONSTRAINT `populasi_ayam_pipe_id_fkey` FOREIGN KEY (`pipe_id`) REFERENCES `pipas`(`id`) ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE `ayam_pindah` ADD CONSTRAINT `ayam_pindah_populasi_ayam_id_fkey` FOREIGN KEY (`populasi_ayam_id`) REFERENCES `populasi_ayam`(`id`) ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE `ayam_pindah` ADD CONSTRAINT `ayam_pindah_tujuan_pipe_id_fkey` FOREIGN KEY (`tujuan_pipe_id`) REFERENCES `pipas`(`id`) ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE `ayam_afkir` ADD CONSTRAINT `ayam_afkir_kandang_id_fkey` FOREIGN KEY (`kandang_id`) REFERENCES `kandangs`(`id`) ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE `ayam_afkir` ADD CONSTRAINT `ayam_afkir_pic_user_id_fkey` FOREIGN KEY (`pic_user_id`) REFERENCES `users`(`id`) ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE `ayam_afkir` ADD CONSTRAINT `ayam_afkir_customer_ayam_afkir_id_fkey` FOREIGN KEY (`customer_ayam_afkir_id`) REFERENCES `customer_ayam_afkir`(`id`) ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE `karantina_ayam` ADD CONSTRAINT `karantina_ayam_kandang_id_fkey` FOREIGN KEY (`kandang_id`) REFERENCES `kandangs`(`id`) ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE `karantina_ayam` ADD CONSTRAINT `karantina_ayam_pic_user_id_fkey` FOREIGN KEY (`pic_user_id`) REFERENCES `users`(`id`) ON DELETE RESTRICT ON UPDATE CASCADE;
