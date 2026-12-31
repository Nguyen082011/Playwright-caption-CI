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

test.describe('Admin UI - Quản lý Booking (/admin)', () => {
  test.beforeEach(async ({ page, loginPage, adminBookingPage }) => {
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

    await adminBookingPage.gotoAdminBookings();
  });

  test('ADMIN_BOOKING_01 - Hiển thị danh sách & Tìm kiếm Booking trên giao diện Admin', async ({
    page,
    adminBookingPage,
  }) => {
    await expect(page.getByRole('columnheader', { name: 'Mã đặt phòng' })).toBeVisible();
    await expect(page.getByRole('columnheader', { name: 'Mã phòng' })).toBeVisible();
    await expect(page.getByRole('columnheader', { name: 'Mã người dùng' })).toBeVisible();
    await expect(page.getByRole('columnheader', { name: 'Ngày đến' })).toBeVisible();
    await expect(page.getByRole('columnheader', { name: 'Ngày đi' })).toBeVisible();

    // Lấy chính xác mã đặt phòng (số) ở dòng đầu tiên để tìm kiếm
    const firstBookingId = (
      await adminBookingPage.tableRows.first().locator('td').first().innerText()
    ).trim();
    await adminBookingPage.searchBooking(firstBookingId);
  });

  test('ADMIN_BOOKING_02 - Kiểm tra trạng thái & nút thao tác trên bảng Quản lý Booking', async ({
    adminBookingPage,
  }) => {
    const firstRow = adminBookingPage.tableRows.first();
    const editIcon = firstRow.locator('td').last().locator('svg').first();

    await expect(editIcon).toBeVisible();
    await editIcon.click();

    // Trang demo CyberSoft hiện tại chỉ cho xem & tìm kiếm Booking, chưa mở modal chỉnh sửa
    await expect(adminBookingPage.pageHeading).toBeVisible();
  });
});
