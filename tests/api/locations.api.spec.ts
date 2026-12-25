import { test, expect } from '../../fixtures/apiFixture';
import {
  ApiResponse,
  LocationItem,
  PaginatedResponse,
} from '../../api/types/api.types';

test.describe('API Locations (/api/vi-tri) - CyberSoftbnb', () => {
  const userEmail = process.env.TEST_USER_EMAIL || 'test18@gmail.com';
  const userPassword = process.env.TEST_USER_PASSWORD || '123456';

  // 1. GUEST / PUBLIC: Lấy toàn bộ danh sách vị trí
  test('GET /api/vi-tri - Lấy toàn bộ danh sách vị trí thành công', async ({
    locationService,
  }) => {
    const res = await locationService.getAllLocations();
    expect(res.status()).toBe(200);

    const body = (await res.json()) as ApiResponse<LocationItem[]>;
    expect(Array.isArray(body.content)).toBeTruthy();
    expect(body.content.length).toBeGreaterThan(0);

    const sample = body.content[0];
    expect(sample).toHaveProperty('id');
    expect(sample).toHaveProperty('tenViTri');
    expect(sample).toHaveProperty('tinhThanh');
    expect(sample).toHaveProperty('quocGia');
  });

  // 2. GUEST / PUBLIC: Tìm kiếm và phân trang vị trí
  test('GET /api/vi-tri/phan-trang-tim-kiem - Tìm kiếm và phân trang vị trí', async ({
    locationService,
  }) => {
    const pageIndex = 1;
    const pageSize = 5;
    const keyword = 'Hồ Chí Minh';

    const res = await locationService.searchLocationsPaginated(pageIndex, pageSize, keyword);
    expect(res.status()).toBe(200);

    const body = (await res.json()) as ApiResponse<PaginatedResponse<LocationItem>>;
    expect(body.content.pageIndex).toBe(pageIndex);
    expect(body.content.pageSize).toBe(pageSize);
    expect(Array.isArray(body.content.data)).toBeTruthy();
    expect(body.content.data.length).toBeLessThanOrEqual(pageSize);
  });

  // 3. ROLE USER: Kiểm tra bảo mật chặn quyền (403 Forbidden) khi USER thường tạo vị trí
  test('POST /api/vi-tri - Chặn quyền (403 Forbidden) khi tài khoản USER thường tạo vị trí', async ({
    authService,
    locationService,
  }) => {
    const userAuth = await authService.loginAndGetToken({
      email: userEmail,
      password: userPassword,
    });
    expect(userAuth.user.role).toBe('USER');
    locationService.setAuthToken(userAuth.token);

    const res = await locationService.createLocation({
      id: 0,
      tenViTri: `Vị trí trái phép ${Date.now()}`,
      tinhThanh: 'Hà Nội',
      quocGia: 'Việt Nam',
      hinhAnh: 'https://airbnbnew.cybersoft.edu.vn',
    });

    expect(res.status()).toBe(403);
  });

  // 4. ROLE ADMIN: Kiểm tra luồng CRUD đầy đủ (Tạo Admin -> Tạo vị trí -> Xem -> Sửa -> Xóa -> Xóa Admin)
  test('POST/GET/PUT/DELETE /api/vi-tri - Luồng CRUD hoàn chỉnh với tài khoản ADMIN', async ({
    authService,
    userService,
    locationService,
  }) => {
    const uniqueId = `${Date.now()}_${Math.floor(Math.random() * 10000)}`;
    const adminEmail = `admin_loc_${uniqueId}@gmail.com`;
    const adminPassword = 'Password@123';

    // Bước 1: Tạo tài khoản ADMIN động qua POST /api/users
    const createAdminRes = await userService.createUser({
      id: 0,
      name: 'Location Admin',
      email: adminEmail,
      password: adminPassword,
      phone: '0901112223',
      birthday: '01/01/1992',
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
    locationService.setAuthToken(adminAuth.token);

    // Bước 3: POST /api/vi-tri - Tạo mới vị trí
    const newLocation = {
      id: 0,
      tenViTri: `Khu Du Lịch Test ${uniqueId}`,
      tinhThanh: 'Đà Nẵng',
      quocGia: 'Việt Nam',
      hinhAnh: 'https://airbnbnew.cybersoft.edu.vn',
    };

    const createRes = await locationService.createLocation(newLocation);
    expect([200, 201]).toContain(createRes.status());
    const createdLocation = ((await createRes.json()) as ApiResponse<LocationItem>).content;
    const locationId = createdLocation.id;
    expect(locationId).toBeGreaterThan(0);
    expect(createdLocation.tenViTri).toBe(newLocation.tenViTri);

    // Bước 4: GET /api/vi-tri/{id} - Xem chi tiết vị trí vừa tạo
    const detailRes = await locationService.getLocationById(locationId);
    expect(detailRes.status()).toBe(200);
    const detailBody = ((await detailRes.json()) as ApiResponse<LocationItem>).content;
    expect(detailBody.tenViTri).toBe(newLocation.tenViTri);

    // Bước 5: PUT /api/vi-tri/{id} - Cập nhật thông tin vị trí
    const updatedLocation = {
      ...newLocation,
      id: locationId,
      tenViTri: `${newLocation.tenViTri} (Updated)`,
    };
    const updateRes = await locationService.updateLocation(locationId, updatedLocation);
    expect(updateRes.status()).toBe(200);

    // Bước 6: DELETE /api/vi-tri/{id} - Xóa vị trí để làm sạch dữ liệu
    const deleteRes = await locationService.deleteLocation(locationId);
    expect(deleteRes.status()).toBe(200);

    // Bước 7: Cleanup - Xóa tài khoản Admin tạm
    userService.setAuthToken(adminAuth.token);
    await userService.deleteUser(adminAuth.user.id);
  });
});
