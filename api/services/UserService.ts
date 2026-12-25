import { APIResponse } from '@playwright/test';
import { BaseApiClient } from '../clients/BaseApiClient';
import { SignUpPayload } from '../types/api.types';

export class UserService extends BaseApiClient {
  async createUser(payload: SignUpPayload | Partial<SignUpPayload>): Promise<APIResponse> {
    return this.post('/api/users', payload);
  }

  async getUserById(userId: number): Promise<APIResponse> {
    return this.get(`/api/users/${userId}`);
  }

  async searchUsers(keyword: string): Promise<APIResponse> {
    return this.get(`/api/users/search/${keyword}`);
  }

  async deleteUser(userId: number): Promise<APIResponse> {
    return this.delete('/api/users', { id: userId });
  }
}
