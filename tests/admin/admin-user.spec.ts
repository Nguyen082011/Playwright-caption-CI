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

// Sinh chuỗi chữ cái ngẫu nhiên để tên vừa hợp lệ regex (chỉ chữ cái), vừa duy nhất trên hệ thống
const randomLetters = (length = 6): string => {
  const chars = 'abcdefghijklmnopqrstuvwxyz';
  return Array.from({ length }, () => chars[Math.floor(Math.random() * chars.length)]).join('');
};

test.describe('Admin UI - Quản lý Người dùng (/admin)', () => {
  test.beforeEach(async ({ page, loginPage, adminUserPage }) => {
    const admin = getAdminCredentials();

    await page.goto('/', { waitUntil: 'networkidle' });
    await loginPage.openLogoPopup();
    await loginPage.login(admin.email, admin.password);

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

    await adminUserPage.gotoAdminUsers();
  });

  test('ADMIN_USER_01 - Luồng UI CRUD Người dùng hoàn chỉnh (Thêm -> Tìm -> Sửa -> Xóa)', async ({
    adminUserPage,
  }) => {
    const uniqueSuffix = randomLetters(6);
    const initialName = `Nguyen Auto ${uniqueSuffix}`;
    const updatedName = `Nguyen Vip ${uniqueSuffix}`;
    const testEmail = `ui_user_${Date.now()}@gmail.com`;

    await test.step('1. Thêm người dùng mới trên giao diện Admin', async () => {
      await adminUserPage.createUserOnUI({
        name: initialName,
        email: testEmail,
        password: 'Password@123',
        phone: '0901234567',
        birthday: '15/08/1998',
        gender: 'Nam',
        role: 'USER',
      });
    });

    await test.step('2. Tìm kiếm người dùng vừa tạo theo tên', async () => {
      await adminUserPage.searchUser(initialName);
    });

    await test.step('3. Cập nhật họ tên người dùng', async () => {
      await adminUserPage.updateUserName(initialName, updatedName);
      await adminUserPage.searchUser(updatedName);
    });

    await test.step('4. Xóa người dùng để làm sạch dữ liệu', async () => {
      await adminUserPage.deleteUser(updatedName);
    });
  });

  test('ADMIN_USER_02 - Validation: Hiển thị cảnh báo khi bỏ trống các trường bắt buộc', async ({
    adminUserPage,
  }) => {
    await adminUserPage.addAdminButton.click();
    await expect(adminUserPage.modalDialog).toBeVisible();

    await adminUserPage.submitModalButton.click();

    await expect(adminUserPage.modalDialog).toBeVisible();
    await expect(
      adminUserPage.modalDialog.locator('.ant-form-item-explain-error').first()
    ).toBeVisible();
  });

  test('ADMIN_USER_03 - Validation: Từ chối khi nhập sai định dạng Họ tên (chứa số/ký tự đặc biệt)', async ({
    adminUserPage,
  }) => {
    await adminUserPage.addAdminButton.click();
    await expect(adminUserPage.modalDialog).toBeVisible();

    await adminUserPage.nameInput.fill('User_123@Invalid');
    await adminUserPage.submitModalButton.click();

    await expect(adminUserPage.modalDialog).toBeVisible();
    await expect(adminUserPage.modalDialog.getByText('Họ tên nhập chưa đúng!')).toBeVisible();
  });
});
