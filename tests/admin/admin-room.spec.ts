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

test.describe('Admin UI - Quản lý Phòng (/admin)', () => {
  test.beforeEach(async ({ page, loginPage, adminRoomPage }) => {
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

    await adminRoomPage.gotoAdminRooms();
  });

  test('ADMIN_ROOM_01 - Luồng UI CRUD Phòng hoàn chỉnh (Thêm -> Tìm -> Sửa -> Xóa)', async ({
    adminRoomPage,
  }) => {
    const uniqueId = `${Date.now()}_${Math.floor(Math.random() * 1000)}`;
    const initialName = `Villa Bien Auto ${uniqueId}`;
    const updatedName = `Villa Bien VIP ${uniqueId}`;

    await test.step('1. Thêm phòng mới trên giao diện Admin', async () => {
      await adminRoomPage.createRoomOnUI({
        tenPhong: initialName,
        moTa: 'Phòng nghỉ dưỡng view biển đầy đủ tiện nghi',
        giaTien: '1500000',
        khach: '4',
        phongNgu: '2',
        giuong: '2',
        phongTam: '2',
      });
    });

    await test.step('2. Tìm kiếm phòng vừa tạo', async () => {
      await adminRoomPage.searchRoom(initialName);
    });

    await test.step('3. Cập nhật tên phòng', async () => {
      await adminRoomPage.updateRoomName(initialName, updatedName);
      await adminRoomPage.searchRoom(updatedName);
    });

    await test.step('4. Xóa phòng để làm sạch dữ liệu', async () => {
      await adminRoomPage.deleteRoom(updatedName);
    });
  });

  test('ADMIN_ROOM_02 - Validation: Hiển thị cảnh báo khi bỏ trống các trường bắt buộc lúc thêm phòng', async ({
    adminRoomPage,
  }) => {
    await adminRoomPage.addRoomButton.click();
    await expect(adminRoomPage.modalDialog).toBeVisible();

    await adminRoomPage.submitModalButton.click();

    await expect(adminRoomPage.modalDialog).toBeVisible();
    await expect(
      adminRoomPage.modalDialog.locator('.ant-form-item-explain-error').first()
    ).toBeVisible();
  });
});
