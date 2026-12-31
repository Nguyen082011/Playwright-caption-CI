import { expect, Locator, Page } from '@playwright/test';

export class AdminBookingPage {
  readonly page: Page;
  readonly bookingMenuTab: Locator;
  readonly pageHeading: Locator;
  readonly searchInput: Locator;
  readonly tableRows: Locator;

  constructor(page: Page) {
    this.page = page;
    this.bookingMenuTab = page.getByText('Quản lý Booking', { exact: true });
    this.pageHeading = page.getByRole('heading', { name: 'Quản lý Booking' });
    this.searchInput = page.getByPlaceholder(/nhập từ khóa tìm kiếm/i).first();
    this.tableRows = page.locator('table tbody tr');
  }

  async gotoAdminBookings(): Promise<void> {
    await this.page.goto('/admin');
    await expect(this.bookingMenuTab).toBeVisible({ timeout: 10000 });
    await this.bookingMenuTab.click();
    await expect(this.pageHeading).toBeVisible({ timeout: 15000 });
    // Chờ dòng đầu tiên hiển thị mã đặt phòng dạng số (tránh trạng thái "Trống" lúc đang tải)
    await expect(this.tableRows.first().locator('td').first()).toHaveText(/^\d+$/, {
      timeout: 15000,
    });
  }

  async searchBooking(keyword: string): Promise<void> {
    await this.searchInput.fill(keyword);
    await this.searchInput.press('Enter');
    await expect(this.tableRows.first()).toContainText(keyword, { timeout: 10000 });
  }
}
