ALTER TABLE `Booking`
    ADD COLUMN `roomId` VARCHAR(191) NULL,
    ADD COLUMN `roomName` VARCHAR(191) NULL,
    ADD COLUMN `roomPrice` INTEGER NULL,
    ADD COLUMN `roomImages` JSON NULL,
    ADD COLUMN `availableRoomsAtBooking` INTEGER NULL,
    ADD INDEX `Booking_roomId_idx`(`roomId`);

ALTER TABLE `Booking`
    ADD CONSTRAINT `Booking_roomId_fkey`
    FOREIGN KEY (`roomId`) REFERENCES `Room`(`id`) ON DELETE SET NULL ON UPDATE CASCADE;