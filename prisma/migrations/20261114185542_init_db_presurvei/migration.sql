-- CreateTable
CREATE TABLE `User` (
    `id` INTEGER NOT NULL AUTO_INCREMENT,
    `nip` VARCHAR(191) NOT NULL,
    `name` VARCHAR(191) NOT NULL,
    `email` VARCHAR(191) NOT NULL,
    `passwordHash` VARCHAR(191) NOT NULL,
    `role` ENUM('USER', 'ADMIN') NOT NULL DEFAULT 'USER',
    `isActive` BOOLEAN NOT NULL DEFAULT true,
    `createdAt` DATETIME(3) NOT NULL DEFAULT CURRENT_TIMESTAMP(3),
    `updatedAt` DATETIME(3) NOT NULL,

    UNIQUE INDEX `User_nip_key`(`nip`),
    UNIQUE INDEX `User_email_key`(`email`),
    PRIMARY KEY (`id`)
) DEFAULT CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;

-- CreateTable
CREATE TABLE `Station` (
    `id` INTEGER NOT NULL AUTO_INCREMENT,
    `stationCode` VARCHAR(191) NOT NULL,
    `wmoId` VARCHAR(191) NULL,
    `locationName` VARCHAR(191) NOT NULL,
    `latitude` DOUBLE NOT NULL,
    `longitude` DOUBLE NOT NULL,
    `createdAt` DATETIME(3) NOT NULL DEFAULT CURRENT_TIMESTAMP(3),

    UNIQUE INDEX `Station_stationCode_key`(`stationCode`),
    UNIQUE INDEX `Station_wmoId_key`(`wmoId`),
    PRIMARY KEY (`id`)
) DEFAULT CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;

-- CreateTable
CREATE TABLE `MainEquipmentUnit` (
    `id` INTEGER NOT NULL AUTO_INCREMENT,
    `equipmentCode` VARCHAR(191) NOT NULL,
    `bmnNumber` VARCHAR(191) NULL,
    `name` VARCHAR(191) NOT NULL,
    `category` VARCHAR(191) NOT NULL,
    `photoUrl` VARCHAR(191) NOT NULL,
    `condition` ENUM('BAIK', 'RUSAK') NOT NULL DEFAULT 'BAIK',
    `availability` ENUM('TERSEDIA', 'DIPINJAM', 'DALAM_PERBAIKAN') NOT NULL DEFAULT 'TERSEDIA',
    `lastNotes` TEXT NULL,
    `createdAt` DATETIME(3) NOT NULL DEFAULT CURRENT_TIMESTAMP(3),
    `updatedAt` DATETIME(3) NOT NULL,

    UNIQUE INDEX `MainEquipmentUnit_equipmentCode_key`(`equipmentCode`),
    PRIMARY KEY (`id`)
) DEFAULT CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;

-- CreateTable
CREATE TABLE `SupportEquipmentCatalog` (
    `id` INTEGER NOT NULL AUTO_INCREMENT,
    `name` VARCHAR(191) NOT NULL,
    `photoUrl` VARCHAR(191) NOT NULL,
    `unit` VARCHAR(191) NOT NULL DEFAULT 'Unit',
    `totalStock` INTEGER NOT NULL,
    `availableQty` INTEGER NOT NULL,
    `createdAt` DATETIME(3) NOT NULL DEFAULT CURRENT_TIMESTAMP(3),
    `updatedAt` DATETIME(3) NOT NULL,

    UNIQUE INDEX `SupportEquipmentCatalog_name_key`(`name`),
    PRIMARY KEY (`id`)
) DEFAULT CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;

-- CreateTable
CREATE TABLE `Survey` (
    `id` INTEGER NOT NULL AUTO_INCREMENT,
    `surveyCode` VARCHAR(191) NOT NULL,
    `title` VARCHAR(191) NOT NULL,
    `status` ENUM('DRAFT', 'POSTPONED', 'WAITING_ADMIN_VERIFY', 'REVISION_REQUIRED', 'NEEDS_REVISION', 'ON_SURVEY', 'RETURN_CHECKED', 'COMPLETED') NOT NULL DEFAULT 'DRAFT',
    `stationId` INTEGER NULL,
    `stationCode` VARCHAR(191) NULL,
    `locationName` VARCHAR(191) NOT NULL,
    `latitude` DOUBLE NOT NULL,
    `longitude` DOUBLE NOT NULL,
    `plannedDeparture` DATETIME(3) NOT NULL,
    `plannedReturn` DATETIME(3) NOT NULL,
    `actualDeparture` DATETIME(3) NULL,
    `returnedAt` DATETIME(3) NULL,
    `scheduleNotes` TEXT NULL,
    `leaderName` VARCHAR(191) NOT NULL,
    `leaderNip` VARCHAR(191) NOT NULL,
    `createdById` INTEGER NOT NULL,
    `revisionNotes` TEXT NULL,
    `verifiedByAdminId` INTEGER NULL,
    `verifiedAt` DATETIME(3) NULL,
    `returnVerifiedById` INTEGER NULL,
    `returnCompletedAt` DATETIME(3) NULL,
    `createdAt` DATETIME(3) NOT NULL DEFAULT CURRENT_TIMESTAMP(3),
    `updatedAt` DATETIME(3) NOT NULL,

    UNIQUE INDEX `Survey_surveyCode_key`(`surveyCode`),
    INDEX `Survey_status_idx`(`status`),
    INDEX `Survey_plannedDeparture_plannedReturn_idx`(`plannedDeparture`, `plannedReturn`),
    PRIMARY KEY (`id`)
) DEFAULT CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;

-- CreateTable
CREATE TABLE `SurveyTeamMember` (
    `id` INTEGER NOT NULL AUTO_INCREMENT,
    `surveyId` INTEGER NOT NULL,
    `memberName` VARCHAR(191) NOT NULL,
    `memberNip` VARCHAR(191) NOT NULL,
    `roleInTeam` VARCHAR(191) NOT NULL DEFAULT 'Anggota Tim',

    UNIQUE INDEX `SurveyTeamMember_surveyId_memberNip_key`(`surveyId`, `memberNip`),
    PRIMARY KEY (`id`)
) DEFAULT CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;

-- CreateTable
CREATE TABLE `SurveyDocument` (
    `id` INTEGER NOT NULL AUTO_INCREMENT,
    `surveyId` INTEGER NOT NULL,
    `docType` ENUM('APPROVAL_LETTER', 'BMN_EXIT_PERMIT') NOT NULL,
    `documentNumber` VARCHAR(191) NULL,
    `fileUrl` VARCHAR(191) NOT NULL,
    `fileSizeByte` INTEGER NULL,
    `mimeType` VARCHAR(191) NULL,
    `isUploaded` BOOLEAN NOT NULL DEFAULT true,
    `isVerified` BOOLEAN NOT NULL DEFAULT false,
    `verifiedById` INTEGER NULL,
    `verifiedAt` DATETIME(3) NULL,
    `adminNotes` TEXT NULL,
    `uploadedAt` DATETIME(3) NOT NULL DEFAULT CURRENT_TIMESTAMP(3),

    UNIQUE INDEX `SurveyDocument_surveyId_docType_key`(`surveyId`, `docType`),
    PRIMARY KEY (`id`)
) DEFAULT CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;

-- CreateTable
CREATE TABLE `SurveyMainItem` (
    `id` INTEGER NOT NULL AUTO_INCREMENT,
    `surveyId` INTEGER NOT NULL,
    `mainUnitId` INTEGER NOT NULL,
    `preTestStatus` ENUM('BELUM_DIUJI', 'LOLOS', 'TERKENDALA') NOT NULL DEFAULT 'BELUM_DIUJI',
    `preTestNotes` TEXT NULL,
    `testedById` INTEGER NULL,
    `testedAt` DATETIME(3) NULL,
    `isReturned` BOOLEAN NOT NULL DEFAULT false,
    `returnCondition` ENUM('BAIK', 'RUSAK') NULL,
    `returnNotes` TEXT NULL,
    `returnedAt` DATETIME(3) NULL,

    UNIQUE INDEX `SurveyMainItem_surveyId_mainUnitId_key`(`surveyId`, `mainUnitId`),
    PRIMARY KEY (`id`)
) DEFAULT CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;

-- CreateTable
CREATE TABLE `SurveySupportItem` (
    `id` INTEGER NOT NULL AUTO_INCREMENT,
    `surveyId` INTEGER NOT NULL,
    `supportCatalogId` INTEGER NOT NULL,
    `qtyBrought` INTEGER NOT NULL,
    `preCheckStatus` ENUM('BELUM_DIUJI', 'SIAP', 'TERKENDALA') NOT NULL DEFAULT 'BELUM_DIUJI',
    `preCheckNotes` TEXT NULL,
    `qtyReturnedGood` INTEGER NULL,
    `qtyDamagedOrLost` INTEGER NULL DEFAULT 0,
    `returnNotes` TEXT NULL,
    `returnedAt` DATETIME(3) NULL,

    UNIQUE INDEX `SurveySupportItem_surveyId_supportCatalogId_key`(`surveyId`, `supportCatalogId`),
    PRIMARY KEY (`id`)
) DEFAULT CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;

-- CreateTable
CREATE TABLE `AuditLog` (
    `id` INTEGER NOT NULL AUTO_INCREMENT,
    `actorId` INTEGER NOT NULL,
    `action` VARCHAR(191) NOT NULL,
    `entity` VARCHAR(191) NOT NULL,
    `entityId` VARCHAR(191) NOT NULL,
    `beforeJson` JSON NULL,
    `afterJson` JSON NULL,
    `ipAddress` VARCHAR(191) NULL,
    `createdAt` DATETIME(3) NOT NULL DEFAULT CURRENT_TIMESTAMP(3),

    INDEX `AuditLog_entity_entityId_idx`(`entity`, `entityId`),
    PRIMARY KEY (`id`)
) DEFAULT CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;

-- AddForeignKey
ALTER TABLE `Survey` ADD CONSTRAINT `Survey_stationId_fkey` FOREIGN KEY (`stationId`) REFERENCES `Station`(`id`) ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE `Survey` ADD CONSTRAINT `Survey_createdById_fkey` FOREIGN KEY (`createdById`) REFERENCES `User`(`id`) ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE `Survey` ADD CONSTRAINT `Survey_verifiedByAdminId_fkey` FOREIGN KEY (`verifiedByAdminId`) REFERENCES `User`(`id`) ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE `Survey` ADD CONSTRAINT `Survey_returnVerifiedById_fkey` FOREIGN KEY (`returnVerifiedById`) REFERENCES `User`(`id`) ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE `SurveyTeamMember` ADD CONSTRAINT `SurveyTeamMember_surveyId_fkey` FOREIGN KEY (`surveyId`) REFERENCES `Survey`(`id`) ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE `SurveyDocument` ADD CONSTRAINT `SurveyDocument_surveyId_fkey` FOREIGN KEY (`surveyId`) REFERENCES `Survey`(`id`) ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE `SurveyDocument` ADD CONSTRAINT `SurveyDocument_verifiedById_fkey` FOREIGN KEY (`verifiedById`) REFERENCES `User`(`id`) ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE `SurveyMainItem` ADD CONSTRAINT `SurveyMainItem_surveyId_fkey` FOREIGN KEY (`surveyId`) REFERENCES `Survey`(`id`) ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE `SurveyMainItem` ADD CONSTRAINT `SurveyMainItem_mainUnitId_fkey` FOREIGN KEY (`mainUnitId`) REFERENCES `MainEquipmentUnit`(`id`) ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE `SurveyMainItem` ADD CONSTRAINT `SurveyMainItem_testedById_fkey` FOREIGN KEY (`testedById`) REFERENCES `User`(`id`) ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE `SurveySupportItem` ADD CONSTRAINT `SurveySupportItem_surveyId_fkey` FOREIGN KEY (`surveyId`) REFERENCES `Survey`(`id`) ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE `SurveySupportItem` ADD CONSTRAINT `SurveySupportItem_supportCatalogId_fkey` FOREIGN KEY (`supportCatalogId`) REFERENCES `SupportEquipmentCatalog`(`id`) ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE `AuditLog` ADD CONSTRAINT `AuditLog_actorId_fkey` FOREIGN KEY (`actorId`) REFERENCES `User`(`id`) ON DELETE RESTRICT ON UPDATE CASCADE;
