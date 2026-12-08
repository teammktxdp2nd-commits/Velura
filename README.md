# Velura – Website bán nội y (Philippines)

Website bán hàng tiếng Anh/Tagalog, kèm trang quản trị cho Sale, Kho và Chăm sóc khách hàng.

## Chạy bản thử trên Mac

Từ thư mục chứa `app`, chạy `bash ./MO_VELURA_MAC.command`. Xem `HUONG_DAN_MAC.txt` ở cùng cấp để cài Node.js, đặt ảnh và kiểm tra một đơn mẫu. Cơ sở dữ liệu PGlite lấy catalog thử từ `local-catalog.json`.

- Trang bán hàng tại http://localhost:3000/
- Trang quản trị tại http://localhost:3000/admin. Tài khoản `admin` và mật khẩu mới được tạo trong `MAT_KHAU_ADMIN_LAN_DAU.txt` ở thư mục gốc.

> Khi chạy trên máy, dữ liệu nằm trong thư mục `.data/`. Chỉ một chương trình được mở cơ sở dữ liệu cùng lúc: tắt `npm run dev` trước khi chạy `npm run db:seed` hoặc `npm run db:migrate`.

## File bí mật `.env.local` (không bao giờ đưa lên GitHub)

| Biến | Ý nghĩa |
|---|---|
| `SESSION_SECRET` | Chuỗi ngẫu nhiên để bảo vệ đăng nhập admin |
| `POS_API_KEY` | Mã API Pancake POS |
| `ADMIN_INITIAL_PASSWORD` | Mật khẩu admin tạo lần đầu |
| `DATABASE_URL` | Để trống khi chạy trên máy. Khi lên mạng thì điền chuỗi kết nối Supabase |

## Quy trình đơn hàng

`Đơn bỏ dở` (khách nhập SĐT nhưng chưa đặt) → `Mới` → `Không nghe máy` → `Đã xác nhận` → `Đã đóng gói` → `Đang giao` → `Giao thành công` / `Hoàn hàng`. Ở các bước trước khi giao, đơn có thể chuyển sang `Đã hủy`.

- Tồn kho bị trừ khi đơn được **xác nhận**, và được cộng lại nếu đơn bị hủy sau đó.
- Nút "Đồng bộ từ POS" trong admin cập nhật biến thể và tồn kho từ Pancake POS.

## Những gì chỉnh được trong Admin → Cài đặt

Hotline, phí ship, mốc freeship, số ngày đổi trả, thông báo đầu trang, banner, FAQ, chính sách, phương thức thanh toán, mã Pixel Facebook/TikTok/GA4, mã sản phẩm POS cần đồng bộ…

## Đưa lên mạng (Vercel + Supabase)

1. Tạo project Supabase, lấy *Connection string* (Transaction pooler), điền vào `DATABASE_URL`.
2. Chạy `npm run db:migrate` rồi `npm run db:seed` với `DATABASE_URL` đó.
3. Đưa code lên GitHub, import vào Vercel, khai báo 4 biến môi trường ở trên.
4. Ảnh tải lên: trên Vercel cần chuyển sang Supabase Storage (sẽ làm ở bước triển khai).
