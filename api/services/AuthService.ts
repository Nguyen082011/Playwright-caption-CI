import { APIResponse } from '@playwright/test';
import { BaseApiClient } from '../clients/BaseApiClient';
import { ApiResponse, AuthContent, SignInPayload, SignUpPayload } from '../types/api.types';

export class AuthService extends BaseApiClient {
  // Cho phép truyền Partial hoặc Record để test các case bỏ trống / sai định dạng
  async signIn(payload: SignInPayload | Partial<SignInPayload> | Record<string, unknown>): Promise<APIResponse> {
    return this.post('/api/auth/signin', payload);
  }

  async signUp(payload: SignUpPayload | Partial<SignUpPayload> | Record<string, unknown>): Promise<APIResponse> {
    return this.post('/api/auth/signup', payload);
  }

  async loginAndGetToken(payload: SignInPayload): Promise<AuthContent> {
    const res = await this.signIn(payload);
    if (!res.ok()) {
      throw new Error(`API Login failed with status ${res.status()}: ${await res.text()}`);
    }
    const body = (await res.json()) as ApiResponse<AuthContent>;
    this.setAuthToken(body.content.token);
    return body.content;
  }
}
