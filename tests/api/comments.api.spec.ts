import { test, expect } from '../../fixtures/apiFixture';
import { ApiResponse, CommentItem, RoomItem } from '../../api/types/api.types';

test.describe('API Comments (/api/binh-luan) - CyberSoftbnb', () => {
  const userEmail = process.env.TEST_USER_EMAIL || 'test18@gmail.com';
  const userPassword = process.env.TEST_USER_PASSWORD || '123456';

  test('POST /api/binh-luan - Từ chối tạo bình luận khi thiếu JWT Token', async ({
    commentService,
  }) => {
    const res = await commentService.createComment({
      id: 0,
      maPhong: 1,
      maNguoiBinhLuan: 1,
      ngayBinhLuan: new Date().toISOString(),
      noiDung: 'Bình luận không hợp lệ do thiếu token',
      saoBinhLuan: 5,
    });

    expect([401, 403]).toContain(res.status());
  });

  test('POST/GET/DELETE /api/binh-luan - Kiểm tra quyền USER tạo bình luận và bị chặn xóa (403)', async ({
    authService,
    roomService,
    commentService,
  }) => {
    const userAuth = await authService.loginAndGetToken({
      email: userEmail,
      password: userPassword,
    });
    expect(userAuth.user.role).toBe('USER');
    commentService.setAuthToken(userAuth.token);

    const roomsRes = await roomService.getAllRooms();
    const rooms = ((await roomsRes.json()) as ApiResponse<RoomItem[]>).content;
    const targetRoomId = rooms[0].id;

    const newCommentPayload = {
      id: 0,
      maPhong: targetRoomId,
      maNguoiBinhLuan: userAuth.user.id,
      ngayBinhLuan: new Date().toISOString(),
      noiDung: `Đánh giá từ User thường (${Date.now()})`,
      saoBinhLuan: 5,
    };

    const createRes = await commentService.createComment(newCommentPayload);
    expect([200, 201]).toContain(createRes.status());
    const createdComment = ((await createRes.json()) as ApiResponse<CommentItem>).content;
    const commentId = createdComment.id;
    expect(commentId).toBeGreaterThan(0);

    const listByRoomRes = await commentService.getCommentsByRoom(targetRoomId);
    expect(listByRoomRes.status()).toBe(200);
    const roomComments = ((await listByRoomRes.json()) as ApiResponse<CommentItem[]>).content;
    expect(roomComments.some((c) => c.id === commentId)).toBeTruthy();

    const deleteRes = await commentService.deleteComment(commentId);
    expect(deleteRes.status()).toBe(403);
  });

  test('POST/PUT/GET/DELETE /api/binh-luan - Luồng CRUD hoàn chỉnh với tài khoản ADMIN', async ({
    authService,
    userService,
    roomService,
    commentService,
  }) => {
    const uniqueId = `${Date.now()}_${Math.floor(Math.random() * 10000)}`;
    const adminEmail = `admin_cmt_${uniqueId}@gmail.com`;
    const adminPassword = 'Password@123';

    let adminId: number | undefined;
    let adminToken: string | undefined;
    let commentId: number | undefined;

    try {
      const createAdminRes = await userService.createUser({
        id: 0,
        name: 'Comment Admin',
        email: adminEmail,
        password: adminPassword,
        phone: '0909888777',
        birthday: '20/08/1995',
        gender: true,
        role: 'ADMIN',
      });
      expect([200, 201]).toContain(createAdminRes.status());

      const adminAuth = await authService.loginAndGetToken({
        email: adminEmail,
        password: adminPassword,
      });
      expect(adminAuth.user.role).toBe('ADMIN');
      adminId = adminAuth.user.id;
      adminToken = adminAuth.token;
      commentService.setAuthToken(adminToken);

      const roomsRes = await roomService.getAllRooms();
      const rooms = ((await roomsRes.json()) as ApiResponse<RoomItem[]>).content;
      const targetRoomId = rooms[0].id;

      const newCommentPayload = {
        id: 0,
        maPhong: targetRoomId,
        maNguoiBinhLuan: adminId,
        ngayBinhLuan: new Date().toISOString(),
        noiDung: `Bình luận gốc từ Admin (${uniqueId})`,
        saoBinhLuan: 4,
      };
      const createRes = await commentService.createComment(newCommentPayload);
      expect([200, 201]).toContain(createRes.status());
      const createdComment = ((await createRes.json()) as ApiResponse<CommentItem>).content;
      commentId = createdComment.id;
      expect(commentId).toBeGreaterThan(0);

      const updatedPayload = {
        ...newCommentPayload,
        id: commentId,
        noiDung: `Bình luận đã được Admin cập nhật (${uniqueId})`,
        saoBinhLuan: 5,
      };
      const updateRes = await commentService.updateComment(commentId, updatedPayload);
      expect(updateRes.status()).toBe(200);

      const listByRoomRes = await commentService.getCommentsByRoom(targetRoomId);
      expect(listByRoomRes.status()).toBe(200);
      const roomComments = ((await listByRoomRes.json()) as ApiResponse<CommentItem[]>).content;
      const updatedItem = roomComments.find((c) => c.id === commentId);
      expect(updatedItem).toBeDefined();
      expect(updatedItem?.noiDung).toBe(updatedPayload.noiDung);
      expect(updatedItem?.saoBinhLuan).toBe(5);
    } finally {
      if (commentId) {
        const deleteRes = await commentService.deleteComment(commentId);
        expect(deleteRes.status()).toBe(200);
      }
      if (adminId && adminToken) {
        userService.setAuthToken(adminToken);
        await userService.deleteUser(adminId);
      }
    }
  });
});
