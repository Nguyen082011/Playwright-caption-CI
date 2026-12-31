import { expect, Locator, Page } from '@playwright/test';

export interface AdminRoomFormData {
  tenPhong: string;
  moTa: string;
  giaTien: string;
  khach: string;
  phongNgu: string;
  giuong: string;
  phongTam: string;
}

export class AdminRoomPage {
  readonly page: Page;
  readonly roomMenuTab: Locator;
  readonly addRoomButton: Locator;
  readonly searchInput: Locator;
  readonly searchButton: Locator;
  readonly modalDialog: Locator;
  readonly imageUploadInput: Locator;
  readonly tenPhongInput: Locator;
  readonly moTaInput: Locator;
  readonly giaTienInput: Locator;
  readonly khachInput: Locator;
  readonly phongNguInput: Locator;
  readonly giuongInput: Locator;
  readonly phongTamInput: Locator;
  readonly locationSelect: Locator;
  readonly submitModalButton: Locator;
  readonly tableRows: Locator;

  constructor(page: Page) {
    this.page = page;
    this.roomMenuTab = page.getByText('Quản lý Room', { exact: true });
    this.addRoomButton = page.getByRole('button', { name: /thêm phòng mới/i }).first();
    this.searchInput = page.getByPlaceholder(/nhập từ khóa tìm kiếm/i).first();
    this.searchButton = page.locator('button.ant-input-search-button, button:has(.anticon-search)').first();

    this.modalDialog = page.locator('.ant-modal-content:visible');
    this.imageUploadInput = this.modalDialog.locator('input[type="file"]');
    this.tenPhongInput = this.modalDialog.getByLabel('Tên phòng');
    this.moTaInput = this.modalDialog.getByLabel('Mô tả');
    this.giaTienInput = this.modalDialog.getByLabel('Giá phòng');
    this.khachInput = this.modalDialog.getByLabel('Số khách');
    this.phongNguInput = this.modalDialog.getByLabel('Số phòng ngủ');
    this.giuongInput = this.modalDialog.getByLabel('Số giường ngủ');
    this.phongTamInput = this.modalDialog.getByLabel('Số phòng tắm');
    this.locationSelect = this.modalDialog.locator('.ant-select-selector').first();
    this.submitModalButton = this.modalDialog.getByRole('button', {
      name: /thêm mới|cập nhật|lưu/i,
    });

    this.tableRows = page.locator('table tbody tr');
  }

  async gotoAdminRooms(): Promise<void> {
    await this.page.goto('/admin');
    await expect(this.roomMenuTab).toBeVisible({ timeout: 10000 });
    await this.roomMenuTab.click();
    await expect(this.addRoomButton).toBeVisible({ timeout: 15000 });
    await expect(this.tableRows.first()).toBeVisible({ timeout: 15000 });
  }

  async createRoomOnUI(data: AdminRoomFormData): Promise<void> {
    await this.addRoomButton.click();
    await expect(this.modalDialog).toBeVisible();

    if ((await this.imageUploadInput.count()) > 0) {
      const dummyPngBuffer = Buffer.from(
        'iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAYAAAAfFcSJAAAADUlEQVR42mP8z8BQDwAEhQGAhKmMIQAAAABJRU5ErkJggg==',
        'base64'
      );
      await this.imageUploadInput.setInputFiles({
        name: 'room-test.png',
        mimeType: 'image/png',
        buffer: dummyPngBuffer,
      });
    }

    await this.tenPhongInput.fill(data.tenPhong);
    await this.moTaInput.fill(data.moTa);
    await this.khachInput.fill(data.khach);
    await this.phongNguInput.fill(data.phongNgu);
    await this.giuongInput.fill(data.giuong);
    await this.phongTamInput.fill(data.phongTam);
    await this.giaTienInput.fill(data.giaTien);

    // Chọn Vị trí đầu tiên trong dropdown
    await this.locationSelect.click();
    await this.page.locator('.ant-select-dropdown:visible .ant-select-item-option').first().click();

    // Bật 1 tiện nghi (Máy giặt)
    const switches = this.modalDialog.locator('button[role="switch"]');
    if ((await switches.count()) > 0) {
      await switches.first().click();
    }

    await this.submitModalButton.click();
    await expect(this.modalDialog).toBeHidden({ timeout: 10000 });
  }

  async searchRoom(keyword: string): Promise<void> {
    await this.searchInput.fill(keyword);
    if (await this.searchButton.isVisible().catch(() => false)) {
      await this.searchButton.click();
    } else {
      await this.searchInput.press('Enter');
    }
    await expect(this.page.getByText(keyword).first()).toBeVisible({ timeout: 10000 });
  }

  async updateRoomName(oldName: string, newName: string): Promise<void> {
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

  async deleteRoom(roomName: string): Promise<void> {
    const row = this.page.locator('tr', { hasText: roomName }).first();
    const actionCell = row.locator('td').last();
    const deleteBtn = actionCell.locator('svg').last();
    await deleteBtn.click();

    await expect(this.modalDialog).toBeVisible();
    const confirmDeleteBtn = this.modalDialog.getByRole('button', { name: 'Xoá' });
    await confirmDeleteBtn.click();

    await expect(this.modalDialog).toBeHidden({ timeout: 10000 });
    await expect(this.page.locator('tr', { hasText: roomName })).toHaveCount(0, { timeout: 10000 });
  }
}
