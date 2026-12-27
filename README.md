# PHUONG LAN ENGLISH PRACTICE 2.0

## Thành phần
- `index.html`: cổng học sinh.
- `teacher.html`: cổng giáo viên.
- `student.js`, `teacher.js`, `style.css`, `config.js`: giao diện.
- `worker/`: Cloudflare Worker API và schema D1.

## Kiến trúc bảo mật
GitHub Pages chỉ phục vụ giao diện. Cloudflare Worker xác thực giáo viên, cung cấp câu hỏi không kèm đáp án, nhận bài làm và chấm điểm. Đáp án/lời giải được lưu trong bảng `test_answers` riêng. API nộp bài chỉ trả về điểm; không lưu bài nộp hay thông tin học sinh.

## A. Cài backend Cloudflare (làm một lần)
1. Tạo/đăng nhập tài khoản tại https://dash.cloudflare.com/.
2. Cài Node.js LTS: https://nodejs.org/.
3. Mở Terminal và vào thư mục `worker`.
4. Chạy `npm install`.
5. Chạy `npx wrangler login`.
6. Chạy `npx wrangler d1 create phuong-lan-exams`.
7. Sao chép `database_id` Cloudflare trả về, thay `REPLACE_WITH_D1_DATABASE_ID` trong `worker/wrangler.toml`.
8. Chạy `npx wrangler d1 execute phuong-lan-exams --remote --file=./schema.sql`.
9. Chạy `npx wrangler secret put ADMIN_PASSWORD` và nhập mật khẩu giáo viên mạnh.
10. Chạy `npx wrangler secret put SESSION_SECRET` và nhập chuỗi ngẫu nhiên dài tối thiểu 32 ký tự.
11. Chạy `npx wrangler deploy`. Lưu URL Worker được cấp, dạng `https://phuong-lan-exams.<account>.workers.dev`.

## B. Kết nối frontend
Mở `config.js`, thay `https://REPLACE-WITH-YOUR-WORKER.workers.dev` bằng URL Worker thật (không có dấu / cuối). `ALLOWED_ORIGIN` trong `worker/wrangler.toml` đã đặt là `https://builanthptbl.github.io`. Nếu domain Pages khác, sửa rồi deploy Worker lại.

## C. Đưa lên GitHub Codespaces
Thay/copy các file frontend ở thư mục gốc: `index.html`, `teacher.html`, `style.css`, `config.js`, `student.js`, `teacher.js`. Giữ thư mục `worker`. Commit và Sync Changes. GitHub Pages dùng branch `main`, folder `/ (root)`.

## D. Đường dẫn
- Học sinh: https://builanthptbl.github.io/luyen-thi-thpt/
- Giáo viên: https://builanthptbl.github.io/luyen-thi-thpt/teacher.html

Giáo viên đăng nhập bằng ADMIN_PASSWORD đã đặt trong Cloudflare.

## E. Tạo đề
Vào teacher.html, đăng nhập, tạo đề, nhập câu hỏi và 4 phương án, chọn đáp án đúng, rồi lưu nháp hoặc xuất bản. Đề xuất bản sẽ hiện ở cổng học sinh. PDF text-based có thể trích xuất văn bản để tham khảo; PDF scan cần OCR. Công cụ chưa tự phân tích PDF thành bộ câu hỏi hoàn chỉnh, giáo viên cần rà soát và nhập câu hỏi/đáp án.

## Giới hạn cần biết
- Bản này dùng một mật khẩu quản trị chung, chưa có tài khoản riêng từng giáo viên.
- Học sinh không cần đăng nhập. Họ nhập tên/lớp tại trình duyệt; thông tin này không được gửi/lưu lên máy chủ.
- Không lưu kết quả/bài làm tập trung; điểm chỉ trả về học sinh sau khi chấm.
- Để dùng trong kỳ thi quan trọng, nên bổ sung mã truy cập đề, giới hạn lượt nộp/rate limiting và kiểm thử bảo mật. Không dùng bản nền tảng này như hệ thống thi có giám sát chống gian lận.
- Không đưa ADMIN_PASSWORD hoặc SESSION_SECRET vào GitHub. Không tạo lại D1 mỗi lần cập nhật.
