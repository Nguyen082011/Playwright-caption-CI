import fs from 'node:fs';
import path from 'node:path';
import { test, expect } from '../../fixtures/fixture';

const getAdminCredentials = () => {
  const sessionPath = path.resolve(process.cwd(), '.admin-session.json');
  return JSON.parse(fs.readFileSync(sessionPath, 'utf-8')) as {
    email: string;
    password: string;
  };
};

test.describe('Admin UI - Quản lý Vị trí (/admin)', () => {
  const userEmail = process.env.TEST_USER_EMAIL || 'test18@gmail.com';
  const userPassword = process.env.TEST_USER_PASSWORD || '123456';

  test('ADMIN_01 - Bảo mật phân quyền: Tài khoản USER thường không thể truy cập /admin', async ({
    page,
    loginPage,
  }) => {
    await page.goto('/', { waitUntil: 'networkidle' });
    await loginPage.openLogoPopup();
    await loginPage.login(userEmail, userPassword);
    await expect(loginPage.userMenuIcon).toContainText(/testing18/i, { timeout: 15000 });

    await page.goto('/admin');
    await expect(page).not.toHaveURL(/\/admin\/location/i, { timeout: 10000 });
  });

  test('ADMIN_02 - Luồng UI CRUD Vị trí hoàn chỉnh bằng tài khoản Admin', async ({
    page,
    loginPage,
    adminLocationPage,
  }) => {
    const admin = getAdminCredentials();
    const uniqueId = `${Date.now()}_${Math.floor(Math.random() * 1000)}`;
    const initialName = `Biển Mỹ Khê ${uniqueId}`;
    const updatedName = `Biển Mỹ Khê VIP ${uniqueId}`;

    // 1. Đợi trang chủ tải xong toàn bộ JS (networkidle) để tránh lỗi form reload trang khi bấm Login
    await page.goto('/', { waitUntil: 'networkidle' });
    await loginPage.openLogoPopup();
    await loginPage.login(admin.email, admin.password);

    // 2. Đợi chắc chắn thông tin Admin đã lưu vào localStorage trước khi chuyển trang
    await expect
      .poll(
        async () => {
          return await page.evaluate(() => {
            const userStr = localStorage.getItem('user');
            if (!userStr) return null;
            try {
              return JSON.parse(userStr)?.role;
            } catch {
              return null;
            }
          });
        },
        { timeout: 15000 }
      )
      .toBe('ADMIN');

    // 3. Truy cập trang quản trị vị trí
    await adminLocationPage.gotoAdminLocation();

    // 4. Thực hiện luồng CRUD Vị trí trên UI
    await adminLocationPage.createLocationOnUI(initialName, 'Đà Nẵng', 'Việt Nam');
    await adminLocationPage.searchLocation(initialName);
    await adminLocationPage.updateLocationName(initialName, updatedName);
    await adminLocationPage.searchLocation(updatedName);
    await adminLocationPage.deleteLocation(updatedName);
  });
});
