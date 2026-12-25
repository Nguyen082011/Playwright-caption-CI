import { test, expect } from '../../fixtures/apiFixture';
import { ApiResponse, AuthContent, UserProfile } from '../../api/types/api.types';

test.describe('API Authentication - CyberSoftbnb', () => {
  const validEmail = process.env.TEST_USER_EMAIL || 'test18@gmail.com';
  const validPassword = process.env.TEST_USER_PASSWORD || '123456';

  test('POST /api/auth/signup - Đăng ký tài khoản mới thành công', async ({ authService }) => {
    const uniqueId = `${Date.now()}_${Math.floor(Math.random() * 10000)}`;
    const testUser = {
      name: `Auto Tester ${uniqueId}`,
      email: `autotest_${uniqueId}@gmail.com`,
      password: 'Password@123',
      phone: '0901234567',
      birthday: '15/05/1998',
      gender: true,
    };

    const response = await authService.signUp(testUser);
    expect(response.status()).toBe(200);

    const body = (await response.json()) as ApiResponse<UserProfile>;
    expect(body.statusCode).toBe(200);
    expect(body.content.email).toBe(testUser.email);
    expect(body.content.name).toBe(testUser.name);
  });

  test('POST /api/auth/signin - Đăng nhập thành công và trả về JWT Token', async ({ authService }) => {
    const response = await authService.signIn({
      email: validEmail,
      password: validPassword,
    });
    expect(response.status()).toBe(200);

    const body = (await response.json()) as ApiResponse<AuthContent>;
    expect(body.content.token).toBeTruthy();
    expect(body.content.user.email).toBe(validEmail);
  });

  test('POST /api/auth/signin - Đăng nhập thất bại khi sai mật khẩu', async ({ authService }) => {
    const response = await authService.signIn({
      email: validEmail,
      password: 'WrongPassword999!',
    });
    expect([400, 404]).toContain(response.status());
  });
});
