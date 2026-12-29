import { APIResponse } from '@playwright/test';
import { BaseApiClient } from '../clients/BaseApiClient';
import { RoomItem } from '../types/api.types';

export class RoomService extends BaseApiClient {
  async getAllRooms(): Promise<APIResponse> {
    return this.get('/api/phong-thue');
  }

  async getRoomById(roomId: number): Promise<APIResponse> {
    return this.get(`/api/phong-thue/${roomId}`);
  }

  async getRoomsByLocation(locationId: number): Promise<APIResponse> {
    return this.get('/api/phong-thue/lay-phong-theo-vi-tri', { maViTri: locationId });
  }

  // async getAllLocations(): Promise<APIResponse> {
  //   return this.get('/api/vi-tri');
  // } //đã có trong LocationService.ts

  async createRoom(payload: Omit<RoomItem, 'id'> & { id?: number }): Promise<APIResponse> {
    return this.post('/api/phong-thue', payload);
  }

  async updateRoom(roomId: number, payload: RoomItem): Promise<APIResponse> {
    return this.put(`/api/phong-thue/${roomId}`, payload);
  }

  async deleteRoom(roomId: number): Promise<APIResponse> {
    return this.delete(`/api/phong-thue/${roomId}`);
  }
}
