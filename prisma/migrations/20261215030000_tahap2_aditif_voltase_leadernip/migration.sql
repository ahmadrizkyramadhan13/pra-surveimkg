-- Tahap 2 (aditif): kolom Voltase/Kondisi uji fungsi + NIP Ketua Tim opsional
ALTER TABLE `Survey` MODIFY `leaderNip` VARCHAR(191) NULL;
ALTER TABLE `SurveyMainItem` ADD COLUMN `testVoltage` VARCHAR(100) NULL;
