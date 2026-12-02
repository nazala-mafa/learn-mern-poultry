-- CreateTable
CREATE TABLE `treatments` (
    `id` INTEGER NOT NULL AUTO_INCREMENT,
    `kandang_id` INTEGER NOT NULL,
    `tanggal` DATE NOT NULL,
    `waktu` VARCHAR(5) NOT NULL,
    `jenis_id` INTEGER NOT NULL,
    `metode_id` INTEGER NOT NULL,
    `merk_ovk` VARCHAR(100) NOT NULL,
    `area` VARCHAR(100) NOT NULL,
    `dosis` VARCHAR(100) NOT NULL,
    `selesai_at` DATETIME(3) NULL,
    `created_at` DATETIME(3) NOT NULL DEFAULT CURRENT_TIMESTAMP(3),
    `updated_at` DATETIME(3) NOT NULL,

    INDEX `treatments_kandang_id_tanggal_idx`(`kandang_id`, `tanggal`),
    PRIMARY KEY (`id`)
) DEFAULT CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;

-- CreateTable
CREATE TABLE `_FlockToTreatment` (
    `A` INTEGER NOT NULL,
    `B` INTEGER NOT NULL,

    UNIQUE INDEX `_FlockToTreatment_AB_unique`(`A`, `B`),
    INDEX `_FlockToTreatment_B_index`(`B`)
) DEFAULT CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;

-- AddForeignKey
ALTER TABLE `treatments` ADD CONSTRAINT `treatments_kandang_id_fkey` FOREIGN KEY (`kandang_id`) REFERENCES `kandangs`(`id`) ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE `treatments` ADD CONSTRAINT `treatments_jenis_id_fkey` FOREIGN KEY (`jenis_id`) REFERENCES `jenis_treatment`(`id`) ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE `treatments` ADD CONSTRAINT `treatments_metode_id_fkey` FOREIGN KEY (`metode_id`) REFERENCES `metode_treatment`(`id`) ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE `_FlockToTreatment` ADD CONSTRAINT `_FlockToTreatment_A_fkey` FOREIGN KEY (`A`) REFERENCES `flocks`(`id`) ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE `_FlockToTreatment` ADD CONSTRAINT `_FlockToTreatment_B_fkey` FOREIGN KEY (`B`) REFERENCES `treatments`(`id`) ON DELETE CASCADE ON UPDATE CASCADE;
