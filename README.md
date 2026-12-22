# Velura – Website bán nội y (Philippines)

Website bán hàng tiếng Anh/Tagalog, kèm trang quản trị cho Sale, Kho và Chăm sóc khách hàng.

## Chạy bản thử trên Mac

Từ thư mục chứa `app`, chạy `bash ./MO_VELURA_MAC.command`. Xem `HUONG_DAN_MAC.txt` ở cùng cấp để cài Node.js, đặt ảnh và kiểm tra một đơn mẫu. Cơ sở dữ liệu PGlite lấy catalog thử từ `local-catalog.json`.

- Trang bán hàng tại http://localhost:3000/
- Trang quản trị tại http://localhost:3000/admin. Tài khoản `admin` và mật khẩu mới được tạo trong `MAT_KHAU_ADMIN_LAN_DAU.txt` ở thư mục gốc.

> Khi chạy trên máy, dữ liệu nằm trong thư mục `.data/`. Chỉ một chương trình được mở cơ sở dữ liệu cùng lúc: tắt `npm run dev` trước khi chạy `npm run db:seed` hoặc `npm run db:migrate`.

## Cập nhật giao diện trên máy đang phục vụ tên miền

Chạy trong thư mục Velura đang dùng có `package.json` và thư mục `.git`.

1. Dừng tiến trình Velura trên máy chủ. Sao lưu `.env.local`, `.data/` và `public/uploads/` hiện có. Nếu cửa hàng dùng PostgreSQL riêng, tiếp tục dùng cấu hình kết nối của cửa hàng.
2. Kéo mã từ đúng kho GitHub:

   ```bash
   git pull --ff-only origin main
   ```

3. Chạy `npm run db:migrate` để thêm bảng danh mục Malaysia vào cơ sở dữ liệu hiện có. Sau đó chạy `npm run build -- --webpack` rồi khởi động Velura bằng lệnh hiện tại, trên cổng đang nối với Cloudflare Tunnel. Với gói Mac, chạy `bash ./MO_VELURA_MAC.command` từ thư mục cha sau khi build xong.
4. Mở tên miền để kiểm tra banner và video. Trong admin, mở **Cài đặt → Chỉnh giao diện trang bán hàng** và kiểm tra các đơn đã có.

Bản cập nhật giao diện này dùng dữ liệu và cấu hình đang có. Các lệnh khởi tạo dữ liệu dành cho lần cài mới.

## Cửa hàng Malaysia

- Khách chọn **MY** ở góc phải để mở `/my`. Nút **PH** quay về Philippines. Website ghi nhớ lựa chọn quốc gia.
- Để tự chuyển khách tại Malaysia từ trang chủ sang `/my`, bật **IP Geolocation** trong Cloudflare để máy chủ nhận header `CF-IPCountry`. Khách đã chọn quốc gia được giữ theo lựa chọn đó.
- Quản lý danh mục trong **Admin → Sản phẩm → Malaysia · RM**. Nhập giá trực tiếp bằng RM. Danh mục ban đầu trống và chỉ dùng để giới thiệu sản phẩm.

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
