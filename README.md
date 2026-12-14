# PathFlow — Lộ trình học & Timeline công việc hằng ngày

Ứng dụng web quản lý lộ trình học tập (Learning Roadmap) kết hợp sắp xếp lịch công việc hằng ngày theo khung giờ (Daily Timeline), xây dựng bằng **React + Vite + TypeScript + Tailwind CSS**.

## Tính năng chính

- **Tổng quan (Overview)**: Thống kê nhanh tiến độ học tập tổng thể, số công việc hôm nay, tổng thời lượng tập trung và gợi ý bài học tiếp theo để đưa nhanh vào lịch ngày.
- **Lộ trình học tập (Roadmap)**:
  - Tạo và quản lý nhiều lộ trình học theo chủ đề, màu nhận diện và ngày mục tiêu.
  - Chia nhỏ theo từng **Giai đoạn (Milestone)** có thể thu gọn, sắp xếp thứ tự lên/xuống.
  - Quản lý danh sách **Bài học (Checklist)** kèm thời lượng ước tính, độ ưu tiên, ghi chú và đường dẫn tài liệu.
  - Lọc theo trạng thái (`Tất cả`, `Chưa học`, `Đã xong`) và tìm kiếm nhanh.
- **Timeline hằng ngày (Time-blocking)**:
  - Thanh chọn tuần 7 ngày trực quan kèm số lượng đầu việc mỗi ngày.
  - Lưới khung giờ từ `05:00` đến `23:00` kèm vạch thời gian thực hiện tại.
  - Nhấp trực tiếp vào khung giờ trống để thêm công việc mới.
  - **Kéo-thả** khung giờ để dời thời gian (khớp theo bước 15 phút) và **kéo mép dưới** để co giãn thời lượng.
  - Đồng bộ hai chiều: tích hoàn thành khung giờ gắn từ lộ trình sẽ tự động cập nhật bài học tương ứng.
- **Lưu trữ & Giao diện**:
  - Tự động lưu vào `LocalStorage` trên trình duyệt.
  - Hỗ trợ **Xuất / Nhập file JSON** để sao lưu và di chuyển dữ liệu.
  - Giao diện tối giản phong cách Notion / Linear, hỗ trợ **Dark / Light mode**.

## Chạy project

```bash
npm install
npm run dev
```

## Build production

```bash
npm run build
npm run preview
```
