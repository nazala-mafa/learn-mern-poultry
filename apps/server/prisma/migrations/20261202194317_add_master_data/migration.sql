-- CreateTable
CREATE TABLE `jenis_pakan` (
    `id` INTEGER NOT NULL AUTO_INCREMENT,
    `nama` VARCHAR(100) NOT NULL,
    `created_at` DATETIME(3) NOT NULL DEFAULT CURRENT_TIMESTAMP(3),
    `updated_at` DATETIME(3) NOT NULL,

    UNIQUE INDEX `jenis_pakan_nama_key`(`nama`),
    PRIMARY KEY (`id`)
) DEFAULT CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;

-- CreateTable
CREATE TABLE `jenis_treatment` (
    `id` INTEGER NOT NULL AUTO_INCREMENT,
    `nama` VARCHAR(100) NOT NULL,
    `created_at` DATETIME(3) NOT NULL DEFAULT CURRENT_TIMESTAMP(3),
    `updated_at` DATETIME(3) NOT NULL,

    UNIQUE INDEX `jenis_treatment_nama_key`(`nama`),
    PRIMARY KEY (`id`)
) DEFAULT CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;

-- CreateTable
CREATE TABLE `metode_treatment` (
    `id` INTEGER NOT NULL AUTO_INCREMENT,
    `nama` VARCHAR(100) NOT NULL,
    `created_at` DATETIME(3) NOT NULL DEFAULT CURRENT_TIMESTAMP(3),
    `updated_at` DATETIME(3) NOT NULL,

    UNIQUE INDEX `metode_treatment_nama_key`(`nama`),
    PRIMARY KEY (`id`)
) DEFAULT CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;

-- CreateTable
CREATE TABLE `customer_ayam_afkir` (
    `id` INTEGER NOT NULL AUTO_INCREMENT,
    `nama` VARCHAR(100) NOT NULL,
    `telepon` VARCHAR(20) NULL,
    `alamat` VARCHAR(500) NULL,
    `catatan` VARCHAR(500) NULL,
    `aktif` BOOLEAN NOT NULL DEFAULT true,
    `created_at` DATETIME(3) NOT NULL DEFAULT CURRENT_TIMESTAMP(3),
    `updated_at` DATETIME(3) NOT NULL,

    UNIQUE INDEX `customer_ayam_afkir_nama_key`(`nama`),
    PRIMARY KEY (`id`)
) DEFAULT CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;

-- Initial rows, copied from the SPMS master data.
INSERT INTO `jenis_pakan` (`nama`, `updated_at`) VALUES
  ('Pakan Grower', NOW(3)), ('Pakan Layer', NOW(3)), ('Pakan Layer Omega', NOW(3)),
  ('Pakan Pre-Layer', NOW(3)), ('Pakan Jadi Layer Omega', NOW(3)), ('Pakan Jadi Layer Biasa', NOW(3));
INSERT INTO `jenis_treatment` (`nama`, `updated_at`) VALUES
  ('Antibiotik dan Obat', NOW(3)), ('Vaksin', NOW(3)), ('Vitamin dan/atau Mineral', NOW(3)), ('Disinfektan', NOW(3));
INSERT INTO `metode_treatment` (`nama`, `updated_at`) VALUES
  ('Pakan', NOW(3)), ('Minum', NOW(3)), ('Suntik', NOW(3)), ('Semprot', NOW(3));
