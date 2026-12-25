import { test as base, Page } from '@playwright/test';
import { AuthService } from '../api/services/AuthService';
import { RoomService } from '../api/services/RoomService';
import { BookingService } from '../api/services/BookingService';
import { CommentService } from '../api/services/CommentService';
import { LocationService } from '../api/services/LocationService';
import { UserService } from '../api/services/UserService';
import { AuthContent } from '../api/types/api.types';

type ApiFixtures = {
  authService: AuthService;
  roomService: RoomService;
  bookingService: BookingService;
  commentService: CommentService;
  locationService: LocationService;
  userService: UserService;
  loginViaApiToUI: (page: Page, email: string, password: string) => Promise<AuthContent>;
  // loginAsAdminToUI: (page: Page) => Promise<AuthContent>;
};

export const test = base.extend<ApiFixtures>({
  authService: async ({ request }, use) => {
    await use(new AuthService(request));
  },
  roomService: async ({ request }, use) => {
    await use(new RoomService(request));
  },
  bookingService: async ({ request }, use) => {
    await use(new BookingService(request));
  },
  commentService: async ({ request }, use) => {
    await use(new CommentService(request));
  },
  locationService: async ({ request }, use) => {
    await use(new LocationService(request));
  },
  userService: async ({ request }, use) => {
    await use(new UserService(request));
  },
  loginViaApiToUI: async ({ request }, use) => {
    const helper = async (page: Page, email: string, password: string): Promise<AuthContent> => {
      const auth = new AuthService(request);
      const authData = await auth.loginAndGetToken({ email, password });

      await page.goto('https://cybersoft.edu.vn');
      await page.evaluate((data) => {
        localStorage.setItem('user', JSON.stringify(data.user));
        localStorage.setItem('token', data.token);
      }, authData);

      await page.reload();
      return authData;
    };
    await use(helper);
  },
});

export { expect } from '@playwright/test';
