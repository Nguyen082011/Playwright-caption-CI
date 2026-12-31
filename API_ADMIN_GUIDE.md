# Giải thích source Playwright - Phần API Backend & UI Admin (CyberSoftbnb)

Phân hệ này đảm nhiệm kiểm thử tự động toàn diện cho tầng **API Backend** (`https://airbnbnew.cybersoft.edu.vn`) và giao diện quản trị **UI Admin** (`/admin`). Phạm vi bao gồm: kiểm tra sức khỏe hệ thống (Smoke Test), xác thực & phân quyền (Authentication & RBAC), luồng nghiệp vụ CRUD khép kín (Vị trí, Phòng thuê, Người dùng, Đặt phòng, Bình luận), kiểm thử dữ liệu đầu vào phía Server (Data-Driven Server-side Validation) và kiểm thử cả 4 phân hệ giao diện quản trị bằng Page Object Model (POM).

---

## 1. Luồng vận hành & Quản lý vòng đời dữ liệu tự động

Khác với UI Client thông thường, các kịch bản API và Admin thao tác trực tiếp làm thay đổi dữ liệu trong Database (Thêm/Sửa/Xóa). Để đảm bảo **không để lại dữ liệu rác trên server CyberSoft** sau mỗi lần chạy (kể cả khi test bị fail giữa chừng), hệ thống vận hành theo 3 bước khép kín:

1. **`global-setup.ts` (Khởi tạo trước toàn bộ suite):** Tự động gọi `POST /api/users` tạo một tài khoản `ADMIN` ngẫu nhiên, đăng nhập lấy `id` và JWT `token`, sau đó lưu ra file tạm `.admin-session.json`.
2. **Thực thi Test (API & UI Admin):**
   - **Tầng API (`tests/api/*.spec.ts`):** Sử dụng `fixtures/apiFixture.ts` tiêm các Service (`AuthService`, `RoomService`, `LocationService`...) vào test. Các test tạo dữ liệu mới đều đặt lệnh xóa trong khối `finally` (sử dụng token Admin từ `.admin-session.json` qua helper `cleanupWithAdmin()`) để dọn dẹp ngay lập tức.
   - **Tầng UI Admin (`tests/admin/*.spec.ts`):** Sử dụng `fixtures/fixture.ts` tiêm các Page Object (`AdminLocationPage`, `AdminUserPage`, `AdminRoomPage`, `AdminBookingPage`). Đọc thông tin đăng nhập từ `.admin-session.json` để đăng nhập qua giao diện thật và thực hiện kiểm thử E2E.
3. **`global-teardown.ts` (Dọn dẹp sau cùng):** Đọc `.admin-session.json`, gọi `DELETE /api/users?id=...` để xóa sạch tài khoản Admin tạm trên server và xóa luôn file `.admin-session.json` ở máy local.

---

## 2. Cấu trúc thư mục & Các file cấu hình liên quan

| File / Thư mục | Vai trò trong hệ thống | Khi nào cần chỉnh sửa |
| :--- | :--- | :--- |
| `global-setup.ts` | Tạo tài khoản `ADMIN` tạm qua API và lưu session ra `.admin-session.json`. | Khi endpoint tạo user hoặc cấu trúc payload đăng ký Admin thay đổi. |
| `global-teardown.ts` | Xóa tài khoản `ADMIN` tạm trên server và xóa file `.admin-session.json`. | Khi endpoint xóa user thay đổi. |
| `api/clients/BaseApiClient.ts` | Lớp cha đóng gói `APIRequestContext`, tự động gắn `tokenCybersoft`, JWT `token`, in log console và **đính kèm JSON Request/Response vào Allure/HTML Report**. | Khi thay đổi header xác thực chung hoặc định dạng log báo cáo. |
| `api/services/*.ts` | Các Service Object tương ứng từng module nghiệp vụ (`Auth`, `Room`, `Location`, `Booking`, `Comment`, `User`). | Khi Backend bổ sung endpoint mới hoặc đổi đường dẫn API. |
| `api/types/api.types.ts` | Định nghĩa toàn bộ TypeScript Interface cho Request Payload và Response Body. | Khi schema dữ liệu trả về từ Swagger thay đổi. |
| `Data/apiValidationData.json` | Chứa bộ dữ liệu kiểm thử Data-Driven cho các case bỏ trống và sai định dạng (Sign-in, Sign-up, Comment). | Khi cần bổ sung thêm các trường hợp biên hoặc dữ liệu lỗi mới. |
| `fixtures/apiFixture.ts` | Khởi tạo và tiêm các API Service + helper `loginViaApiToUI` vào test block. | Khi tạo thêm Service class mới trong `api/services/`. |
| `pages/admin/*.ts` | Chứa 4 Page Object cho giao diện `/admin` (`AdminLocationPage`, `AdminUserPage`, `AdminRoomPage`, `AdminBookingPage`). | Khi UI trang quản trị thay đổi locator hoặc luồng thao tác. |
| `.github/workflows/ci.yml` | Cấu hình CI/CD tự động chạy test và xuất Allure Report khi push/pull request. | Khi đổi nhánh kích hoạt hoặc lệnh chạy test trên CI. |

### Biến cấu hình bổ sung trong `.env`

| Biến | Mặc định | Tác dụng |
| :--- | :--- | :--- |
| `API_BASE_URL` | `https://airbnbnew.cybersoft.edu.vn` | Địa chỉ gốc của Backend API dùng cho `BaseApiClient` và `globalSetup/Teardown`. |
| `TOKEN_CYBERSOFT` | *(Token khóa học)* | Mã định danh bắt buộc truyền trong header mọi request gửi lên server CyberSoft. |
| `TEST_USER_EMAIL` | `test18@gmail.com` | Tài khoản quyền `USER` dùng để kiểm thử các kịch bản phân quyền (chặn 403) và đặt phòng/bình luận. |
| `TEST_USER_PASSWORD` | `123456` | Mật khẩu của tài khoản `USER` mặc định. |

---

## 3. Kiến trúc API Service Layer & Fixtures

Áp dụng mô hình **Service Object Model (SOM)** giúp tách biệt hoàn toàn logic gọi HTTP khỏi phần khẳng định kết quả (`expect`) trong file spec.

### `api/clients/BaseApiClient.ts`
- **Quản lý Token tập trung:** Cung cấp `setAuthToken(token)` và `clearAuthToken()` để linh hoạt chuyển đổi quyền (Guest -> User -> Admin) ngay trong cùng một kịch bản test.
- **Tự động đính kèm bằng chứng (Evidence Attachment):** Phương thức `logAndAttach()` tự động bắt mọi cặp Request (Method, URL, Payload) và Response (Status, Body) để đính kèm thành file `.json` vào từng bước của **Allure Report / HTML Report**, đóng vai trò tương đương ảnh chụp màn hình bên UI Test.

### Các lớp Service (`api/services/`)

| File Service | Các phương thức chính | Nghiệp vụ đảm nhiệm |
| :--- | :--- | :--- |
| `AuthService.ts` | `signIn()`, `signUp()`, `loginAndGetToken()` | Đăng ký, đăng nhập và trích xuất nhanh JWT Token + thông tin User. |
| `LocationService.ts` | `getAllLocations()`, `searchLocationsPaginated()`, `getLocationById()`, `createLocation()`, `updateLocation()`, `deleteLocation()` | Quản lý danh sách vị trí, tìm kiếm phân trang và CRUD vị trí. |
| `RoomService.ts` | `getAllRooms()`, `getRoomById()`, `getRoomsByLocation()`, `createRoom()`, `updateRoom()`, `deleteRoom()` | Truy vấn phòng thuê, lọc phòng theo mã vị trí và CRUD phòng. |
| `BookingService.ts` | `getAllBookings()`, `createBooking()`, `getBookingById()`, `getBookingsByUser()`, `deleteBooking()` | Tạo lượt đặt phòng, tra cứu lịch sử đặt theo người dùng và hủy đặt phòng. |
| `CommentService.ts` | `getAllComments()`, `getCommentsByRoom()`, `createComment()`, `updateComment()`, `deleteComment()` | Xem, đăng, chỉnh sửa và xóa bình luận đánh giá phòng. |
| `UserService.ts` | `createUser()`, `getUserById()`, `searchUsers()`, `deleteUser()` | Tạo tài khoản (bao gồm role `ADMIN`), tra cứu, tìm kiếm và xóa người dùng. |

---

## 4. Kiến trúc Page Objects cho UI Admin (`pages/admin/`)

Toàn bộ 4 phân hệ của giao diện quản trị `/admin` (xây dựng trên thư viện Ant Design) được đóng gói thành 4 Page Object độc lập và đăng ký vào `fixtures/fixture.ts`:

### `pages/admin/AdminLocationPage.ts` (Quản lý Vị trí)
- `gotoAdminLocation()`: Điều hướng tới `/admin`, mở tab **Quản lý vị trí** và chờ bảng dữ liệu hiển thị.
- `createLocationOnUI(tenViTri, tinhThanh, quocGia)`: Mở modal thêm mới, tự động tạo buffer ảnh PNG giả lập (1x1 pixel) để upload lên `input[type="file"]`, điền thông tin và lưu.
- `searchLocation(keyword)`, `updateLocationName(oldName, newName)`, `deleteLocation(locationName)`: Tìm kiếm, chờ thông báo toast biến mất trước khi mở modal chỉnh sửa tên và xác nhận xóa vị trí trên bảng Ant Design.

### `pages/admin/AdminUserPage.ts` (Quản lý Người dùng)
- `gotoAdminUsers()`: Mở tab **Quản lý người dùng**.
- `createUserOnUI(data)`: Điền đầy đủ thông tin (`Name`, `Email`, `Phone`, `Password`), chọn `Giới tính` từ Ant Select, chọn `Ngày sinh`, tick radio button chức vụ (`Admin` / `User`) và lưu.
- `searchUser(keyword)`, `updateUserName(oldName, newName)`, `deleteUser(identifier)`: Tìm kiếm theo tên, cập nhật họ tên (kèm tự động điền lại SĐT/Ngày sinh hợp lệ để tránh bug hiển thị `Invalid Date` của trang demo) và xóa người dùng.

### `pages/admin/AdminRoomPage.ts` (Quản lý Phòng)
- `gotoAdminRooms()`: Mở tab **Quản lý Room**.
- `createRoomOnUI(data)`: Upload ảnh phòng giả lập, điền `Tên phòng`, `Mô tả`, `Số khách`, `Số phòng ngủ`, `Số giường ngủ`, `Số phòng tắm`, `Giá phòng`, chọn `Vị trí` từ dropdown và bật công tắc (`Switch`) tiện nghi.
- `searchRoom(keyword)`, `updateRoomName(oldName, newName)`, `deleteRoom(roomName)`: Tìm kiếm, cập nhật tên phòng và xóa phòng.

### `pages/admin/AdminBookingPage.ts` (Quản lý Booking)
- `gotoAdminBookings()`: Mở tab **Quản lý Booking** và chờ dòng đầu tiên hiển thị mã đặt phòng dạng số (`/^\d+$/`).
- `searchBooking(keyword)`: Tìm kiếm đặt phòng theo mã đặt phòng thực tế trên bảng.

---

## 5. Danh sách Kịch bản Kiểm thử (Test Suites)

### A. Tầng API Backend (`tests/api/`)

| File Spec | Nhóm kịch bản & ID | Mục tiêu kiểm thử & Phát hiện thực tế |
| :--- | :--- | :--- |
| `auth.api.spec.ts` | `POST /api/auth/signup`, `signin` | Kiểm tra đăng ký tài khoản mới thành công, đăng nhập trả về JWT Token hợp lệ và từ chối khi sai mật khẩu (400/404). |
| `locations.api.spec.ts` | `GET/POST/PUT/DELETE /api/vi-tri` | Kiểm tra lấy danh sách, tìm kiếm phân trang, chặn quyền `USER` thường tạo vị trí (`403 Forbidden`) và luồng CRUD đầy đủ với `ADMIN`. |
| `rooms.api.spec.ts` | `GET/POST/PUT/DELETE /api/phong-thue` | Kiểm tra schema dữ liệu phòng, lọc phòng theo vị trí, chặn quyền `USER` (`403`) và luồng CRUD phòng hoàn chỉnh với `ADMIN`. |
| `booking.api.spec.ts` | `POST/GET/DELETE /api/dat-phong` | Kiểm thử luồng E2E: Đăng ký user -> Chọn phòng -> Tạo đặt phòng -> Đối chiếu lịch sử đặt phòng của user -> Xóa đặt phòng. |
| `comments.api.spec.ts` | `POST/GET/PUT/DELETE /api/binh-luan` | Kiểm tra chặn tạo bình luận khi thiếu Token (`401/403`), quyền `USER` tạo bình luận nhưng bị chặn xóa (`403`), và quyền `ADMIN` CRUD bình luận. |
| `users.api.spec.ts` | `GET /api/users/{id}`, `search` | Truy vấn thông tin user hợp lệ, kiểm tra lỗi khi ID không tồn tại (`400/404`) và tìm kiếm user theo từ khóa. |
| `validation.api.spec.ts` | `@smoke`, Data-Driven Validation, Security, Business Logic | - **Smoke Test:** Kiểm tra nhanh các API công khai (`HTTP 200`).<br>- **Data-Driven (`apiValidationData.json`):** Kiểm tra bỏ trống & sai định dạng cho Sign-in, Sign-up, Comment.<br>- **Trùng dữ liệu:** Từ chối đăng ký trùng Email (`400`).<br>- **Security Header:** Từ chối request thiếu `tokenCybersoft` (`401/403`).<br>- **Bắt 05 ca lỗi Server-side Validation thực tế (`[BUG SERVER]`):** Sign-in bỏ trống email & password (`200`), Sign-up email sai định dạng (`200`), Bình luận rỗng (`201`), Bình luận số sao > 5 (`201`) và Đặt phòng có `ngayDi < ngayDen` (`201`). |

### B. Tầng Giao diện Quản trị (`tests/admin/` — 9 Test Cases)

| File Spec | Test Case ID | Kịch bản kiểm thử |
| :--- | :--- | :--- |
| `admin-location.spec.ts` | `ADMIN_01` | **Bảo mật phân quyền UI:** Tài khoản `USER` thường cố tình truy cập URL `/admin` sẽ bị chặn/điều hướng ra ngoài. |
| `admin-location.spec.ts` | `ADMIN_02` | **CRUD Vị trí E2E:** Đăng nhập Admin -> Thêm vị trí mới (kèm upload ảnh) -> Tìm kiếm -> Sửa tên -> Xóa vị trí. |
| `admin-user.spec.ts` | `ADMIN_USER_01` | **CRUD Người dùng E2E:** Thêm user mới -> Tìm kiếm theo tên -> Cập nhật họ tên -> Xóa user. |
| `admin-user.spec.ts` | `ADMIN_USER_02`, `03` | **Client-side Validation:** Kiểm tra cảnh báo bắt buộc nhập khi để trống form và thông báo `"Họ tên nhập chưa đúng!"` khi nhập tên chứa số/ký tự đặc biệt. |
| `admin-room.spec.ts` | `ADMIN_ROOM_01` | **CRUD Phòng E2E:** Thêm phòng mới (kèm upload ảnh, chọn vị trí, bật tiện nghi) -> Tìm kiếm -> Sửa tên phòng -> Xóa phòng. |
| `admin-room.spec.ts` | `ADMIN_ROOM_02` | **Client-side Validation:** Kiểm tra hệ thống hiển thị cảnh báo đỏ khi bỏ trống các trường số lượng (`Số khách`, `Số phòng ngủ`, `Số giường ngủ`, `Số phòng tắm`, `Giá phòng`). |
| `admin-booking.spec.ts` | `ADMIN_BOOKING_01`, `02` | **Quản lý Booking UI:** Kiểm tra hiển thị đầy đủ các cột danh sách đặt phòng, tìm kiếm theo mã đặt phòng số và kiểm tra nút thao tác trên bảng. |

---

## 6. Hướng dẫn chạy kiểm thử & Xem báo cáo

Các câu lệnh npm đã được cấu hình sẵn trong `package.json` để chạy độc lập từng phân hệ hoặc chạy toàn bộ dự án:

```bash
# 1. Chạy toàn bộ bộ kiểm thử API Backend
npm run test:api

# 2. Chỉ chạy các kịch bản Smoke Test của API
npm run test:api:smoke

# 3. Chạy toàn bộ 4 file kiểm thử giao diện UI Admin (kèm hiển thị trình duyệt)
npx playwright test tests/admin/ --project=chromium --headed

# 4. Chạy gộp cả API và UI Admin (chạy tuần tự 1 worker tránh xung đột session Admin)
npm run test:api-admin

# 5. Mở báo cáo Allure Report (kèm file đính kèm Request/Response JSON và Video/Screenshot khi fail)
npm run report:allure

# 6. Mở báo cáo HTML mặc định của Playwright
npm run report:html
```

---

## 7. Xử lý sự cố thường gặp (Troubleshooting)

| Tình huống | Nguyên nhân & Cách xử lý |
| :--- | :--- |
| Lỗi `401/403` trên toàn bộ API | Kiểm tra lại biến `TOKEN_CYBERSOFT` trong file `.env` xem đã hết hạn chưa. |
| Test trong `validation.api.spec.ts` báo `FAILED` với tiền tố `[BUG SERVER]` | Đây là hành vi **đúng nghiệp vụ QA**: 05 ca này cố tình gửi dữ liệu sai (bỏ trống email & password khi Sign-in, email thiếu `@`, bình luận rỗng, số sao = 10, ngày đi trước ngày đến) nhưng Backend CyberSoft trả về `200/201` thay vì `400/404/422`. Mở tab **Attachments** trong Allure Report để xem chi tiết Request/Response làm bằng chứng báo cáo lỗi. |
| Chạy đơn lẻ 1 test không qua `globalSetup` | Nếu chạy bằng extension VS Code mà tắt `globalSetup`, file `.admin-session.json` sẽ chưa được tạo. Hãy chạy bằng lệnh CLI (`npx playwright test ...`) để kích hoạt đầy đủ vòng đời `globalSetup` -> `test` -> `globalTeardown`. |
