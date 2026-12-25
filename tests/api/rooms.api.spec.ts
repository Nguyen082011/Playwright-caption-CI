import { test, expect } from '../../fixtures/apiFixture';
import { ApiResponse, LocationItem, RoomItem } from '../../api/types/api.types';

test.describe('API Rooms (/api/phong-thue) - CyberSoftbnb', () => {
  const userEmail = process.env.TEST_USER_EMAIL || 'test18@gmail.com';
  const userPassword = process.env.TEST_USER_PASSWORD || '123456';

  // 1. GUEST / PUBLIC: Lấy danh sách phòng & kiểm tra schema
  test('GET /api/phong-thue - Lấy danh sách phòng và kiểm tra schema dữ liệu', async ({
    roomService,
  }) => {
    const response = await roomService.getAllRooms();
    expect(response.status()).toBe(200);

    const body = (await response.json()) as ApiResponse<RoomItem[]>;
    expect(Array.isArray(body.content)).toBeTruthy();
    expect(body.content.length).toBeGreaterThan(0);

    const firstRoom = body.content[0];
    expect(firstRoom).toHaveProperty('id');
    expect(firstRoom).toHaveProperty('tenPhong');
    expect(firstRoom).toHaveProperty('giaTien');
    expect(typeof firstRoom.giaTien).toBe('number');
  });

  // 2. GUEST / PUBLIC: Lọc phòng theo mã vị trí
  test('GET /api/phong-thue/lay-phong-theo-vi-tri - Lọc phòng theo mã vị trí hợp lệ', async ({
    roomService,
  }) => {
    const locRes = await roomService.getAllLocations();
    const locBody = (await locRes.json()) as ApiResponse<LocationItem[]>;
    const firstLocationId = locBody.content[0].id;

    const roomRes = await roomService.getRoomsByLocation(firstLocationId);
    expect(roomRes.status()).toBe(200);

    const roomBody = (await roomRes.json()) as ApiResponse<RoomItem[]>;
    for (const room of roomBody.content) {
      expect(room.maViTri).toBe(firstLocationId);
    }
  });

  // 3. ROLE USER: Kiểm tra bảo mật chặn quyền (403 Forbidden) khi USER thường tạo phòng
  test('POST /api/phong-thue - Chặn quyền (403 Forbidden) khi tài khoản USER thường tạo phòng', async ({
    authService,
    roomService,
  }) => {
    const userAuth = await authService.loginAndGetToken({
      email: userEmail,
      password: userPassword,
    });
    expect(userAuth.user.role).toBe('USER');
    roomService.setAuthToken(userAuth.token);

    const res = await roomService.createRoom({
      id: 0,
      tenPhong: `Phòng trái phép ${Date.now()}`,
      khach: 2,
      phongNgu: 1,
      giuong: 1,
      phongTam: 1,
      moTa: 'Test phân quyền User không được tạo phòng',
      giaTien: 500000,
      mayGiat: true,
      banLa: true,
      tivi: true,
      dieuHoa: true,
      wifi: true,
      bep: false,
      doXe: true,
      hoBoi: false,
      banUi: true,
      maViTri: 1,
      hinhAnh: 'https://airbnbnew.cybersoft.edu.vn',
    });

    expect(res.status()).toBe(403);
  });

  // 4. ROLE ADMIN: Thực hiện trọn vẹn vòng đời CRUD phòng thuê (Tạo Admin -> Tạo phòng -> Xem -> Sửa -> Xóa -> Xóa Admin)
  test('POST/GET/PUT/DELETE /api/phong-thue - Luồng CRUD hoàn chỉnh với tài khoản ADMIN', async ({
    authService,
    userService,
    roomService,
  }) => {
    const uniqueId = `${Date.now()}_${Math.floor(Math.random() * 10000)}`;
    const adminEmail = `admin_room_${uniqueId}@gmail.com`;
    const adminPassword = 'Password@123';

    // Bước 1: Tạo tài khoản ADMIN động qua POST /api/users
    const createAdminRes = await userService.createUser({
      id: 0,
      name: 'Room Admin',
      email: adminEmail,
      password: adminPassword,
      phone: '0902223334',
      birthday: '10/10/1993',
      gender: true,
      role: 'ADMIN',
    });
    expect([200, 201]).toContain(createAdminRes.status());

    // Bước 2: Đăng nhập lấy Token quyền ADMIN
    const adminAuth = await authService.loginAndGetToken({
      email: adminEmail,
      password: adminPassword,
    });
    expect(adminAuth.user.role).toBe('ADMIN');
    roomService.setAuthToken(adminAuth.token);

    // Lấy mã vị trí hợp lệ có sẵn trên hệ thống
    const locRes = await roomService.getAllLocations();
    const locBody = (await locRes.json()) as ApiResponse<LocationItem[]>;
    const validLocationId = locBody.content[0].id;

    // Bước 3: POST /api/phong-thue - Tạo phòng mới
    const newRoomPayload = {
      id: 0,
      tenPhong: `Villa Biển Test ${uniqueId}`,
      khach: 4,
      phongNgu: 2,
      giuong: 2,
      phongTam: 2,
      moTa: 'Phòng nghỉ dưỡng cao cấp đầy đủ tiện nghi',
      giaTien: 1200000,
      mayGiat: true,
      banLa: true,
      tivi: true,
      dieuHoa: true,
      wifi: true,
      bep: true,
      doXe: true,
      hoBoi: true,
      banUi: true,
      maViTri: validLocationId,
      hinhAnh: 'https://airbnbnew.cybersoft.edu.vn',
    };

    const createRes = await roomService.createRoom(newRoomPayload);
    expect([200, 201]).toContain(createRes.status());
    const createdRoom = ((await createRes.json()) as ApiResponse<RoomItem>).content;
    const roomId = createdRoom.id;
    expect(roomId).toBeGreaterThan(0);
    expect(createdRoom.tenPhong).toBe(newRoomPayload.tenPhong);

    // Bước 4: GET /api/phong-thue/{id} - Xem chi tiết phòng vừa tạo
    const detailRes = await roomService.getRoomById(roomId);
    expect(detailRes.status()).toBe(200);
    const detailBody = ((await detailRes.json()) as ApiResponse<RoomItem>).content;
    expect(detailBody.tenPhong).toBe(newRoomPayload.tenPhong);

    // Bước 5: PUT /api/phong-thue/{id} - Cập nhật thông tin phòng
    const updatedPayload: RoomItem = {
      ...newRoomPayload,
      id: roomId,
      tenPhong: `${newRoomPayload.tenPhong} (Updated)`,
      giaTien: 1500000,
    };
    const updateRes = await roomService.updateRoom(roomId, updatedPayload);
    expect(updateRes.status()).toBe(200);

    // Bước 6: DELETE /api/phong-thue/{id} - Xóa phòng để làm sạch dữ liệu
    const deleteRes = await roomService.deleteRoom(roomId);
    expect(deleteRes.status()).toBe(200);

    // Bước 7: Cleanup - Xóa tài khoản Admin tạm
    userService.setAuthToken(adminAuth.token);
    await userService.deleteUser(adminAuth.user.id);
  });
});
