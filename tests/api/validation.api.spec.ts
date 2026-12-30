import fs from 'node:fs';
import path from 'node:path';
import validationData from '../../data/apiValidationData.json' with { type: 'json' };
import { test, expect } from '../../fixtures/apiFixture';
import { ApiResponse } from '../../api/types/api.types';
import { BaseApiClient } from '../../api/clients/BaseApiClient';

// Helper dùng chung: Lấy token Admin và thực thi lệnh xóa an toàn
const cleanupWithAdmin = async (
  service: BaseApiClient,
  deleteAction: () => Promise<unknown>
): Promise<void> => {
  const sessionPath = path.resolve(process.cwd(), '.admin-session.json');
  if (!fs.existsSync(sessionPath)) return;

  try {
    const { token } = JSON.parse(fs.readFileSync(sessionPath, 'utf-8')) as { token?: string };
    if (token) {
      service.setAuthToken(token);
      await deleteAction();
    }
  } catch {
    // Bỏ qua lỗi đọc file nếu chạy độc lập không qua globalSetup
  }
};

// Helper trích xuất ID nếu server lỡ tạo thành công (HTTP 200/201)
const extractCreatedId = async (res: {
  ok: () => boolean;
  json: () => Promise<unknown>;
}): Promise<number | undefined> => {
  if (!res.ok()) return undefined;
  const body = (await res.json()) as ApiResponse<{ id?: number }>;
  return body?.content?.id;
};

test.describe('API Smoke & Server-side Validation (Data-Driven)', () => {
  const validEmail = process.env.TEST_USER_EMAIL || 'test18@gmail.com';
  const validPassword = process.env.TEST_USER_PASSWORD || '123456';

  // 1. SMOKE TEST
  test('@smoke Kiểm tra nhanh các endpoint công khai hoạt động ổn định (HTTP 200)', async ({
    roomService,
    locationService,
  }) => {
    const [roomsRes, locationsRes] = await Promise.all([
      roomService.getAllRooms(),
      locationService.getAllLocations(),
    ]);
    expect(roomsRes.status()).toBe(200);
    expect(locationsRes.status()).toBe(200);
  });

  // 2. DATA-DRIVEN: Đăng nhập
  for (const data of validationData.invalidSignInCases) {
    test(`POST /api/auth/signin - Validation: ${data.caseName}`, async ({ authService }) => {
      const res = await authService.signIn(data.payload);
      expect(
        data.expectedStatus,
        `[BUG SERVER] API Sign-in chấp nhận "${data.caseName}" (HTTP ${res.status()})`
      ).toContain(res.status());
    });
  }

  // 3. DATA-DRIVEN: Đăng ký
  for (const data of validationData.invalidSignUpCases) {
    test(`POST /api/auth/signup - Validation: ${data.caseName}`, async ({
      authService,
      userService,
    }) => {
      let userId: number | undefined;
      try {
        const res = await authService.signUp({
          ...data.payload,
          email: data.payload.email ? `${Date.now()}_${data.payload.email}` : '',
        });
        userId = await extractCreatedId(res);
        expect(
          data.expectedStatus,
          `[BUG SERVER] API Sign-up chấp nhận "${data.caseName}" (trả về HTTP ${res.status()} thay vì ${data.expectedStatus.join('/')})`
        ).toContain(res.status());
      } finally {
        if (userId) await cleanupWithAdmin(userService, () => userService.deleteUser(userId!));
      }
    });
  }

  // 4. DATA-DRIVEN: Bình luận
  for (const data of validationData.invalidCommentCases) {
    test(`POST /api/binh-luan - Validation: ${data.caseName}`, async ({
      authService,
      commentService,
    }) => {
      let commentId: number | undefined;
      try {
        const auth = await authService.loginAndGetToken({
          email: validEmail,
          password: validPassword,
        });
        commentService.setAuthToken(auth.token);

        const res = await commentService.createComment({
          id: 0,
          maPhong: 1,
          maNguoiBinhLuan: auth.user.id,
          ngayBinhLuan: new Date().toISOString(),
          noiDung: data.noiDung,
          saoBinhLuan: data.saoBinhLuan,
        });
        commentId = await extractCreatedId(res);
        expect(
          data.expectedStatus,
          `[BUG SERVER] API Bình luận chấp nhận "${data.caseName}" (trả về HTTP ${res.status()} thay vì ${data.expectedStatus.join('/')})`
        ).toContain(res.status());
      } finally {
        if (commentId) {
          await cleanupWithAdmin(commentService, () => commentService.deleteComment(commentId!));
        }
      }
    });
  }

  // 5. TRÙNG DỮ LIỆU: Đăng ký trùng Email
  test('POST /api/auth/signup - Từ chối khi đăng ký trùng Email đã tồn tại', async ({
    authService,
    userService,
  }) => {
    const userPayload = {
      name: 'First User',
      email: `duplicate_${Date.now()}@gmail.com`,
      password: 'Password@123',
      phone: '0901234567',
      birthday: '05/05/1995',
      gender: true,
    };

    let userId: number | undefined;
    try {
      const firstRes = await authService.signUp(userPayload);
      expect(firstRes.status()).toBe(200);
      userId = await extractCreatedId(firstRes);

      const secondRes = await authService.signUp(userPayload);
      expect(secondRes.status()).toBe(400);
      expect(JSON.stringify(await secondRes.json()).toLowerCase()).toContain('email');
    } finally {
      if (userId) await cleanupWithAdmin(userService, () => userService.deleteUser(userId!));
    }
  });

  // 6. PHÂN QUYỀN: USER thường gọi API của ADMIN
  test('POST /api/vi-tri - Chặn quyền (403 Forbidden) khi USER thường tạo Vị trí', async ({
    authService,
    locationService,
  }) => {
    const auth = await authService.loginAndGetToken({ email: validEmail, password: validPassword });
    expect(auth.user.role).toBe('USER');

    locationService.setAuthToken(auth.token);
    const res = await locationService.createLocation({
      tenViTri: `Vị trí trái phép ${Date.now()}`,
      tinhThanh: 'Hà Nội',
      quocGia: 'Việt Nam',
      hinhAnh: 'https://airbnbnew,cybersoft.edu.vn',
    });
    expect([401, 403]).toContain(res.status());
  });

  // 7. BẢO MẬT HEADER: Thiếu tokenCybersoft
  test('Security Header - Từ chối request (401/403) khi thiếu tokenCybersoft', async ({ request }) => {
    const baseUrl = process.env.API_BASE_URL || 'https://airbnbnew.cybersoft.edu.vn';
    const res = await request.get(`${baseUrl}/api/phong-thue`, {
      headers: { 'Content-Type': 'application/json' },
    });
    expect([401, 403]).toContain(res.status());
  });

  // 8. NGHIỆP VỤ ĐẶT PHÒNG: Ngày đi < Ngày đến
  test('POST /api/dat-phong - Từ chối đặt phòng khi ngày trả phòng nhỏ hơn ngày nhận phòng', async ({
    authService,
    bookingService,
  }) => {
    let bookingId: number | undefined;
    try {
      const auth = await authService.loginAndGetToken({
        email: validEmail,
        password: validPassword,
      });
      const res = await bookingService.createBooking({
        id: 0,
        maPhong: 1,
        ngayDen: '2027-05-20T00:00:00.000Z',
        ngayDi: '2027-05-15T00:00:00.000Z',
        soLuongKhach: 2,
        maNguoiDung: auth.user.id,
      });
      bookingId = await extractCreatedId(res);
      expect([400, 422],
        `[BUG SERVER] API Đặt phòng chấp nhận ngày đi nhỏ hơn ngày đến (trả về HTTP ${res.status()} thay vì 400/422)`
      ).toContain(res.status());
    } finally {
      if (bookingId) await bookingService.deleteBooking(bookingId);
    }
  });
});
