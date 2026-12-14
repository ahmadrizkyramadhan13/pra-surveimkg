-- CreateIndex (harus sebelum DropIndex: indeks dibutuhkan oleh FK surveyId)
CREATE INDEX `SurveyTeamMember_surveyId_idx` ON `SurveyTeamMember`(`surveyId`);

-- DropIndex
DROP INDEX `SurveyTeamMember_surveyId_memberNip_key` ON `SurveyTeamMember`;

-- AlterTable
ALTER TABLE `MainEquipmentUnit` ADD COLUMN `division` VARCHAR(191) NOT NULL DEFAULT 'METEOROLOGI',
    ADD COLUMN `matra` VARCHAR(191) NOT NULL DEFAULT 'DARAT',
    MODIFY `condition` ENUM('BAIK', 'RUSAK', 'HILANG') NOT NULL DEFAULT 'BAIK',
    MODIFY `availability` ENUM('TERSEDIA', 'DIPINJAM', 'DALAM_PERBAIKAN', 'HILANG') NOT NULL DEFAULT 'TERSEDIA';

-- AlterTable
ALTER TABLE `SupportEquipmentCatalog` MODIFY `unit` VARCHAR(191) NOT NULL DEFAULT 'Set';

-- AlterTable
ALTER TABLE `Survey` ADD COLUMN `city` VARCHAR(191) NULL,
    ADD COLUMN `district` VARCHAR(191) NULL,
    ADD COLUMN `division` VARCHAR(191) NOT NULL DEFAULT 'METEOROLOGI',
    ADD COLUMN `locationDetail` TEXT NULL,
    ADD COLUMN `matras` VARCHAR(191) NOT NULL DEFAULT '["DARAT"]',
    ADD COLUMN `province` VARCHAR(191) NULL;

-- AlterTable
ALTER TABLE `SurveyDocument` MODIFY `docType` ENUM('APPROVAL_LETTER', 'BMN_EXIT_PERMIT', 'REQUEST_LETTER', 'PKS_DOCUMENT') NOT NULL,
    MODIFY `fileUrl` VARCHAR(191) NULL,
    MODIFY `isUploaded` BOOLEAN NOT NULL DEFAULT false;

-- AlterTable
ALTER TABLE `SurveyMainItem` MODIFY `returnCondition` ENUM('BAIK', 'RUSAK', 'HILANG') NULL;

-- AlterTable
ALTER TABLE `SurveyTeamMember` ADD COLUMN `institution` VARCHAR(191) NULL DEFAULT 'BMKG',
    MODIFY `memberNip` VARCHAR(191) NULL;

-- CreateTable
CREATE TABLE `post_surveys` (
    `id` INTEGER NOT NULL AUTO_INCREMENT,
    `surveyCode` VARCHAR(191) NOT NULL,
    `title` VARCHAR(191) NOT NULL,
    `stationCode` VARCHAR(191) NULL,
    `locationName` VARCHAR(191) NOT NULL,
    `province` VARCHAR(191) NULL,
    `city` VARCHAR(191) NULL,
    `district` VARCHAR(191) NULL,
    `locationDetail` TEXT NULL,
    `latitude` DOUBLE NOT NULL,
    `longitude` DOUBLE NOT NULL,
    `plannedDeparture` DATETIME(3) NULL,
    `plannedReturn` DATETIME(3) NULL,
    `actualDeparture` DATETIME(3) NOT NULL,
    `actualReturn` DATETIME(3) NOT NULL,
    `durationDays` INTEGER NOT NULL,
    `teamSummary` TEXT NOT NULL,
    `fieldNotes` TEXT NOT NULL,
    `status` ENUM('DRAFT', 'PROCESSED', 'REVISION', 'VERIFIED') NOT NULL DEFAULT 'DRAFT',
    `revisionNote` TEXT NULL,
    `pdfReportUrl` VARCHAR(191) NULL,
    `pdfGeneratedAt` DATETIME(3) NULL,
    `createdById` INTEGER NOT NULL,
    `verifiedById` INTEGER NULL,
    `verifiedAt` DATETIME(3) NULL,
    `createdAt` DATETIME(3) NOT NULL DEFAULT CURRENT_TIMESTAMP(3),
    `updatedAt` DATETIME(3) NOT NULL,

    UNIQUE INDEX `post_surveys_surveyCode_key`(`surveyCode`),
    INDEX `post_surveys_status_idx`(`status`),
    INDEX `post_surveys_province_idx`(`province`),
    INDEX `post_surveys_createdById_idx`(`createdById`),
    PRIMARY KEY (`id`)
) DEFAULT CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;

-- CreateTable
CREATE TABLE `post_survey_photos` (
    `id` INTEGER NOT NULL AUTO_INCREMENT,
    `surveyId` INTEGER NOT NULL,
    `fileName` VARCHAR(191) NOT NULL,
    `filePath` VARCHAR(191) NOT NULL,
    `mimeType` VARCHAR(191) NOT NULL,
    `fileSize` INTEGER NOT NULL,
    `caption` VARCHAR(300) NOT NULL,
    `takenAt` DATETIME(3) NULL,
    `uploadedById` INTEGER NOT NULL,
    `createdAt` DATETIME(3) NOT NULL DEFAULT CURRENT_TIMESTAMP(3),

    PRIMARY KEY (`id`)
) DEFAULT CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;

-- CreateTable
CREATE TABLE `post_parameter_masters` (
    `id` INTEGER NOT NULL AUTO_INCREMENT,
    `code` VARCHAR(191) NOT NULL,
    `name` VARCHAR(191) NOT NULL,
    `unit` VARCHAR(191) NOT NULL,
    `description` TEXT NULL,
    `isActive` BOOLEAN NOT NULL DEFAULT true,
    `createdAt` DATETIME(3) NOT NULL DEFAULT CURRENT_TIMESTAMP(3),
    `updatedAt` DATETIME(3) NOT NULL,

    UNIQUE INDEX `post_parameter_masters_code_key`(`code`),
    PRIMARY KEY (`id`)
) DEFAULT CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;

-- CreateTable
CREATE TABLE `post_raw_datasets` (
    `id` INTEGER NOT NULL AUTO_INCREMENT,
    `surveyId` INTEGER NOT NULL,
    `parameterId` INTEGER NOT NULL,
    `equipmentCode` VARCHAR(191) NULL,
    `instrumentName` VARCHAR(191) NULL,
    `standardName` VARCHAR(191) NULL,
    `originalFileName` VARCHAR(191) NOT NULL,
    `storedFilePath` VARCHAR(191) NOT NULL,
    `fileSize` INTEGER NOT NULL,
    `sha256Hash` VARCHAR(191) NOT NULL,
    `rowCount` INTEGER NOT NULL,
    `metricsJson` JSON NOT NULL,
    `chartSeriesJson` JSON NOT NULL,
    `sampleRowsJson` JSON NOT NULL,
    `uploadedById` INTEGER NOT NULL,
    `createdAt` DATETIME(3) NOT NULL DEFAULT CURRENT_TIMESTAMP(3),
    `updatedAt` DATETIME(3) NOT NULL,

    PRIMARY KEY (`id`)
) DEFAULT CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;

-- CreateTable
CREATE TABLE `post_station_masters` (
    `id` INTEGER NOT NULL AUTO_INCREMENT,
    `stationCode` VARCHAR(191) NOT NULL,
    `name` VARCHAR(191) NOT NULL,
    `province` VARCHAR(191) NULL,
    `city` VARCHAR(191) NULL,
    `latitude` DOUBLE NOT NULL,
    `longitude` DOUBLE NOT NULL,
    `elevation` DOUBLE NULL,
    `isActive` BOOLEAN NOT NULL DEFAULT true,
    `createdAt` DATETIME(3) NOT NULL DEFAULT CURRENT_TIMESTAMP(3),
    `updatedAt` DATETIME(3) NOT NULL,

    UNIQUE INDEX `post_station_masters_stationCode_key`(`stationCode`),
    PRIMARY KEY (`id`)
) DEFAULT CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;

-- CreateTable
CREATE TABLE `post_audit_logs` (
    `id` INTEGER NOT NULL AUTO_INCREMENT,
    `surveyId` INTEGER NULL,
    `actorId` INTEGER NOT NULL,
    `action` VARCHAR(191) NOT NULL,
    `entityType` VARCHAR(191) NULL,
    `entityId` VARCHAR(191) NULL,
    `detailsJson` JSON NULL,
    `createdAt` DATETIME(3) NOT NULL DEFAULT CURRENT_TIMESTAMP(3),

    PRIMARY KEY (`id`)
) DEFAULT CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;

-- AddForeignKey
ALTER TABLE `post_surveys` ADD CONSTRAINT `post_surveys_createdById_fkey` FOREIGN KEY (`createdById`) REFERENCES `User`(`id`) ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE `post_surveys` ADD CONSTRAINT `post_surveys_verifiedById_fkey` FOREIGN KEY (`verifiedById`) REFERENCES `User`(`id`) ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE `post_survey_photos` ADD CONSTRAINT `post_survey_photos_surveyId_fkey` FOREIGN KEY (`surveyId`) REFERENCES `post_surveys`(`id`) ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE `post_survey_photos` ADD CONSTRAINT `post_survey_photos_uploadedById_fkey` FOREIGN KEY (`uploadedById`) REFERENCES `User`(`id`) ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE `post_raw_datasets` ADD CONSTRAINT `post_raw_datasets_surveyId_fkey` FOREIGN KEY (`surveyId`) REFERENCES `post_surveys`(`id`) ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE `post_raw_datasets` ADD CONSTRAINT `post_raw_datasets_parameterId_fkey` FOREIGN KEY (`parameterId`) REFERENCES `post_parameter_masters`(`id`) ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE `post_raw_datasets` ADD CONSTRAINT `post_raw_datasets_uploadedById_fkey` FOREIGN KEY (`uploadedById`) REFERENCES `User`(`id`) ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE `post_audit_logs` ADD CONSTRAINT `post_audit_logs_surveyId_fkey` FOREIGN KEY (`surveyId`) REFERENCES `post_surveys`(`id`) ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE `post_audit_logs` ADD CONSTRAINT `post_audit_logs_actorId_fkey` FOREIGN KEY (`actorId`) REFERENCES `User`(`id`) ON DELETE RESTRICT ON UPDATE CASCADE;
