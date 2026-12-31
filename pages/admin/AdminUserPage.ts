import { expect, Locator, Page } from '@playwright/test';

export interface AdminUserFormData {
  name: string;
  email: string;
  password: string;
  phone: string;
  birthday: string;
  gender: 'Nam' | 'Nữ';
  role: 'USER' | 'ADMIN';
}

export class AdminUserPage {
  readonly page: Page;
  readonly userMenuTab: Locator;
  readonly addAdminButton: Locator;
  readonly searchInput: Locator;
  readonly searchButton: Locator;
  readonly modalDialog: Locator;
  readonly nameInput: Locator;
  readonly emailInput: Locator;
  readonly passwordInput: Locator;
  readonly phoneInput: Locator;
  readonly birthdayInput: Locator;
  readonly genderSelect: Locator;
  readonly submitModalButton: Locator;
  readonly tableRows: Locator;

  constructor(page: Page) {
    this.page = page;
    this.userMenuTab = page.getByText('Quản lý người dùng', { exact: true });
    this.addAdminButton = page.getByRole('button', { name: /thêm người dùng/i }).first();
    this.searchInput = page.getByPlaceholder(/nhập từ khóa tìm kiếm/i).first();
    this.searchButton = page.locator('button.ant-input-search-button, button:has(.anticon-search)').first();

    this.modalDialog = page.locator('.ant-modal-content:visible');
    // Khớp chính xác placeholder trên giao diện Admin
    this.nameInput = this.modalDialog.getByPlaceholder('Điền tên vào đây...');
    this.emailInput = this.modalDialog.getByPlaceholder('example@gmail.com');
    this.phoneInput = this.modalDialog.getByPlaceholder('0903 123 123');
    this.passwordInput = this.modalDialog.getByPlaceholder('********');
    this.genderSelect = this.modalDialog.locator('.ant-select-selector').first();
    this.birthdayInput = this.modalDialog.getByPlaceholder('Chọn ngày sinh');
    this.submitModalButton = this.modalDialog.getByRole('button', {
      name: /thêm người dùng|cập nhật|lưu/i,
    });

    this.tableRows = page.locator('table tbody tr');
  }

  async gotoAdminUsers(): Promise<void> {
    await this.page.goto('/admin');
    await expect(this.userMenuTab).toBeVisible({ timeout: 10000 });
    await this.userMenuTab.click();
    await expect(this.addAdminButton).toBeVisible({ timeout: 15000 });
    await expect(this.tableRows.first()).toBeVisible({ timeout: 15000 });
  }

  async createUserOnUI(data: AdminUserFormData): Promise<void> {
    await this.addAdminButton.click();
    await expect(this.modalDialog).toBeVisible();

    await this.nameInput.fill(data.name);
    await this.emailInput.fill(data.email);
    await this.phoneInput.fill(data.phone);
    await this.passwordInput.fill(data.password);

    // Chọn Giới tính (Ant Design Select)
    await this.genderSelect.click();
    await this.page.locator('.ant-select-dropdown:visible').getByText(data.gender, { exact: true }).click();

    // Chọn Ngày sinh
    await this.birthdayInput.click();
    await this.birthdayInput.fill(data.birthday);
    await this.birthdayInput.press('Enter');

    // Chọn Chức vụ (Radio button: Admin / User)
    const roleLabel = data.role === 'ADMIN' ? 'Admin' : 'User';
    await this.modalDialog.getByRole('radio', { name: roleLabel, exact: true }).check();

    await this.submitModalButton.click();
    await expect(this.modalDialog).toBeHidden({ timeout: 10000 });
  }

  async searchUser(keyword: string): Promise<void> {
    await this.searchInput.fill(keyword);
    if (await this.searchButton.isVisible().catch(() => false)) {
      await this.searchButton.click();
    } else {
      await this.searchInput.press('Enter');
    }
    await expect(this.page.getByText(keyword).first()).toBeVisible({ timeout: 10000 });
  }

  async updateUserName(oldName: string, newName: string): Promise<void> {
    // Chờ toast "thêm thành công" biến mất để đảm bảo bảng đã ổn định trước khi bấm Sửa
    await expect(this.page.locator('.ant-message-notice')).toHaveCount(0, { timeout: 10000 });

    const row = this.page.locator('tr', { hasText: oldName }).first();
    const editBtn = row.locator('span[aria-label="edit"], button:has(.anticon-edit), svg').first();
    await editBtn.click();

    await expect(this.modalDialog).toBeVisible();
    const editNameInput = this.modalDialog.locator('input:not([disabled]):not([type="password"])').first();
    // Chờ input có giá trị (chứng tỏ API get user by id đã load xong)
    await expect(editNameInput).not.toHaveValue('', { timeout: 10000 });

    await editNameInput.clear();
    await editNameInput.fill(newName);

    // Fix bug của app CyberSoft: modal Sửa tự điền sai SĐT ("111") và Ngày sinh ("Invalid Date")
    const phoneEditInput = this.modalDialog.getByPlaceholder('0903 123 123');
    if ((await phoneEditInput.count()) > 0) {
      await phoneEditInput.fill('0901234567');
    }
    const birthdayEditInput = this.modalDialog.getByPlaceholder('Chọn ngày sinh');
    if ((await birthdayEditInput.count()) > 0) {
      await birthdayEditInput.click();
      await birthdayEditInput.fill('15/08/1998');
      await birthdayEditInput.press('Enter');
    }

    await this.submitModalButton.click();
    await expect(this.modalDialog).toBeHidden({ timeout: 15000 });
  }

  async deleteUser(identifier: string): Promise<void> {
    const row = this.page.locator('tr', { hasText: identifier }).first();
    const actionCell = row.locator('td').last();
    const deleteBtn = actionCell.locator('svg').last();
    await deleteBtn.click();

    await expect(this.modalDialog).toBeVisible();
    const confirmDeleteBtn = this.modalDialog.getByRole('button', { name: 'Xoá' });
    await confirmDeleteBtn.click();

    await expect(this.modalDialog).toBeHidden({ timeout: 10000 });
    await expect(this.page.locator('tr', { hasText: identifier })).toHaveCount(0, { timeout: 10000 });
  }
}
