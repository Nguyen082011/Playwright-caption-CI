import { APIResponse } from '@playwright/test';
import { BaseApiClient } from '../clients/BaseApiClient';
import { BookingPayload } from '../types/api.types';

export class BookingService extends BaseApiClient {
  async getAllBookings(): Promise<APIResponse> {
    return this.get('/api/dat-phong');
  }

  async createBooking(payload: BookingPayload): Promise<APIResponse> {
    return this.post('/api/dat-phong', payload);
  }

  async getBookingById(bookingId: number): Promise<APIResponse> {
    return this.get(`/api/dat-phong/${bookingId}`);
  }

  async getBookingsByUser(userId: number): Promise<APIResponse> {
    return this.get(`/api/dat-phong/lay-theo-nguoi-dung/${userId}`);
  }

  async deleteBooking(bookingId: number): Promise<APIResponse> {
    return this.delete(`/api/dat-phong/${bookingId}`);
  }
}
