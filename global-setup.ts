import fs from 'node:fs';
import path from 'node:path';
import { request } from '@playwright/test';
import dotenv from 'dotenv';

dotenv.config();

async function globalSetup() {
  const baseUrl = process.env.API_BASE_URL || 'https://airbnbnew.cybersoft.edu.vn';
  const tokenCybersoft =
    process.env.TOKEN_CYBERSOFT ||
    'eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJ0ZW5Mb3AiOiJUZXN0aW5nIDE4IiwiSGV0SGFuU3RyaW5nIjoiMjAvMDUvMjAyNyIsIkhldEhhblRpbWUiOiIxODEwNzcxMjAwMDAwIiwibmJmIjoxNzg2ODEzMjAwLCJleHAiOjE4MTA5MTg4MDB9.ezp2lx-9YyoAIQHZPz3zhhN1NLp2HZvuTrb811zYslo';

  const uniqueId = `${Date.now()}_${Math.floor(Math.random() * 10000)}`;
  const adminEmail = `admin_e2e_${uniqueId}@gmail.com`;
  const adminPassword = 'Password@123';

  const apiContext = await request.newContext({
    baseURL: baseUrl,
    extraHTTPHeaders: {
      'Content-Type': 'application/json',
      tokenCybersoft,
    },
  });

  // 1. Tạo tài khoản ADMIN
  const createRes = await apiContext.post('/api/users', {
    data: {
      id: 0,
      name: `Admin E2E ${uniqueId}`,
      email: adminEmail,
      password: adminPassword,
      phone: '0901234567',
      birthday: '01/01/1995',
      gender: true,
      role: 'ADMIN',
    },
  });

  if (!createRes.ok()) {
    throw new Error(`GlobalSetup: Không thể tạo Admin (${createRes.status()}): ${await createRes.text()}`);
  }

  // 2. Đăng nhập lấy userId và token để lưu lại phục vụ Teardown xóa sau khi chạy xong
  const loginRes = await apiContext.post('/api/auth/signin', {
    data: { email: adminEmail, password: adminPassword },
  });
  const loginBody = await loginRes.json();

  const sessionData = {
    id: loginBody.content.user.id,
    email: adminEmail,
    password: adminPassword,
    token: loginBody.content.token,
  };

  // Ghi ra file tạm để các worker UI đọc và Teardown xóa sau cùng
  fs.writeFileSync(
    path.resolve(process.cwd(), '.admin-session.json'),
    JSON.stringify(sessionData, null, 2),
    'utf-8'
  );

  await apiContext.dispose();
  console.log(`[GlobalSetup] Đã tạo tài khoản Admin tạm: ${adminEmail}`);
}

export default globalSetup;
