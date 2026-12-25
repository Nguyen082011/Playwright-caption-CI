import { test, expect } from '../../fixtures/apiFixture';
import { ApiResponse, CommentItem, RoomItem } from '../../api/types/api.types';

test.describe('API Comments (/api/binh-luan) - CyberSoftbnb', () => {
  const userEmail = process.env.TEST_USER_EMAIL || 'test18@gmail.com';
  const userPassword = process.env.TEST_USER_PASSWORD || '123456';

  // 1. GUEST (NO TOKEN): Từ chối tạo bình luận khi thiếu JWT Token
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

  // 2. ROLE USER: Được phép tạo & xem bình luận, nhưng bị chặn quyền (403) khi xóa trực tiếp
  test('POST/GET/DELETE /api/binh-luan - Kiểm tra quyền USER tạo bình luận và bị chặn xóa (403)', async ({
    authService,
    roomService,
    commentService,
  }) => {
    // Bước 1: Đăng nhập bằng tài khoản USER thường
    const userAuth = await authService.loginAndGetToken({
      email: userEmail,
      password: userPassword,
    });
    expect(userAuth.user.role).toBe('USER');
    commentService.setAuthToken(userAuth.token);

    // Bước 2: Lấy ID phòng có sẵn
    const roomsRes = await roomService.getAllRooms();
    const rooms = ((await roomsRes.json()) as ApiResponse<RoomItem[]>).content;
    const targetRoomId = rooms[0].id;

    // Bước 3: POST /api/binh-luan - User tạo bình luận thành công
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

    // Bước 4: GET /api/binh-luan/lay-binh-luan-theo-phong/{MaPhong} - Xác minh bình luận xuất hiện
    const listByRoomRes = await commentService.getCommentsByRoom(targetRoomId);
    expect(listByRoomRes.status()).toBe(200);
    const roomComments = ((await listByRoomRes.json()) as ApiResponse<CommentItem[]>).content;
    expect(roomComments.some((c) => c.id === commentId)).toBeTruthy();

    // Bước 5: DELETE /api/binh-luan/{id} - Kiểm tra Server chặn quyền xóa của USER (403 Forbidden)
    const deleteRes = await commentService.deleteComment(commentId);
    expect(deleteRes.status()).toBe(403);
  });

  // 3. ROLE ADMIN: Thực hiện trọn vẹn vòng đời CRUD bình luận (Tạo -> Sửa -> Kiểm tra -> Xóa -> Dọn dẹp Admin)
  test('POST/PUT/GET/DELETE /api/binh-luan - Luồng CRUD hoàn chỉnh với tài khoản ADMIN', async ({
    authService,
    userService,
    roomService,
    commentService,
  }) => {
    const uniqueId = `${Date.now()}_${Math.floor(Math.random() * 10000)}`;
    const adminEmail = `admin_cmt_${uniqueId}@gmail.com`;
    const adminPassword = 'Password@123';

    // Bước 1: Tạo tài khoản ADMIN động qua POST /api/users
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

    // Bước 2: Đăng nhập lấy Token quyền ADMIN
    const adminAuth = await authService.loginAndGetToken({
      email: adminEmail,
      password: adminPassword,
    });
    expect(adminAuth.user.role).toBe('ADMIN');
    commentService.setAuthToken(adminAuth.token);

    // Bước 3: Lấy ID phòng có sẵn
    const roomsRes = await roomService.getAllRooms();
    const rooms = ((await roomsRes.json()) as ApiResponse<RoomItem[]>).content;
    const targetRoomId = rooms[0].id;

    // Bước 4: POST /api/binh-luan - Tạo bình luận mới
    const newCommentPayload = {
      id: 0,
      maPhong: targetRoomId,
      maNguoiBinhLuan: adminAuth.user.id,
      ngayBinhLuan: new Date().toISOString(),
      noiDung: `Bình luận gốc từ Admin (${uniqueId})`,
      saoBinhLuan: 4,
    };

    const createRes = await commentService.createComment(newCommentPayload);
    expect([200, 201]).toContain(createRes.status());
    const createdComment = ((await createRes.json()) as ApiResponse<CommentItem>).content;
    const commentId = createdComment.id;
    expect(commentId).toBeGreaterThan(0);

    // Bước 5: PUT /api/binh-luan/{id} - Admin chỉnh sửa nội dung & số sao bình luận
    const updatedPayload = {
      ...newCommentPayload,
      id: commentId,
      noiDung: `Bình luận đã được Admin cập nhật (${uniqueId})`,
      saoBinhLuan: 5,
    };
    const updateRes = await commentService.updateComment(commentId, updatedPayload);
    expect(updateRes.status()).toBe(200);

    // Bước 6: GET /api/binh-luan/lay-binh-luan-theo-phong/{MaPhong} - Xác minh nội dung đã cập nhật
    const listByRoomRes = await commentService.getCommentsByRoom(targetRoomId);
    expect(listByRoomRes.status()).toBe(200);
    const roomComments = ((await listByRoomRes.json()) as ApiResponse<CommentItem[]>).content;
    const updatedItem = roomComments.find((c) => c.id === commentId);
    expect(updatedItem).toBeDefined();
    expect(updatedItem?.noiDung).toBe(updatedPayload.noiDung);
    expect(updatedItem?.saoBinhLuan).toBe(5);

    // Bước 7: DELETE /api/binh-luan/{id} - Admin xóa bình luận thành công (200)
    const deleteRes = await commentService.deleteComment(commentId);
    expect(deleteRes.status()).toBe(200);

    // Bước 8: Cleanup - Xóa tài khoản Admin tạm
    userService.setAuthToken(adminAuth.token);
    await userService.deleteUser(adminAuth.user.id);
  });
});
