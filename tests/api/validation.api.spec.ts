import validationData from '../../data/apiValidationData.json' with { type: 'json' };
import { test, expect } from '../../fixtures/apiFixture';

test.describe('API Smoke & Server-side Validation (Data-Driven)', () => {
  const validEmail = process.env.TEST_USER_EMAIL || 'test18@gmail.com';
  const validPassword = process.env.TEST_USER_PASSWORD || '123456';
  // 1. SMOKE TEST: Kiểm tra sức khỏe các endpoint cốt lõi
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

  // 2. DATA-DRIVEN TESTING: Đăng nhập với dữ liệu bỏ trống & sai định dạng
  for (const data of validationData.invalidSignInCases) {
    test(`POST /api/auth/signin - Validation: ${data.caseName}`, async ({ authService }) => {
      const res = await authService.signIn(data.payload);
      expect(data.expectedStatus).toContain(res.status());
    });
  }

  // 3. DATA-DRIVEN TESTING: Đăng ký với dữ liệu bỏ trống & sai định dạng
  for (const data of validationData.invalidSignUpCases) {
    test(`POST /api/auth/signup - Validation: ${data.caseName}`, async ({ authService }) => {
      // Ghi nhận Known Bug của Backend CyberSoft: API /signup chưa validate regex email ở server-side
      if (data.caseName.includes('Sai định dạng email')) {
        test.fail(true, 'Known Backend Bug: Server CyberSoft chấp nhận email sai định dạng (trả về 200 thay vì 400)');
      }

      const payload = {
        ...data.payload,
        // Thêm số ngẫu nhiên nếu email không rỗng để tránh bị lỗi trùng dữ liệu từ lần chạy trước
        email: data.payload.email ? `${Date.now()}_${data.payload.email}` : '',
      };

      const res = await authService.signUp(payload);
      expect(data.expectedStatus).toContain(res.status());
    });
  }

  // 4. TRÙNG DỮ LIỆU (Duplicate Data): Đăng ký email đã tồn tại
  test('POST /api/auth/signup - Từ chối khi đăng ký trùng Email đã tồn tại', async ({
    authService,
  }) => {
    const duplicateEmail = `duplicate_${Date.now()}@gmail.com`;
    const userPayload = {
      name: 'First User',
      email: duplicateEmail,
      password: 'Password@123',
      phone: '0901234567',
      birthday: '05/05/1995',
      gender: true,
    };

    // Lần 1: Đăng ký thành công
    const firstRes = await authService.signUp(userPayload);
    expect(firstRes.status()).toBe(200);

    // Lần 2: Đăng ký lại chính email đó -> Server phải báo lỗi 400 (Email đã tồn tại)
    const secondRes = await authService.signUp(userPayload);
    expect(secondRes.status()).toBe(400);
    const errorBody = await secondRes.json();
    expect(JSON.stringify(errorBody).toLowerCase()).toContain('email');
  });

  // 5. PHÂN QUYỀN (Authorization): Tài khoản USER thường cố tình gọi API của ADMIN
  test('POST /api/vi-tri - Chặn quyền (403 Forbidden) khi USER thường tạo Vị trí', async ({
    authService,
    locationService,
  }) => {
    const userEmail = `normal_user_${Date.now()}@gmail.com`;
    const password = 'Password@123';

    await authService.signUp({
      name: 'Normal User',
      email: userEmail,
      password,
      phone: '0908889990',
      birthday: '09/09/1999',
      gender: false,
      role: 'USER',
    });

    const authData = await authService.loginAndGetToken({ email: userEmail, password });
    locationService.setAuthToken(authData.token);

    const res = await locationService.createLocation({
      tenViTri: 'Vị trí trái phép',
      tinhThanh: 'Hà Nội',
      quocGia: 'Việt Nam',
      hinhAnh: 'https://airbnbnew.cybersoft.edu.vn',
    });

    expect([401, 403]).toContain(res.status());
  });

    // Kiểm thử bảo mật Header: Gọi API khi thiếu tokenCybersoft
  test('Security Header - Từ chối request (401/403) khi thiếu tokenCybersoft', async ({
    request,
  }) => {
    const baseUrl = process.env.API_BASE_URL || 'https://airbnbnew.cybersoft.edu.vn';
    const res = await request.get(`${baseUrl}/api/phong-thue`, {
      headers: { 'Content-Type': 'application/json' }, // Cố tình không gửi tokenCybersoft
    });
    expect([401, 403]).toContain(res.status());
  });

  // Kiểm thử nghiệp vụ Đặt phòng: Ngày đi nhỏ hơn ngày đến (ngayDi < ngayDen)
  test('POST /api/dat-phong - Từ chối đặt phòng khi ngày trả phòng nhỏ hơn ngày nhận phòng', async ({
    authService,
    bookingService,
  }) => {
    const authData = await authService.loginAndGetToken({
      email: validEmail,
      password: validPassword,
    });

    const res = await bookingService.createBooking({
      id: 0,
      maPhong: 1,
      ngayDen: '2027-05-20T00:00:00.000Z',
      ngayDi: '2027-05-15T00:00:00.000Z', // Ngày đi trước ngày đến
      soLuongKhach: 2,
      maNguoiDung: authData.user.id,
    });

    // Nếu server trả 200 -> Phát hiện thêm 1 Bug nghiệp vụ thực tế của Backend!
    expect([400, 422]).toContain(res.status());
  });

});
