import { test, expect } from '../../fixtures/apiFixture';
import { ApiResponse, LocationItem, RoomItem } from '../../api/types/api.types';

test.describe('API Rooms (/api/phong-thue) - CyberSoftbnb', () => {
  const userEmail = process.env.TEST_USER_EMAIL || 'test18@gmail.com';
  const userPassword = process.env.TEST_USER_PASSWORD || '123456';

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

  test('GET /api/phong-thue/lay-phong-theo-vi-tri - Lọc phòng theo mã vị trí hợp lệ', async ({
    roomService,
    locationService,
  }) => {
    const locRes = await locationService.getAllLocations();
    const locBody = (await locRes.json()) as ApiResponse<LocationItem[]>;
    const firstLocationId = locBody.content[0].id;

    const roomRes = await roomService.getRoomsByLocation(firstLocationId);
    expect(roomRes.status()).toBe(200);

    const roomBody = (await roomRes.json()) as ApiResponse<RoomItem[]>;
    for (const room of roomBody.content) {
      expect(room.maViTri).toBe(firstLocationId);
    }
  });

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

  test('POST/GET/PUT/DELETE /api/phong-thue - Luồng CRUD hoàn chỉnh với tài khoản ADMIN', async ({
    authService,
    userService,
    roomService,
    locationService,
  }) => {
    const uniqueId = `${Date.now()}_${Math.floor(Math.random() * 10000)}`;
    const adminEmail = `admin_room_${uniqueId}@gmail.com`;
    const adminPassword = 'Password@123';

    let adminId: number | undefined;
    let adminToken: string | undefined;
    let roomId: number | undefined;

    try {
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

      const adminAuth = await authService.loginAndGetToken({
        email: adminEmail,
        password: adminPassword,
      });
      expect(adminAuth.user.role).toBe('ADMIN');
      adminId = adminAuth.user.id;
      adminToken = adminAuth.token;
      roomService.setAuthToken(adminToken);

      const locRes = await locationService.getAllLocations();
      const locBody = (await locRes.json()) as ApiResponse<LocationItem[]>;
      const validLocationId = locBody.content[0].id;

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
      roomId = createdRoom.id;
      expect(roomId).toBeGreaterThan(0);
      expect(createdRoom.tenPhong).toBe(newRoomPayload.tenPhong);

      const detailRes = await roomService.getRoomById(roomId);
      expect(detailRes.status()).toBe(200);
      const detailBody = ((await detailRes.json()) as ApiResponse<RoomItem>).content;
      expect(detailBody.tenPhong).toBe(newRoomPayload.tenPhong);

      const updatedPayload: RoomItem = {
        ...newRoomPayload,
        id: roomId,
        tenPhong: `${newRoomPayload.tenPhong} (Updated)`,
        giaTien: 1500000,
      };
      const updateRes = await roomService.updateRoom(roomId, updatedPayload);
      expect(updateRes.status()).toBe(200);
    } finally {
      if (roomId) {
        const deleteRes = await roomService.deleteRoom(roomId);
        expect(deleteRes.status()).toBe(200);
      }
      if (adminId && adminToken) {
        userService.setAuthToken(adminToken);
        await userService.deleteUser(adminId);
      }
    }
  });
});
