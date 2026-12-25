import { test, expect } from '../../fixtures/apiFixture'; // hoặc '../../fixtures/apiFixture'
import { ApiResponse, UserProfile } from '../../api/types/api.types';

test.describe('API Users (/api/users) - CyberSoftbnb', () => {
  const validEmail = process.env.TEST_USER_EMAIL || 'test18@gmail.com';
  const validPassword = process.env.TEST_USER_PASSWORD || '123456';

  test('GET /api/users/{id} - Lấy thông tin chi tiết người dùng hợp lệ', async ({
    authService,
    userService,
  }) => {
    const authData = await authService.loginAndGetToken({
      email: validEmail,
      password: validPassword,
    });

    const res = await userService.getUserById(authData.user.id);
    expect(res.status()).toBe(200);

    const body = (await res.json()) as ApiResponse<UserProfile>;
    expect(body.content.id).toBe(authData.user.id);
    expect(body.content.email).toBe(validEmail);
  });

  test('GET /api/users/{id} - Trả về lỗi khi truy vấn ID người dùng không tồn tại', async ({
    userService,
  }) => {
    const res = await userService.getUserById(99999999);
    expect([400, 404]).toContain(res.status());
  });

  test('GET /api/users/search/{keyword} - Tìm kiếm người dùng theo từ khóa', async ({
    userService,
  }) => {
    const res = await userService.searchUsers('test');
    expect(res.status()).toBe(200);

    const body = (await res.json()) as ApiResponse<UserProfile[]>;
    expect(Array.isArray(body.content)).toBeTruthy();
  });
});
