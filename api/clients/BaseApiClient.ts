import { APIRequestContext, APIResponse, test } from '@playwright/test';

export class BaseApiClient {
  protected readonly request: APIRequestContext;
  protected readonly baseUrl: string;
  protected readonly tokenCybersoft: string;
  protected authToken?: string;

  constructor(request: APIRequestContext, authToken?: string) {
    this.request = request;
    this.baseUrl = process.env.API_BASE_URL || 'https://airbnbnew.cybersoft.edu.vn';
    this.tokenCybersoft =
      process.env.TOKEN_CYBERSOFT ||
      'eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJ0ZW5Mb3AiOiJUZXN0aW5nIDE4IiwiSGV0SGFuU3RyaW5nIjoiMjAvMDUvMjAyNyIsIkhldEhhblRpbWUiOiIxODEwNzcxMjAwMDAwIiwibmJmIjoxNzg2ODEzMjAwLCJleHAiOjE4MTA5MTg4MDB9.ezp2lx-9YyoAIQHZPz3zhhN1NLp2HZvuTrb811zYslo';
    this.authToken = authToken;
  }

  public setAuthToken(token: string): void {
    this.authToken = token;
  }

  public clearAuthToken(): void {
    this.authToken = undefined;
  }

  protected getHeaders(extraHeaders?: Record<string, string>): Record<string, string> {
    const headers: Record<string, string> = {
      'Content-Type': 'application/json',
      tokenCybersoft: this.tokenCybersoft,
      ...extraHeaders,
    };
    if (this.authToken) {
      headers['token'] = this.authToken;
    }
    return headers;
  }

  private async logAndAttach(
    method: string,
    url: string,
    payload: unknown,
    response: APIResponse
  ): Promise<void> {
    const status = response.status();
    let responseBody: unknown;
    try {
      responseBody = await response.json();
    } catch {
      responseBody = await response.text();
    }

    const logData = {
      timestamp: new Date().toISOString(),
      request: { method, url, payload: payload ?? null },
      response: { status, body: responseBody },
    };

    // In log ra console phục vụ debug trên CI/CD
    console.log(`[API ${method}] ${url} -> Status: ${status}`);
    if (status >= 400) {
      console.error(`[API ERROR DETAIL]:`, JSON.stringify(logData, null, 2));
    }

    // Đính kèm log vào HTML / Allure Report (tương đương Screenshot bên UI)
    try {
      await test.info().attach(`API_${method}_${status}_${url.replace(/[^a-zA-Z0-9]/g, '_')}.json`, {
        body: JSON.stringify(logData, null, 2),
        contentType: 'application/json',
      });
    } catch {
      // Bỏ qua nếu gọi ngoài phạm vi test block (vd: globalSetup)
    }
  }

  protected async get(endpoint: string, params?: Record<string, string | number>): Promise<APIResponse> {
    const url = `${this.baseUrl}${endpoint}`;
    const response = await this.request.get(url, {
      headers: this.getHeaders(),
      params,
    });
    await this.logAndAttach('GET', url, params, response);
    return response;
  }

  protected async post<T>(endpoint: string, data?: T): Promise<APIResponse> {
    const url = `${this.baseUrl}${endpoint}`;
    const response = await this.request.post(url, {
      headers: this.getHeaders(),
      data,
    });
    await this.logAndAttach('POST', url, data, response);
    return response;
  }

  protected async put<T>(endpoint: string, data?: T): Promise<APIResponse> {
    const url = `${this.baseUrl}${endpoint}`;
    const response = await this.request.put(url, {
      headers: this.getHeaders(),
      data,
    });
    await this.logAndAttach('PUT', url, data, response);
    return response;
  }

  protected async delete(endpoint: string, params?: Record<string, string | number>): Promise<APIResponse> {
    const url = `${this.baseUrl}${endpoint}`;
    const response = await this.request.delete(url, {
      headers: this.getHeaders(),
      params,
    });
    await this.logAndAttach('DELETE', url, params, response);
    return response;
  }
}
