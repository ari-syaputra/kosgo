import prisma from '@/lib/prisma';
import { createRentPaymentSchedule } from '@/lib/rent-payment-schedule';

export async function decideBooking({
  bookingId,
  ownerId,
  status,
  rejectionReason = '',
}) {
  if (!['APPROVED', 'REJECTED'].includes(status)) {
    return { error: 'Status pemesanan tidak valid.' };
  }

  const reason = rejectionReason.trim();
  if (status === 'REJECTED' && !reason) {
    return { error: 'Alasan penolakan wajib diisi.' };
  }

  try {
    return await prisma.$transaction(async (transaction) => {
      const booking = await transaction.booking.findFirst({
        where: {
          id: bookingId,
          status: 'PENDING',
          property: { ownerId },
        },
        select: {
          id: true,
          propertyId: true,
          roomId: true,
          roomName: true,
          roomPrice: true,
          fullName: true,
          phone: true,
          durationMonths: true,
          startDate: true,
          user: { select: { name: true, email: true, phone: true } },
          property: { select: { price: true } },
        },
      });

          const monthlyRent = booking.roomPrice ?? booking.property.price;
          if (!Number.isInteger(monthlyRent) || monthlyRent < 1) {
        return { error: 'Pesanan tidak ditemukan atau sudah diproses.' };
      }

          if (booking.roomId) {
            const roomInventory = await transaction.room.updateMany({
              where: {
                id: booking.roomId,
                propertyId: booking.propertyId,
                availableRooms: { gt: 0 },
              },
              data: { availableRooms: { decrement: 1 } },
            });

            if (roomInventory.count !== 1) {
              throw new Error('ROOM_INVENTORY_UNAVAILABLE');
            }
          }

      if (status === 'APPROVED') {
        if (!Number.isInteger(booking.property.price) || booking.property.price < 1) {
          return { error: 'Harga properti belum valid untuk membuat tagihan.' };
        }

        const inventory = await transaction.property.updateMany({
          where: {
            id: booking.propertyId,
            ownerId,
            availableRooms: { gt: 0 },
          },
          data: { availableRooms: { decrement: 1 } },
        });

        if (inventory.count !== 1) {
          throw new Error('PROPERTY_INVENTORY_UNAVAILABLE');
        }
      }

      const updated = await transaction.booking.updateMany({
        where: { id: booking.id, status: 'PENDING' },
        data: {
          status,
          rejectionReason: status === 'REJECTED' ? reason : null,
        },
      });

      if (updated.count !== 1) {
        throw new Error('BOOKING_ALREADY_PROCESSED');
      }

      if (status === 'APPROVED') {
        const moveInDate = booking.startDate;
        const paymentDueDay = Math.min(moveInDate.getUTCDate(), 28);
        const tenant = await transaction.tenant.create({
          data: {
            bookingId: booking.id,
            ownerId,
            propertyId: booking.propertyId,
            fullName: booking.fullName || booking.user.name,
            phone: booking.phone || booking.user.phone || '',
            email: booking.user.email,
            roomName: booking.roomName,
            monthlyRent,
            moveInDate,
            paymentDueDay,
          },
          select: { id: true },
        });
        const payments = createRentPaymentSchedule({
          moveInDate,
          dueDay: paymentDueDay,
          amount: monthlyRent,
          count: booking.durationMonths,
        });
        await transaction.rentPayment.createMany({
          data: payments.map((payment) => ({ ...payment, tenantId: tenant.id })),
        });
      }

      const updatedBooking = await transaction.booking.findUnique({
        where: { id: booking.id },
        include: {
          user: { select: { id: true, name: true, email: true, phone: true } },
          property: { select: { id: true, title: true } },
        },
      });

      return { booking: updatedBooking };
    });
  } catch (error) {
    if (error.message === 'BOOKING_ALREADY_PROCESSED') {
      return { error: 'Pesanan tidak ditemukan atau sudah diproses.' };
    }
    if (
      error.message === 'ROOM_INVENTORY_UNAVAILABLE' ||
      error.message === 'PROPERTY_INVENTORY_UNAVAILABLE'
    ) {
      return { error: 'Tidak ada kamar kosong untuk menerima pesanan ini.' };
    }
    throw error;
  }
}