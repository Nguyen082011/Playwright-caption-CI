import { expect, Locator, Page } from '@playwright/test';

export class AdminLocationPage {
  readonly page: Page;
  readonly locationMenuTab: Locator;
  readonly addLocationButton: Locator;
  readonly searchInput: Locator;
  readonly searchButton: Locator;
  readonly modalDialog: Locator;
  readonly imageUploadInput: Locator;
  readonly tenViTriInput: Locator;
  readonly tinhThanhInput: Locator;
  readonly quocGiaInput: Locator;
  readonly submitModalButton: Locator;
  readonly tableRows: Locator;

  constructor(page: Page) {
    this.page = page;
    this.locationMenuTab = page.getByText('Quản lý vị trí', { exact: true });
    this.addLocationButton = page.getByRole('button', { name: /thêm vị trí mới/i });
    this.searchInput = page.getByPlaceholder(/nhập từ khóa tìm kiếm/i).first();
    this.searchButton = page.locator('button.ant-input-search-button, button:has(.anticon-search)').first();

    // Chỉ giữ lại 1 locator modal đang hiển thị để tránh ghi đè biến
    this.modalDialog = page.locator('.ant-modal-content:visible');
    this.imageUploadInput = this.modalDialog.locator('input[type="file"]');
    this.tenViTriInput = this.modalDialog.getByPlaceholder('Điền tên vị trí vào đây...');
    this.tinhThanhInput = this.modalDialog.getByPlaceholder('Nhập Tỉnh thành vào đây');
    this.quocGiaInput = this.modalDialog.getByPlaceholder('Nhập Quốc gia vào đây');
    this.submitModalButton = this.modalDialog.getByRole('button', { name: /thêm mới|cập nhật|lưu/i });
    this.tableRows = page.locator('table tbody tr');
  }

  async gotoAdminLocation(): Promise<void> {
    // Tận dụng baseURL từ playwright.config.ts (.env)
    await this.page.goto('/admin');
    await expect(this.locationMenuTab).toBeVisible({ timeout: 10000 });
    await this.locationMenuTab.click();
    await expect(this.addLocationButton).toBeVisible({ timeout: 15000 });
    await expect(this.tableRows.first()).toBeVisible({ timeout: 15000 });
  }

  async createLocationOnUI(tenViTri: string, tinhThanh: string, quocGia: string): Promise<void> {
    await this.addLocationButton.click();
    await expect(this.modalDialog).toBeVisible();

    if ((await this.imageUploadInput.count()) > 0) {
      const dummyPngBuffer = Buffer.from(
        'iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAYAAAAfFcSJAAAADUlEQVR42mP8z8BQDwAEhQGAhKmMIQAAAABJRU5ErkJggg==',
        'base64'
      );
      await this.imageUploadInput.setInputFiles({
        name: 'location-test.png',
        mimeType: 'image/png',
        buffer: dummyPngBuffer,
      });
    }

    await this.tenViTriInput.fill(tenViTri);
    await this.tinhThanhInput.fill(tinhThanh);
    await this.quocGiaInput.fill(quocGia);
    await this.submitModalButton.click();

    await expect(this.modalDialog).toBeHidden({ timeout: 10000 });
  }

  async searchLocation(keyword: string): Promise<void> {
    await this.searchInput.fill(keyword);
    if (await this.searchButton.isVisible().catch(() => false)) {
      await this.searchButton.click();
    } else {
      await this.searchInput.press('Enter');
    }
    await expect(this.page.getByText(keyword).first()).toBeVisible({ timeout: 10000 });
  }

  // async updateLocationName(oldName: string, newName: string): Promise<void> {
  //   const row = this.page.locator('tr', { hasText: oldName }).first();
  //   const editBtn = row.locator('span[aria-label="edit"], button:has(.anticon-edit), svg').first();
  //   await editBtn.click();

  //   await expect(this.modalDialog).toBeVisible();
  //   const editTenViTriInput = this.modalDialog.locator('input:not([disabled]):not([type="file"])').first();
  //   await editTenViTriInput.clear();
  //   await editTenViTriInput.fill(newName);
  //   await this.submitModalButton.click();

  //   await expect(this.modalDialog).toBeHidden({ timeout: 10000 });
  // }
  
  async updateLocationName(oldName: string, newName: string): Promise<void> {
    await expect(this.page.locator('.ant-message-notice')).toHaveCount(0, { timeout: 10000 });

    const row = this.page.locator('tr', { hasText: oldName }).first();
    const editBtn = row.locator('span[aria-label="edit"], button:has(.anticon-edit), svg').first();
    await editBtn.click();

    await expect(this.modalDialog).toBeVisible();
    const editNameInput = this.modalDialog
      .locator('input:not([disabled]):not([type="file"]):not([type="search"])')
      .first();
    await expect(editNameInput).not.toHaveValue('', { timeout: 10000 });

    await editNameInput.clear();
    await editNameInput.fill(newName);

    await this.submitModalButton.click();
    await expect(this.modalDialog).toBeHidden({ timeout: 15000 });
  }


  async deleteLocation(locationName: string): Promise<void> {
    const row = this.page.locator('tr', { hasText: locationName }).first();
    const actionCell = row.locator('td').last();

    const deleteBtn = actionCell.locator('svg').last();
    await deleteBtn.click();

    await expect(this.modalDialog).toBeVisible();
    const confirmDeleteBtn = this.modalDialog.getByRole('button', { name: 'Xoá' });
    await confirmDeleteBtn.click();

    await expect(this.modalDialog).toBeHidden({ timeout: 10000 });
    await expect(this.page.locator('tr', { hasText: locationName })).toHaveCount(0, { timeout: 10000 });
  }
}
