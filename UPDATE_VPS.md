# Cập nhật profile.modoha.io.vn trên VPS

Dự án dùng Next.js static export (`output: 'export'`). Website chạy bằng nội dung thư mục `out/`; không cần restart Node/PM2 nếu đang phục vụ bằng Nginx static. Hướng dẫn này dành cho một VPS đã có domain và HTTPS hoạt động.

## 1. Kiểm tra cấu hình đang dùng trên VPS

SSH vào VPS, chạy:

```bash
sudo nginx -T 2>&1 | less
```

Tìm `server_name profile.modoha.io.vn`, xem `root` trong server block HTTPS của domain này.

- Nếu có `root /var/www/...`: cập nhật đúng thư mục đó theo bước dưới.
- Nếu có `proxy_pass`: VPS đang dùng cách triển khai khác. Kiểm tra service/container phía sau trước khi cập nhật; không áp dụng lệnh copy vào một thư mục tự đoán.
- Không sửa server block hoặc xin lại SSL chỉ để cập nhật nội dung.

## 2. Build ở máy Windows

PowerShell trong repo:

```powershell
cd D:\Project\Profile
git pull --ff-only origin main
npm.cmd ci
if ($LASTEXITCODE -ne 0) { throw 'Cài dependency thất bại' }
npm.cmd run build
if ($LASTEXITCODE -ne 0) { throw 'Build thất bại' }
if (!(Test-Path out/index.html)) { throw 'Thiếu out/index.html' }
tar -czf profile-static.tar.gz -C out .
if ($LASTEXITCODE -ne 0) { throw 'Đóng gói thất bại' }
scp .\profile-static.tar.gz USER_SSH@IP_VPS:profile-static.tar.gz
if ($LASTEXITCODE -ne 0) { throw 'Upload thất bại' }
```

Thay `USER_SSH`, `IP_VPS`. Nếu dùng SSH port riêng, thêm `-P PORT` cho `scp`. Archive chỉ chứa file trong `out/`, không cần upload source, `.next`, `node_modules` hoặc Blender. Có thể bỏ qua `git pull` khi build ngay tại checkout vừa commit/push.

## 3. Đưa bản build mới vào thư mục Nginx

Chạy trong **Bash trên VPS**. Thay `WEB_ROOT` bằng đường dẫn `root` đã xác nhận ở bước 1. Nếu `root` là symlink như `current`, lệnh này cập nhật release đích đang chạy; nếu bạn đã có quy trình tạo release/switch symlink, dùng quy trình đó thay thế.

```bash
set -e
WEB_ROOT='/DUONG_DAN_ROOT_NGINX_DA_XAC_NHAN'
test "$WEB_ROOT" != '/DUONG_DAN_ROOT_NGINX_DA_XAC_NHAN'
test -f "$HOME/profile-static.tar.gz"
LIVE_DIR="$(readlink -f "$WEB_ROOT")"
case "$LIVE_DIR" in
  /var/www/*|/srv/www/*) ;;
  *) echo 'Dừng: kiểm tra lại web root. Hướng dẫn mặc định chỉ cho /var/www hoặc /srv/www.'; exit 1 ;;
esac
sudo test -d "$LIVE_DIR"
sudo test -f "$LIVE_DIR/index.html"

STAMP="$(date -u +%Y%m%dT%H%M%S)-$$"
BACKUP_DIR="/var/backups/profile-$STAMP"
STAGING_DIR="$(mktemp -d)"
sudo mkdir -p "$BACKUP_DIR"
sudo cp -a "$LIVE_DIR/." "$BACKUP_DIR/"
tar -xzf "$HOME/profile-static.tar.gz" -C "$STAGING_DIR"
test -s "$STAGING_DIR/index.html"
test -s "$STAGING_DIR/models/room.glb"
sudo cp -a "$STAGING_DIR/." "$LIVE_DIR/"
sudo find "$LIVE_DIR" -type d -exec chmod 755 {} +
sudo find "$LIVE_DIR" -type f -exec chmod 644 {} +
printf 'Backup: %s\nUpdated root: %s\n' "$BACKUP_DIR" "$LIVE_DIR"
```

Cách copy này giữ bundle `_next` cũ để tab đang mở có thể tải tiếp. Không dùng `rsync --delete` tùy tiện trong thư mục chứa site khác hoặc file tự quản lý. Việc copy không nguyên tử; nên cập nhật lúc ít truy cập. Với hệ thống cần chuyển bản tức thì, dùng quy trình release + symlink hiện có.

Nếu thiếu `tar`, cài bằng package manager của hệ điều hành. File backup nằm ngoài web root. Ghi lại đường dẫn backup được in ra; giữ nguyên cửa sổ SSH nếu muốn dùng lại các biến ở bước tiếp theo.

## 4. Kiểm tra

```bash
curl -I https://profile.modoha.io.vn/
curl -I https://profile.modoha.io.vn/models/room.glb
curl -I https://profile.modoha.io.vn/cv/NguyenThanhDong-EN.html
curl -I https://profile.modoha.io.vn/cv/NguyenThanhDong-VI.html
```

Các URL trên phải trả 200. Mở trình duyệt và tải lại bằng `Ctrl + Shift + R`, kiểm tra địa điểm Cần Thơ, thứ tự dự án, ảnh đại diện, EN/VI và phần kinh nghiệm xổ chi tiết. Nếu dùng Cloudflare/CDN và vẫn thấy nội dung cũ, purge cache HTML, CV và ảnh dự án liên quan.

Không cần reload Nginx khi chỉ thay file. Chỉ chạy `sudo nginx -t && sudo systemctl reload nginx` nếu thực sự đã thay cấu hình.

## 5. Khôi phục nếu cần

Trong cùng phiên SSH, sau khi xác nhận `$BACKUP_DIR` là bản backup vừa tạo và `$LIVE_DIR` đúng site:

```bash
sudo test -s "$BACKUP_DIR/index.html"
sudo cp -a "$BACKUP_DIR/." "$LIVE_DIR/"
curl -I https://profile.modoha.io.vn/
```

Đây là khôi phục bằng cách ghi đè file từ backup; file mới không có trong backup vẫn còn trên đĩa. Nếu dùng release + symlink, rollback bằng cách trỏ lại release trước thay vì copy.
