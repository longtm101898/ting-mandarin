# Tīng · Tiếng Trung mỗi ngày

Luyện nghe và nói tiếng Trung cho người Việt mới bắt đầu. Lộ trình 180 ngày gồm 30 chủ đề du lịch và giao tiếp thường ngày, mỗi ngày 30 phút. Bạn có thể học bằng âm thanh, pinyin và bản dịch tiếng Việt mà không cần tập viết chữ Hán.

## Chạy trên máy

Dùng Node.js 24 và npm. Dự án đã có sẵn WebAssembly và 270 đoạn âm thanh, không cần cài thêm thư viện.

```sh
npm run dev
```

Mở [http://127.0.0.1:5173](http://127.0.0.1:5173). Máy chủ thử nghiệm dùng một tài khoản giả lập và lưu tiến độ phía máy chủ trong bộ nhớ cho đến khi dừng tiến trình.

## Kiểm thử

```sh
npm run build
node test.mjs
```

Để kiểm tra giao diện trên màn hình điện thoại, chạy bài kiểm thử Chromium:

```sh
npm install --no-save --package-lock=false playwright
npx playwright install chromium
node test-browser.cjs
```

Để sửa phần Rust trong `src/lib.rs`, cài Rust qua rustup rồi chạy các lệnh sau để kiểm thử và biên dịch lại `web/course.wasm`.

```sh
rustup target add wasm32-unknown-unknown
sh compile.sh
```

## Cấu trúc

- `course.txt`, `goals.txt` và `situations.json` chứa hội thoại, mục tiêu và tình huống thực hành.
- `web/` chứa giao diện, trình phát và tài nguyên hiển thị. Thông tin giấy phép nằm trong [Manrope](web/Manrope-LICENSE.txt) và [MeloTTS](web/MeloTTS-LICENSE.txt).
- `clips/` chứa giọng đọc mẫu theo số thứ tự của câu.
- `build.mjs` đóng gói tài nguyên và mã máy chủ vào `dist/server/index.js`.

## Triển khai

Máy chủ `worker.js` cần cơ sở dữ liệu D1 với tên liên kết `DB` và bảng trong `drizzle/0000_learning.sql`. Cổng xác thực phải loại bỏ giá trị `oai-authenticated-user-id` do máy khách gửi và tự đặt mã người dùng sau khi xác thực. Chỉ dùng `dev.mjs` khi phát triển trên máy cá nhân.

Cấu hình riêng của môi trường triển khai và dữ liệu học của người dùng không nằm trong kho mã nguồn.
