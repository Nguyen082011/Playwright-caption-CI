import { test, expect } from '../../fixtures/apiFixture';
import { ApiResponse, BookingItem, RoomItem } from '../../api/types/api.types';

test.describe('API Booking E2E Flow - CyberSoftbnb', () => {
  test('Luồng hoàn chỉnh: Tạo đặt phòng -> Kiểm tra lịch sử -> Xóa đặt phòng', async ({
    authService,
    roomService,
    bookingService,
  }) => {
    let createdBookingId: number | undefined;

    try {
      const email = `booking_user_${Date.now()}@gmail.com`;
      const signUpRes = await authService.signUp({
        name: 'Booking Tester',
        email,
        password: 'Password@123',
        phone: '0912345678',
        birthday: '1995-10-10',
        gender: true,
      });
      const userId = (await signUpRes.json()).content.id;

      const roomsRes = await roomService.getAllRooms();
      const rooms = ((await roomsRes.json()) as ApiResponse<RoomItem[]>).content;
      const targetRoom = rooms[0];

      const bookingPayload = {
        maPhong: targetRoom.id,
        ngayDen: '2027-01-10T00:00:00.000Z',
        ngayDi: '2027-01-15T00:00:00.000Z',
        soLuongKhach: 2,
        maNguoiDung: userId,
      };
      const createRes = await bookingService.createBooking(bookingPayload);
      expect([200, 201]).toContain(createRes.status());

      const createBody = (await createRes.json()) as ApiResponse<BookingItem>;
      createdBookingId = createBody.content.id;
      expect(createdBookingId).toBeGreaterThan(0);
      expect(createBody.content.maPhong).toBe(targetRoom.id);

      const historyRes = await bookingService.getBookingsByUser(userId);
      expect(historyRes.status()).toBe(200);
      const historyList = ((await historyRes.json()) as ApiResponse<BookingItem[]>).content;
      expect(historyList.some((item) => item.id === createdBookingId)).toBeTruthy();
    } finally {
      if (createdBookingId) {
        const deleteRes = await bookingService.deleteBooking(createdBookingId);
        expect(deleteRes.status()).toBe(200);
      }
    }
  });
});
