export interface ApiResponse<T> {
  statusCode: number;
  content: T;
  dateTime: string;
  message?: string;
}

export interface SignInPayload {
  email: string;
  password: string;
}

export interface SignUpPayload {
  id?: number;
  name: string;
  email: string;
  password: string;
  phone: string;
  birthday: string;
  gender: boolean;
  role?: 'USER' | 'ADMIN';
}

export interface UserProfile {
  id: number;
  name: string;
  email: string;
  phone: string;
  birthday: string;
  avatar: string | null;
  gender: boolean;
  role: string;
}

export interface AuthContent {
  user: UserProfile;
  token: string;
}

export interface RoomItem {
  id: number;
  tenPhong: string;
  khach: number;
  phongNgu: number;
  giuong: number;
  phongTam: number;
  moTa: string;
  giaTien: number;
  mayGiat: boolean;
  banLa: boolean;
  tivi: boolean;
  dieuHoa: boolean;
  wifi: boolean;
  bep: boolean;
  doXe: boolean;
  hoBoi: boolean;
  banUi: boolean;
  maViTri: number;
  hinhAnh: string;
}

export interface BookingPayload {
  id?: number;
  maPhong: number;
  ngayDen: string; // ISO string: "2026-12-28T00:00:00.000Z"
  ngayDi: string;  // ISO string: "2026-12-30T00:00:00.000Z"
  soLuongKhach: number;
  maNguoiDung: number;
}

export interface BookingItem extends Required<BookingPayload> {}

// --- BÌNH LUẬN (/api/binh-luan) ---
export interface CommentPayload {
  id?: number;
  maPhong: number;
  maNguoiBinhLuan: number;
  ngayBinhLuan: string; // VD: "2026-12-24T09:00:00.000Z"
  noiDung: string;
  saoBinhLuan: number; // Từ 1 đến 5
}

export interface CommentItem extends Required<CommentPayload> {
  tenNguoiBinhLuan?: string;
  avatar?: string;
}

// --- VỊ TRÍ (/api/vi-tri) ---
export interface LocationPayload {
  id?: number;
  tenViTri: string;
  tinhThanh: string;
  quocGia: string;
  hinhAnh: string;
}

export interface LocationItem extends Required<LocationPayload> {}

export interface PaginatedResponse<T> {
  pageIndex: number;
  pageSize: number;
  totalRow: number;
  keywords: string | null;
  data: T[];
}
