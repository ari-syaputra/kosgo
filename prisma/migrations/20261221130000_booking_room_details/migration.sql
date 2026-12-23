ALTER TABLE `Booking`
    ADD COLUMN `roomId` VARCHAR(191) NULL,
    ADD COLUMN `roomName` VARCHAR(191) NULL,
    ADD COLUMN `roomPrice` INTEGER NULL,
    ADD COLUMN `roomImages` JSON NULL,
    ADD COLUMN `availableRoomsAtBooking` INTEGER NULL,
    ADD INDEX `Booking_roomId_idx`(`roomId`);

-- Room relation is retained as application-level data because Room is removed in migration 20261123035930.