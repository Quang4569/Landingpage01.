# AURA DRIVE — landing page ô tô

Dự án mẫu gồm website React, API Node.js và MySQL, chạy bằng Docker Compose. Website có trang đăng ký, đăng nhập, đăng xuất và form gửi yêu cầu lái thử.

Đây là **dự án riêng** phát triển từ mẫu AURA trước đó. Dự án có tên Docker và volume dữ liệu riêng; dữ liệu của mẫu AURA cũ không tự chuyển sang bản này.

## 1. Yêu cầu

- Cài và mở Docker Desktop.
- Cổng **8084** trên máy đang trống.
- Có internet lần đầu chạy để Docker tải image và thư viện.

## 2. Mở và chạy dự án

1. Giải nén file ZIP.
2. Mở VS Code → **File → Open Folder** → chọn thư mục `aura-oto-docker`. Bên trong thư mục này có file `docker-compose.yml`.
3. Chọn **Terminal → New Terminal**.
4. Tại Terminal của thư mục dự án, chạy:

```bash
docker compose up -d --build
```

Đợi các container khởi động. Lần đầu có thể mất vài phút. Kiểm tra bằng:

```bash
docker compose ps
```

Mở trang web tại **http://localhost:8084**. Hai trang tài khoản:

- Đăng ký: **http://localhost:8084/dang-ky**
- Đăng nhập: **http://localhost:8084/dang-nhap**

Nếu cổng 8084 đã được dùng, đổi số **8084** bên trái trong `docker-compose.yml`, ví dụ `127.0.0.1:8085:80`, rồi chạy lại lệnh khởi động.

## 3. Thử đăng ký và đăng nhập

1. Trên website chọn **Đăng ký**.
2. Điền họ tên, email và mật khẩu, nhập lại mật khẩu rồi bấm **Đăng ký**.
3. Tạo tài khoản thành công sẽ chuyển sang trang đăng nhập.
4. Nhập email và mật khẩu đã đăng ký. Sau khi đăng nhập, tên của bạn xuất hiện trên thanh đầu trang.
5. Nhấn **Đăng xuất** để kết thúc phiên.

Mật khẩu cần ít nhất 8 ký tự và bị giới hạn 72 byte theo thư viện bcrypt. Website không lưu mật khẩu gốc; bảng `users` lưu bản băm mật khẩu. Bạn cần tự tạo tài khoản mẫu, dự án không có tài khoản đăng nhập sẵn. Đăng ký lái thử hiện không bắt buộc có tài khoản.

## 4. Kiểm tra dữ liệu MySQL

Tại Terminal đang mở thư mục dự án, chạy:

```bash
docker compose exec db mysql -u aura_user -p aura_showroom
```

Khi thấy `Enter password:`, nhập mật khẩu **`aura_demo_2026`** rồi nhấn Enter. Khi gõ, mật khẩu không hiện trên màn hình.

Trong MySQL, xem bảng và danh sách tài khoản:

```sql
SHOW TABLES;
SELECT id, full_name, email, created_at FROM users ORDER BY id DESC;
```

Xem yêu cầu lái thử:

```sql
SELECT id, full_name, phone, car_model, message, created_at
FROM registrations ORDER BY id DESC;
```

Gõ `exit` để thoát. Bảng `sessions` lưu thông tin phiên đăng nhập; bản mẫu dùng cookie HttpOnly để duy trì phiên.

## 5. Các phần của dự án

| Phần | File | Nhiệm vụ |
| --- | --- | --- |
| Trang chủ | `frontend/src/Home.jsx` | Nội dung landing page và form lái thử |
| Tài khoản | `frontend/src/AuthPage.jsx` | Giao diện đăng nhập, đăng ký |
| Điều hướng | `frontend/src/App.jsx` | Liên kết các trang React |
| Trạng thái đăng nhập | `frontend/src/AuthContext.jsx` | Gọi API và lưu trạng thái tài khoản trên giao diện |
| Giao diện | `frontend/src/styles.css`, `frontend/src/auth.css` | Bố cục, màu sắc |
| API tài khoản | `backend/src/auth.mjs` | Tạo tài khoản, đăng nhập, đăng xuất |
| API và MySQL | `backend/src/app.mjs`, `backend/src/server.mjs` | Form, API và kết nối MySQL |
| Tạo bảng | `database/init.sql` | Tạo `users`, `sessions`, `registrations` cho database mới |
| Docker | `docker-compose.yml` | Cấu hình các dịch vụ `web`, `api`, `db` |

Sau khi sửa code, lưu file và chạy lại:

```bash
docker compose up -d --build
```

Nếu giao diện chưa cập nhật, nhấn **Ctrl + Shift + R** trong trình duyệt. File `database/init.sql` được MySQL chạy khi tạo volume mới; chỉnh file này sẽ không tự thay đổi bảng trong volume đã có.

## 6. Kiểm tra khi gặp lỗi

- Xem trạng thái: `docker compose ps`
- Xem log API: `docker compose logs -f api`
- Xem log MySQL: `docker compose logs -f db`
- Kiểm tra API kết nối MySQL: **http://localhost:8084/api/health**
- Nhấn **Ctrl + C** để dừng xem log.

Để dừng container, chạy:

```bash
docker compose down
```

Lệnh này giữ lại volume MySQL. Không thêm `-v` nếu muốn giữ dữ liệu.

## 7. Giới hạn của bản mẫu

Đây là dự án học tập, thương hiệu và hình ảnh mang tính minh họa. Mật khẩu cơ sở dữ liệu trong Docker Compose chỉ để thử trên máy cá nhân. Bản mẫu chưa có xác thực email, quên mật khẩu, trang quản trị hay gửi email. Trước khi đưa lên mạng hoặc dùng dữ liệu thật cần cấu hình HTTPS, cookie an toàn, quản lý bí mật và hoàn thiện bảo mật theo môi trường triển khai.
