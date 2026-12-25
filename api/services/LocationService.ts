import { APIResponse } from '@playwright/test';
import { BaseApiClient } from '../clients/BaseApiClient';
import { LocationPayload } from '../types/api.types';

export class LocationService extends BaseApiClient {
  async getAllLocations(): Promise<APIResponse> {
    return this.get('/api/vi-tri');
  }

  async searchLocationsPaginated(
    pageIndex: number,
    pageSize: number,
    keyword = ''
  ): Promise<APIResponse> {
    return this.get('/api/vi-tri/phan-trang-tim-kiem', {
      pageIndex,
      pageSize,
      keyword,
    });
  }

  async getLocationById(locationId: number): Promise<APIResponse> {
    return this.get(`/api/vi-tri/${locationId}`);
  }

  async createLocation(payload: LocationPayload): Promise<APIResponse> {
    return this.post('/api/vi-tri', payload);
  }

  async updateLocation(locationId: number, payload: LocationPayload): Promise<APIResponse> {
    return this.put(`/api/vi-tri/${locationId}`, payload);
  }

  async deleteLocation(locationId: number): Promise<APIResponse> {
    return this.delete(`/api/vi-tri/${locationId}`);
  }
}
