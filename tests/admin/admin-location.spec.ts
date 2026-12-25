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
  test('ADMIN_01 - Bảo mật phân quyền: Tài khoản USER thường không thể truy cập /admin', async ({
    page,
    loginPage,
  }) => {
    // 1. Mở trang chủ trước khi gọi loginPage.login
    await page.goto('https://demo5.cybersoft.edu.vn');
    await loginPage.openLogoPopup();
    await loginPage.login('test18@gmail.com', '123456');
    await expect(loginPage.userMenuIcon).toContainText(/testing18/i, { timeout: 15000 });

    // 2. Cố tình truy cập thẳng URL quản trị /admin
    await page.goto('https://demo5.cybersoft.edu.vn/admin');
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

    // 1. Mở trang chủ và đăng nhập bằng tài khoản Admin vừa được globalSetup tạo
    await page.goto('https://demo5.cybersoft.edu.vn');
    await loginPage.openLogoPopup();
    await loginPage.login(admin.email, admin.password);
    // Chờ tên Admin hiển thị trên header (xác nhận Redux & localStorage đã lưu xong phiên Admin)
    await expect(loginPage.userMenuIcon).toBeVisible({ timeout: 15000 });

    // 2. Truy cập trang quản trị vị trí
    await adminLocationPage.gotoAdminLocation();

    // 3. Thêm mới vị trí -> Tìm kiếm -> Sửa -> Xóa trên UI
    await adminLocationPage.createLocationOnUI(initialName, 'Đà Nẵng', 'Việt Nam');
    await adminLocationPage.searchLocation(initialName);

    await adminLocationPage.updateLocationName(initialName, updatedName);
    await adminLocationPage.searchLocation(updatedName);

    await adminLocationPage.deleteLocation(updatedName);
  });
});
