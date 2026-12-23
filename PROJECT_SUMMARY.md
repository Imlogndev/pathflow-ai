# PathFlow AI — Tóm tắt dự án (`PROJECT_SUMMARY.md`)

> Tài liệu tổng hợp trực tiếp từ mã nguồn `e:/study-timeline-app` và kết quả chạy thực tế (23/12/2026). Không chứa khóa bí mật hay dữ liệu cá nhân.

---

## 1. Sản phẩm
- **Mục đích:** Ứng dụng lập kế hoạch học tập, làm việc và sinh hoạt cân bằng (Timeline + Lộ trình + Ôn thi AI + Flashcard SM-2 + Phòng Focus trồng cây), giúp người dùng không bỏ lỡ deadline mà vẫn giữ giấc ngủ và thời gian nghỉ ngơi.
- **Người dùng mục tiêu:** Sinh viên (`student`), người đi làm (`professional`), và freelancer (`freelancer`).
- **Luồng chính (Ngày 1 → Ngày 2+):**
  1. **Mở app:** Xem Landing Page → chọn **Trải nghiệm ngay 30s** (`GuestWizardModal`, không cần đăng ký) hoặc đăng nhập/đăng ký (`AuthScreen`).
  2. **Kích hoạt:** Wizard tự dựng sẵn lộ trình + lịch 7 ngày → người dùng xem **Tổng quan (`Focus Now`)**, chạy phiên tập trung (**Focus Sanctuary / Focus Room**) trồng cây vào Đảo Năng Lượng, hoàn thành việc đầu tiên, hoặc tải slide PDF vào **Phòng Ôn Thi AI** để duyệt nháp Flashcard SM-2 và xếp lịch ôn lên Timeline.
  3. **Xử lý phát sinh trong ngày:** Nếu lỡ giờ, bấm **Xếp lại hôm nay** (`smartReplan.ts`) xem trước lịch mới (giữ việc cố định & giờ ngủ, tràn sang ngày mai không xóa việc) và áp dụng kèm Hoàn tác.
  4. **Quay lại ngày hôm sau:** Điểm danh giữ chuỗi Streak (có Khiên Giữ Chuỗi bảo vệ), ôn thẻ Flashcard SM-2 đến hạn, nhận nhắc việc nền (trên Android App khi bật) và xem tiến độ tuần.

---

## 2. Công nghệ
- **Frontend:** React `19.3.1`, TypeScript `7.0.2`, Vite `8.4.3`, Tailwind CSS `4.3.5`, `lucide-react` `1.91.0`, `pdfjs-dist` `6.5.438` (tách chữ PDF trên trình duyệt).
- **Lưu trữ dữ liệu:** Dual-mode — `localStorage` cho Guest Mode/offline và **Supabase PostgreSQL** (`@supabase/supabase-js` `2.120.0`, có RLS) cho đồng bộ Cloud (`user_workspaces`, `study_packs`, `analytics_events`, `payment_orders`, `duo_islands`, `public_profiles`).
- **Đăng nhập:** Supabase Auth (Email/Mật khẩu + Google OAuth) kết hợp tài khoản Local fallback & Guest Mode (`@khach_trai_nghiem`) có chuyển tiếp dữ liệu khi đăng ký.
- **API AI:** `@google/genai` `3.9.0` gọi qua Vercel Serverless Proxy (`api/ai.ts`) có giới hạn lượt (Guest 2/ngày, Free 5/ngày), cache SHA-256 trên Supabase; vẫn còn nhánh fallback BYOK nếu người dùng tự nhập key.
- **Mobile & Extension:** Capacitor `9.2.0` (`@capacitor/android`, `@capacitor/status-bar`, `@capacitor/local-notifications`, `appId: app.pathflow.ai`) + Chrome Extension Manifest V3 (`chrome-extension/`).
- **Deploy:** Vercel (`vercel.json` cấu hình Serverless `api/*.ts`, CSP/HSTS headers, SPA rewrite) tại `https://pathflower.vercel.app`; Android đồng bộ qua `npm run mobile:sync`.

---

## 3. Cấu trúc thư mục & file trọng tâm
- `src/App.tsx` — Root state, routing tab/public/legal, đồng bộ Cloud, quản lý toàn bộ modal & Undo toast.
- `src/components/` — Toàn bộ 14 màn hình chính (`*View.tsx`, `LandingPage.tsx`, `AuthScreen.tsx`, `TreeCustomizerStudio.tsx`) và 18 modal (`*Modal.tsx`).
- `src/hooks/` — `useCloudWorkspaceSync.ts` (đồng bộ debounce + chống ghi đè), `usePresenceAndTheme.ts` (Realtime Presence, Theme, Native Reminders), `useToast.ts`.
- `src/services/` — `supabaseClient.ts`, `cloudService.ts`, `aiService.ts`, `serverAiClient.ts`, `studyStudioService.ts`, `importService.ts`, `friendsService.ts`, `resourceRecommender.ts`.
- `src/utils/` — Thuật toán lõi: `scheduler.ts`, `smartReplan.ts`, `examReviewScheduler.ts`, `srs.ts`, `pdfExtractor.ts`, `analytics.ts`, `nativeBridge.ts`, `focusGarden.ts`, `streakFreeze.ts`, `themeEngine.ts`, `duoIsland.ts`, `publicProfile.ts`, và `src/utils/__tests__/` (17 bộ test Vitest).
- `src/types/index.ts` — Định nghĩa toàn bộ kiểu dữ liệu (`AppData`, `TimelineBlock`, `Roadmap`, `StudyPack`, `NotificationSettings`, v.v.).
- `api/` — 8 Vercel Serverless endpoints: `ai.ts`, `account.ts`, `community-packs.ts`, `health.ts`, `notify.ts`, `payment.ts`, `public-profile.ts`, `telemetry.ts`.
- `supabase/` — 6 file SQL migration (`schema.sql`, `admin_upgrade.sql`, `pro_plan_upgrade.sql`, `v8_investor_production.sql`, `public_profiles_v9.sql`, `duo_islands_v10.sql`).
- `android/`, `chrome-extension/`, `public/`, `docs/` — Dự án Capacitor Android, tiện ích Chrome New Tab, PWA assets và tài liệu/ảnh chụp.

---

## 4. Bảng tính năng chính

| Tính năng | Màn hình | File liên quan | Trạng thái |
|---|---|---|---|
| Onboarding Guest 30s & Chuyển tiếp đăng ký | Landing / Wizard | `LandingPage.tsx`, `GuestWizardModal.tsx`, `guestMode.ts` | Chạy được |
| Tổng quan, Focus Now, Streak & Khiên Giữ Chuỗi | Tổng quan | `OverviewView.tsx`, `streakFreeze.ts`, `burnoutRadar.ts` | Chạy được |
| Timeline ngày/tuần, kéo-thả & đẩy lịch nhanh | Timeline hằng ngày | `TimelineView.tsx`, `scheduler.ts`, `BlockModal.tsx` | Chạy được |
| Xếp lại hôm nay (giữ việc cố định/giờ ngủ, Undo) | Tổng quan & Timeline | `smartReplan.ts`, `SmartReplanPreviewModal.tsx` | Chạy được |
| Phòng Ôn Thi AI (PDF chọn trang → Nháp Flashcard → Lịch SM-2) | Phòng Ôn Thi AI | `StudyStudioView.tsx`, `studyStudioService.ts`, `pdfExtractor.ts`, `examReviewScheduler.ts`, `ExamSchedulePreviewModal.tsx` | Chạy được (AI thật phụ thuộc quota/mạng; có local fallback) |
| Lộ trình, Kho tài liệu & Ôn Flashcard SM-2 | Lộ trình / Kho mẫu | `RoadmapView.tsx`, `LibraryView.tsx`, `srs.ts`, `SrsReviewModal.tsx` | Chạy được |
| Focus Room Live (Presence thật, cổ vũ) & Solo Sanctuary | Focus Room | `FocusRoomHubView.tsx`, `FocusSanctuaryModal.tsx`, `focusSessionPersistence.ts` | Chạy được (Camera cần quyền thiết bị) |
| Xưởng Cây Độc Bản, Đảo Cây, Đảo Chung & Xuất thẻ 9:16 | Trồng cây của tôi | `TreeCustomizerStudio.tsx`, `FreeformTreeCreator.tsx`, `LivingGardenScene.tsx`, `duoIsland.ts` | Chạy được |
| Theme Engine (10+ theme, custom, mascot) & Thưởng | Toàn app / Thưởng | `ThemeStudioModal.tsx`, `themeEngine.ts`, `RewardsView.tsx` | Chạy được |
| Nhắc việc nền Android (trước 5p, SRS 1 lần/ngày, Quiet Hours) | Hồ sơ (Cài đặt) | `nativeBridge.ts`, `ProfileView.tsx`, `usePresenceAndTheme.ts` | Chạy được trên Web (nhận biết Web-only); trên thiết bị Android thật **chưa kiểm chứng** |
| Phễu sản phẩm ẩn danh 7 bước (Zero PII) & Opt-out | Hồ sơ & Admin | `analytics.ts`, `api/telemetry.ts`, `AdminView.tsx` | Chạy được |
| Hồ sơ công khai `/@username` & Clone lộ trình 1 chạm | Public Profile | `PublicProfileView.tsx`, `publicProfile.ts`, `api/public-profile.ts` | Chạy được |
| Thanh toán VietQR Pro & Telegram Digest | Nâng cấp / Hồ sơ | `UpgradeModal.tsx`, `api/payment.ts`, `api/notify.ts` | Dở dang / bán tự động (VietQR cần cấu hình webhook/xác nhận thực tế; **chưa kiểm chứng** giao dịch ngân hàng thật) |
| Chrome Extension New Tab | Tiện ích trình duyệt | `chrome-extension/` | Chưa kiểm chứng trực tiếp trên Chrome Store |

---

## 5. Bản đồ điều hướng (Màn hình & Modal)
- **Tuyến ngoài đăng nhập:** `/` (`LandingPage` hoặc `AuthScreen`), `/privacy` · `/terms` · `/support` (`LegalPagesView`), `/@username` hoặc `/u/:username` (`PublicProfileView`).
- **12 Tab chính trong Sidebar / Bottom Nav (`NavTab`):**
  1. `overview` → `OverviewView` (Tổng quan)
  2. `focus-rooms` → `FocusRoomHubView` (Focus Room Live)
  3. `tree-studio` → `TreeCustomizerStudio` (Trồng cây & Đảo Cây)
  4. `study-studio` → `StudyStudioView` (Phòng Ôn Thi AI)
  5. `timeline` → `TimelineView` (Timeline hằng ngày)
  6. `roadmaps` → `RoadmapView` (Lộ trình & Dự án)
  7. `ai-coach` → `AiAdvisorView` (AI Cố vấn)
  8. `import` → `SmartImportView` (Quét TKB / Nhập dữ liệu)
  9. `library` → `LibraryView` (Kho mẫu & Tài liệu)
  10. `rewards` → `RewardsView` (Tích điểm & Đổi thưởng)
  11. `profile` → `ProfileView` (Hồ sơ, Lịch cố định, Nhắc việc, Quyền riêng tư)
  12. `admin` → `AdminView` (Chỉ hiện với tài khoản `role === 'admin'`)
- **17 Modal chức năng (dùng chung nền `Modal.tsx`):**
  - `GuestWizardModal` (từ Landing CTA 30s) · `CommandPaletteModal` (`Ctrl+K` / nút tìm nhanh)
  - `BlockModal` (bấm ô giờ / `+ Thêm việc` trên Timeline) · `SmartReplanPreviewModal` (nút *Xếp lại hôm nay* ở Tổng quan & Timeline)
  - `ExamSchedulePreviewModal` (nút *Xem trước lịch ôn* ở Phòng Ôn Thi AI) · `SrsReviewModal` (badge *Ôn thẻ SM-2* ở Tổng quan/Timeline/Kho hoặc tap thông báo SRS)
  - `FocusSanctuaryModal` (nút *Bắt đầu Focus ngay*, *Trồng cây*, hoặc *Focus cá nhân*) · `StudyNowModal` (bấm học trực tiếp 1 bài trong Lộ trình/Timeline)
  - `HangoutModal`, `TermPlannerModal`, `FreeSlotModal`, `WeeklyWrappedModal`, `VoiceReplannerModal` (menu *AI Xếp lịch* / *Công cụ* trên Timeline)
  - `BatchCourseModal` (từ Lộ trình) · `ThemeStudioModal` (thanh chọn theme ở Sidebar) · `FriendsModal` (nút *Bạn bè* ở Sidebar/Focus Room) · `UpgradeModal` (nút *Nâng cấp Pro*).

---

## 6. Vấn đề, nợ kỹ thuật & rủi ro bảo mật
- **Rủi ro bảo mật / khóa API:**
  - Khóa `GEMINI_API_KEY` của hệ thống **không lộ ở client** (chỉ dùng trong server `api/ai.ts`).
  - **Điểm cần lưu ý:** Các file `aiService.ts`, `importService.ts`, `resourceRecommender.ts` và `AiAdvisorView.tsx` vẫn cho phép nhập khóa cá nhân (BYOK `geminiApiKey`, lưu `localStorage`, đã được xóa rỗng trước khi sync Cloud ở `cloudService.ts`). Dù không lộ key hệ thống, lưu key người dùng ở `localStorage` vẫn có rủi ro nếu dính XSS và kéo chunk `@google/genai` (`436.75 kB`) vào bundle client.
  - `vercel.json` đang đặt `script-src 'self' 'unsafe-inline' blob:` và `connect-src` cho phép gọi trực tiếp `generativelanguage.googleapis.com` (phục vụ nhánh BYOK).
- **Lỗi UI / điểm chưa mượt đã quan sát:**
  - Modal *"Thêm khung giờ vào Timeline"* (`BlockModal`) có nền hơi bán trong suốt ở một số theme làm chữ lịch phía sau hơi lờ mờ.
  - Trên môi trường preview local không có backend `/api/telemetry`, request telemetry trả `net::ERR_ABORTED` (đã nuốt lỗi an toàn, 0 lỗi Console).
  - Hiệu năng FPS/INP thực tế với CPU 4x throttling trên máy Android yếu **chưa kiểm chứng** bằng thiết bị vật lý.
- **Nợ kỹ thuật — File quá lớn (God Nodes cần tách tiếp):**
  - `src/App.tsx` (**3.016 dòng**), `src/components/FocusRoomHubView.tsx` (**1.933 dòng**), `src/components/ProfileView.tsx` (**1.930 dòng**), `src/components/StudyStudioView.tsx` (**1.561 dòng**), `src/components/TimelineView.tsx` (**1.476 dòng**), `src/components/RoadmapView.tsx` (**1.391 dòng**), `src/components/FocusSanctuaryModal.tsx` (**1.356 dòng**), `src/utils/scheduler.ts` (**1.354 dòng**).

---

## 7. Kết quả kiểm thử & build thực tế (23/12/2026)
- **`npm test` (`vitest run`):** **17/17 test suites PASS — 131/131 tests PASS** (thời gian `519ms`).
- **`npm run build` (`tsc && vite build`):** **PASS — 0 lỗi TypeScript, 0 lỗi Vite** (`2372 modules`, build `413ms`). Các chunk lớn nhất: `pdf.worker.min` (`1,271.91 kB`, lazy), `pdf` (`444.21 kB`, lazy), `genai` (`436.75 kB`, lazy), `index` (`335.98 kB` / gzip `95.64 kB`), `supabase` (`218.88 kB`), `react` (`210.37 kB`).

---

## 8. Ảnh chụp màn hình chính (`docs/screenshots/`)
Đã chụp trực tiếp từ bản build mới nhất (`vite preview`) ở cả **Desktop 1440×900** và **Mobile 390×844**:
- Desktop (1440×900): `docs/screenshots/desktop-1440x900-landing.png`, `docs/screenshots/desktop-1440x900-overview.png`, `docs/screenshots/desktop-1440x900-timeline.png`, `docs/screenshots/desktop-1440x900-study-studio.png`
- Mobile (390×844): `docs/screenshots/mobile-390x844-overview.png`, `docs/screenshots/mobile-390x844-timeline.png`
