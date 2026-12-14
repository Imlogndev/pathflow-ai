# Hướng dẫn Deploy PathFlow AI (Bản Online đa thiết bị — Mức 2)

Toàn bộ mã nguồn đã sẵn sàng chạy trên **Supabase (Auth + PostgreSQL + Storage)** và **Vercel (Frontend + Serverless API `/api/ai` giấu Gemini API Key)**. Chi phí khởi đầu: **0 đồng (Free Tier)**.

---

## Bước 1: Tạo dự án Supabase (2 phút)

1. Truy cập https://supabase.com → đăng nhập → bấm **New Project**.
2. Chọn tên project (VD: `pathflow-ai`), đặt mật khẩu Database, chọn Region gần Việt Nam (VD: **Singapore**), bấm **Create new project**.
3. Sau khi project tạo xong, mở mục **SQL Editor** ở thanh bên trái → bấm **New query**.
4. Copy toàn bộ nội dung trong file `supabase/schema.sql` của project này, dán vào SQL Editor và bấm **Run** (sẽ tự tạo bảng `user_workspaces`, bật bảo mật Row Level Security để mỗi tài khoản chỉ thấy dữ liệu riêng mình, và tạo Storage Bucket `study-resources` lưu file PDF/ảnh tối đa 15MB).
5. *(Khuyên dùng cho đăng ký nhanh)* Vào **Authentication → Providers → Email**:
   - Nếu muốn bạn bè đăng ký xong vào dùng ngay không cần mở email bấm link xác nhận, tắt mục **Confirm email** → bấm **Save**.
6. Vào **Project Settings → API** và copy lại 2 giá trị:
   - **Project URL** (`VITE_SUPABASE_URL`)
   - **anon / public key** (`VITE_SUPABASE_ANON_KEY`)

---

## Bước 2: Lấy Google Gemini API Key miễn phí (1 phút)

1. Truy cập https://aistudio.google.com/apikey
2. Bấm **Create API key** → copy chuỗi key (`GEMINI_API_KEY`).
3. Key này sẽ **chỉ được lưu trên máy chủ Vercel** (dùng trong `api/ai.ts`), **không bao giờ bị lộ ra trình duyệt** — tất cả người dùng đăng nhập vào web của bạn đều dùng được Gemini AI (đọc ảnh thời khóa biểu, tạo lộ trình, cố vấn 4 trụ cột) mà không cần tự nhập key.

---

## Bước 3: Đưa lên GitHub & Deploy lên Vercel (2 phút)

1. Khởi tạo Git và đẩy thư mục `e:\study-timeline-app` lên 1 repository trên GitHub:
   ```bash
   git init
   git add .
   git commit -m "Initial PathFlow AI Cloud ready"
   git branch -M main
   git remote add origin https://github.com/<TEN_GITHUB>/pathflow-ai.git
   git push -u origin main
   ```
2. Truy cập https://vercel.com → bấm **Add New → Project** → chọn repository `pathflow-ai`.
3. Ở mục **Environment Variables**, thêm đúng 3 biến sau:
   - `VITE_SUPABASE_URL` = *(Project URL lấy ở Bước 1)*
   - `VITE_SUPABASE_ANON_KEY` = *(anon key lấy ở Bước 1)*
   - `GEMINI_API_KEY` = *(API key lấy ở Bước 2)*
4. Bấm **Deploy** và chờ ~40 giây.

Xong! Bạn sẽ nhận được link web công khai dạng `https://pathflow-ai.vercel.app` để gửi cho bạn bè cùng đăng ký, đồng bộ giữa điện thoại & máy tính, tải file PDF lên Cloud và dùng AI Gemini miễn phí!

---

## Chạy thử chế độ Cloud ngay trên máy tính (tuỳ chọn)

Nếu muốn test kết nối Supabase ngay trên máy cá nhân:
1. Copy file `.env.example` thành `.env.local` và điền `VITE_SUPABASE_URL`, `VITE_SUPABASE_ANON_KEY`, `GEMINI_API_KEY`.
2. Chạy `npm run dev` (hoặc cài `npm i -g vercel` rồi chạy `vercel dev` để chạy đồng thời cả `/api/ai` trên máy).
