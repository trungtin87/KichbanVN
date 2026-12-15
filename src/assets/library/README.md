# Thư mục tài nguyên tự động quét (Auto-Scanned Assets)

Mọi file `.svg`, `.png`, `.webp`, `.jpg`, `.jpeg` thả vào đây sẽ được ứng dụng **tự động quét và hiển thị** trong thư viện (cả khi chạy cục bộ lẫn khi build lên GitHub Pages).

## Cấu trúc thư mục gợi ý

- `characters/` — Nhân vật (hiển thị ngay trong mục **Thêm → Nhân vật** và **Thư viện riêng**).
  - Có thể tạo thư mục con theo tên nhân vật để tự gom nhóm, ví dụ:
    - `characters/trixcy/front.svg`
    - `characters/trixcy/3q-left.svg`
    - `characters/trixcy/profile.png`
    - `characters/trixcy/back.webp`
- `backgrounds/` — Bối cảnh (hiển thị ngay trong mục **Thư viện → Bối cảnh** và **Thư viện riêng**).
- `props/` — Đạo cụ & vật thể (hiển thị trong **Thư viện riêng** và tab **Đạo cụ**).

Nếu thả file trực tiếp ngay trong `src/assets/library/`, ứng dụng vẫn tự động quét và đưa vào mục **Nhân vật**.

## Lưu ý

- Tên file sẽ được chuyển thành tên hiển thị (ví dụ `trixcy_happy.svg` → `trixcy happy`).
- Khi thêm file mới vào thư mục khi đang chạy GitHub Pages, chỉ cần `commit` + `push` — GitHub Actions sẽ tự động build lại và cập nhật thư viện.
- Bạn cũng có thể tải file trực tiếp trong ứng dụng (lưu trên trình duyệt bằng IndexedDB, không giới hạn 5MB như localStorage).
