# Tīng · Tiếng Trung mỗi ngày

Luyện nghe và nói tiếng Trung cho người Việt mới bắt đầu. Lộ trình 180 ngày gồm 30 chủ đề du lịch và giao tiếp thường ngày, mỗi ngày 30 phút. Bạn có thể học bằng âm thanh, pinyin và bản dịch tiếng Việt mà không cần tập viết chữ Hán.

Trong **Tra câu** và **Sổ tay**, bạn có thể tìm bằng tiếng Việt, Pinyin có số thanh (ví dụ `ni3 hao3`), hoặc chữ Hán. Các ký tự phồn thể thường gặp trên biển chỉ dẫn như `臺北車站` cũng tìm được câu tương ứng trong bài.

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
node test-sync-browser.cjs
node test-mobile-ui.cjs
node test-accessibility.cjs
```

Có thể dùng `npx playwright install webkit` và đặt `TING_BROWSER=webkit` để chạy các bộ kiểm thử trên WebKit.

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

### Cloudflare Workers và D1

Bản Cloudflare phục vụ trang học công khai và lưu tiến độ trên trình duyệt. Chọn **Đăng nhập để đồng bộ** trên từng thiết bị để đồng bộ bài học và sổ tay. Các thay đổi đang chờ thường được ưu tiên; đồng hồ và tổng thời gian không lùi vì bản ghi cũ, và một bộ đếm từ trước khi hoàn thành không mở lại bài đã hoàn thành ở thiết bị khác.

Trong lúc chờ cấu hình Access, thêm ` -- --local-only` vào cuối lệnh build trong `wrangler.jsonc` để chỉ lưu trên thiết bị. Bỏ tùy chọn này khi bật đồng bộ.

1. Chạy `npm ci`, sao chép `wrangler.example.jsonc` thành `wrangler.jsonc` và đăng nhập bằng `npx wrangler login`.
2. Chạy `npx wrangler d1 create ting-mandarin`, điền `database_id` vào cấu hình rồi chạy `npx wrangler d1 migrations apply DB --remote`.
3. Trong Cloudflare Zero Trust, bật One-time PIN. Tạo ứng dụng Access loại Self-hosted cho đường dẫn `ting-mandarin.<subdomain>.workers.dev/state`. Tạo chính sách Allow với Emails chỉ gồm địa chỉ của bạn.
4. Đặt `TEAM_DOMAIN` thành URL của nhóm (dạng `https://<team>.cloudflareaccess.com`, bỏ dấu gạch chéo cuối) và `POLICY_AUD` thành Application Audience của ứng dụng Access.
5. Chạy `npx wrangler deploy` rồi `npx wrangler secret put OWNER_EMAIL` và nhập cùng địa chỉ email. Worker kiểm tra chữ ký của Cloudflare Access và địa chỉ này trước khi đọc hoặc ghi D1.

Wrangler tự chạy `npm run build:cloudflare` để xuất tài nguyên vào `dist/public`. Kiểm tra cấu hình bằng `npx wrangler deploy --dry-run`. Chạy `node test-cloudflare.mjs` sau khi build để kiểm tra bản xuất và quyền đồng bộ với dữ liệu mô phỏng.
