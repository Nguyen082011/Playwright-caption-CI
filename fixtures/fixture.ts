import { test as base } from '@playwright/test';
import { HomePage } from '../pages/HomePage';
import { LoginPage } from '../pages/LoginPage';
import { RegisterPage } from '../pages/RegisterPage';
import { RoomsPage } from '../pages/RoomsPage';
import { RoomDetailPage } from '../pages/RoomDetailPage';
import { AdminLocationPage } from '../pages/admin/AdminLocationPage';
import { AdminUserPage } from '../pages/admin/AdminUserPage';
import { AdminRoomPage } from '../pages/admin/AdminRoomPage';
import { AdminBookingPage } from '../pages/admin/AdminBookingPage';

type Fixtures = {
  homePage: HomePage;
  loginPage: LoginPage;
  registerPage: RegisterPage;
  rooms: RoomsPage;
  detail: RoomDetailPage;
  adminLocationPage: AdminLocationPage;
  adminUserPage: AdminUserPage;
  adminRoomPage: AdminRoomPage;
  adminBookingPage: AdminBookingPage;
};

export const test = base.extend<Fixtures>({
  homePage: async ({ page }, use) => {
    await use(new HomePage(page));
  },
  loginPage: async ({ page }, use) => {
    await use(new LoginPage(page));
  },
  registerPage: async ({ page }, use) => {
    await use(new RegisterPage(page));
  },
  adminLocationPage: async ({ page }, use) => {
    await use(new AdminLocationPage(page));
  },
  adminUserPage: async ({ page }, use) => {
    await use(new AdminUserPage(page));
  },
  adminRoomPage: async ({ page }, use) => {
    await use(new AdminRoomPage(page));
  },
  adminBookingPage: async ({ page }, use) => {
    await use(new AdminBookingPage(page));
  },
  rooms: async ({ page }, use) => {
    await use(new RoomsPage(page));
  },
  detail: async ({ page }, use) => {
    await use(new RoomDetailPage(page));
  },
});

export { expect } from '@playwright/test';
