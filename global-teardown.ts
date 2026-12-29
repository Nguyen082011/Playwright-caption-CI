import fs from 'node:fs';
import path from 'node:path';
import { request } from '@playwright/test';
import dotenv from 'dotenv';

dotenv.config();

async function globalTeardown() {
  const sessionPath = path.resolve(process.cwd(), '.admin-session.json');
  if (!fs.existsSync(sessionPath)) return;

  const sessionData = JSON.parse(fs.readFileSync(sessionPath, 'utf-8'));
  const baseUrl = process.env.API_BASE_URL || 'https://airbnbnew.cybersoft.edu.vn';
  const tokenCybersoft =
    process.env.TOKEN_CYBERSOFT ||
    'eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJ0ZW5Mb3AiOiJUZXN0aW5nIDE4IiwiSGV0SGFuU3RyaW5nIjoiMjAvMDUvMjAyNyIsIkhldEhhblRpbWUiOiIxODEwNzcxMjAwMDAwIiwibmJmIjoxNzg2ODEzMjAwLCJleHAiOjE4MTA5MTg4MDB9.ezp2lx-9YyoAIQHZPz3zhhN1NLp2HZvuTrb811zYslo';

  const apiContext = await request.newContext({
    baseURL: baseUrl,
    extraHTTPHeaders: {
      'Content-Type': 'application/json',
      tokenCybersoft,
      token: sessionData.token,
    },
  });

  const deleteRes = await apiContext.delete('/api/users', {
    params: { id: sessionData.id },
  });

  if (deleteRes.ok()) {
    console.log(`[GlobalTeardown] Đã xóa sạch tài khoản Admin tạm: ${sessionData.email}`);
  } else {
    console.warn(`[GlobalTeardown] Không thể xóa Admin (${deleteRes.status()}): ${await deleteRes.text()}`);
  }

  await apiContext.dispose();
  fs.unlinkSync(sessionPath); // Xóa file tạm trên máy
}

export default globalTeardown;
