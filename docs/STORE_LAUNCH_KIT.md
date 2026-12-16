# PathFlow AI — Store & Product Hunt Launch Kit (VI / EN)

Bộ hồ sơ chuẩn hóa đầy đủ để đưa **PathFlow AI** (`app.pathflow.ai` · `https://pathflower.vercel.app`) lên **Chrome Web Store**, **Microsoft Edge Add-ons**, **Google Play (Android)** và **Product Hunt** (Chặng 1).

---

## 1. Thông tin chung & URL Pháp lý (Bắt buộc trên mọi Store)

- **App Name**: `PathFlow AI`
- **Package / App ID (Android & iOS)**: `app.pathflow.ai`
- **Production Website**: `https://pathflower.vercel.app`
- **Privacy Policy URL**: `https://pathflower.vercel.app/privacy`
- **Terms of Service URL**: `https://pathflower.vercel.app/terms`
- **Account & Data Deletion URL (Bắt buộc trên Google Play)**: `https://pathflower.vercel.app/delete-account`
- **Support Email**: `support@pathflow.ai`

---

## 2. Chrome Web Store & Microsoft Edge Add-ons ($5 / $0)

### Gói tải lên trực tiếp
Chạy lệnh tạo file `.zip` chuẩn Manifest V3 (đã có đủ icon PNG `16×16`, `48×48`, `128×128`):
```bash
npm run ext:package
```
File nộp trực tiếp: `dist-store/pathflow-chrome-extension-v1.1.0.zip`

### Thông tin Listing (Song ngữ)
- **Title**: `PathFlow AI — New Tab Focus & Science Timeline`
- **Category**: `Productivity` (Năng suất)
- **Summary (≤132 chars)**:
  - **EN**: `Turn every Chrome New Tab into a calm science-backed Focus Timer (Ultradian 90/20, Pomodoro 50/10) & Top-3 Daily Priority board.`
  - **VI**: `Biến mỗi Tab mới Chrome thành bảng tập trung PathFlow AI: Đồng hồ Ultradian/Pomodoro, 3 việc trọng tâm & mẹo học khoa học.`
- **Single Purpose Statement (Bắt buộc khi duyệt Chrome Web Store)**:
  > This extension overrides the browser New Tab page to display a personal focus timer (25/50/90m), top daily priorities, a daily cognitive science tip, and quick shortcuts to the user's PathFlow AI workspace.
- **Permission Justification (`storage`)**:
  > Used strictly to save the user's local New Tab task checklist and dark/light theme preference locally on their browser. Zero browsing history or third-party tracking data is collected.

---

## 3. Google Play Store — Android ($25 1 lần trọn đời)

### Cách xuất file `.aab` ký phát hành từ project Capacitor đã dựng sẵn
1. Đồng bộ bản web mới nhất sang Android:
   ```bash
   npm run mobile:sync
   ```
2. Mở thư mục `android/` bằng **Android Studio**.
3. Chọn **Build → Generate Signed App Bundle / APK → Android App Bundle (`.aab`)**.
4. Tạo Keystore mới (lưu giữ thật kỹ file `.jks` và mật khẩu!) và xuất file `app-release.aab`.
5. Lưu ý tuân thủ chính sách thanh toán: Mã nguồn đã tích hợp `canShowExternalWebCheckout()` trong `src/utils/platform.ts`, **tự động ẩn nút VietQR ngoài sàn khi chạy trên Android Native** để vượt duyệt Google Play Billing Policy 100%.

### Metadata ASO Google Play
- **App Name (≤30 chars)**: `PathFlow AI: Lịch học & Việc`
- **Short Description (≤80 chars)**:
  - **VI**: `AI xếp lịch học & làm khoa học (Ultradian 90/20, SM-2), vẫn đủ giờ đi chơi.`
  - **EN**: `AI science-based study & work timeline (Ultradian 90/20, SM-2) without burnout.`
- **Full Description (VI)**:
  > **PathFlow AI** giúp sinh viên, người đi làm và freelancer xây dựng lộ trình phát triển rõ ràng và tự động sắp xếp Timeline hằng ngày theo khoa học nhận thức — hiệu quả cao mà không burnout.
  >
  > **VÌ SAO CHỌN PATHFLOW AI?**
  > • **Trải nghiệm ngay trong 30 giây**: Dùng thử không cần tạo tài khoản trước — chọn nhịp sinh học và xem ngay lịch 7 ngày cân bằng.
  > • **Xếp môn khó vào Đỉnh Năng Lượng**: Tự động phân bổ môn khó/Deep Work 90 phút vào khung giờ tỉnh táo nhất (Chim sớm / Cân bằng / Cú đêm) và chừa 30% khoảng thở (Quy tắc 70%).
  > • **Ôn tập ngắt quãng SM-2 & Active Recall**: Tích hợp sẵn Flashcard SM-2, đề trắc nghiệm và phiên ôn +24h giúp nhân đôi độ bền trí nhớ.
  > • **1 chạm "Có kèo đi chơi"**: Tự động dời gọn các việc linh hoạt khi có hẹn bạn bè/gia đình mà không đụng lịch cố định.
  > • **Radar Quá tải Nhận thức**: Cảnh báo sớm khi lịch dày sát giờ ngủ và cân bằng lại chỉ với 1 chạm.
  > • **Phòng Focus Nhóm & Tìm giờ rảnh ẩn danh**: Học cùng bạn bè giữ Streak chung, ghép giờ rảnh không lộ tên sự kiện cá nhân.
  >
  > Bảo mật riêng tư tuyệt đối từng tài khoản (Supabase RLS), không quảng cáo theo dõi.

### Khai báo Google Play Data Safety Form (Chuẩn xác 100%)
- **Does your app collect or share user data?** → `Yes` (collects minimal Email/Display Name when user voluntarily signs up; **Zero data shared with third parties**).
- **Is all user data encrypted in transit?** → `Yes` (HTTPS / HSTS).
- **Do you provide a way for users to request data deletion?** → `Yes` (`https://pathflower.vercel.app/delete-account` + in-app Profile button).
- **Does your app contain ads?** → `No`.

### Checklist vượt vòng Closed Testing 12 Tester / 14 Ngày (Tài khoản cá nhân mới)
1. Tải `app-release.aab` lên track **Closed Testing** trong Google Play Console.
2. Tạo danh sách 15–20 Gmail bạn bè/nhóm học (dư dự phòng 12 người tối thiểu).
3. Gửi link Opt-in để mọi người bấm "Become a tester" và tải app trên máy Android.
4. Nhắc nhóm mở app 1–2 lần trong suốt 14 ngày liên tục → Sau ngày 14, nút **Apply for production access** sẽ mở sáng!

---

## 4. Product Hunt & Web Directories ($0 Miễn phí)

- **Product Name**: `PathFlow AI`
- **Tagline (≤60 chars)**: `Science-backed AI study & work timeline without burnout`
- **Topics**: `Productivity`, `Artificial Intelligence`, `Education`, `Time Tracking`
- **Maker's First Comment (EN)**:
  > Hey Product Hunt! 👋
  >
  > Most calendar & to-do apps push toxic productivity—cramming every waking hour until you burn out. We built **PathFlow AI** to combine real cognitive science (**Ultradian 90/20**, **SM-2 Spaced Repetition**, **Chronotype Energy Matching**, and the **70% Rule**) so students and professionals can crush hard goals *and* still have guilt-free time for friends, rest, and life.
  >
  > What you can try in **30 seconds without signing up**:
  > 1. Click *"Trải nghiệm ngay 30s"* → pick your persona & chronotype → get a full 7-day balanced timeline immediately.
  > 2. Press `Ctrl+K` anywhere for natural-language quick capture.
  > 3. Drop multiple PDF slides to synthesize a Roadmap + SM-2 Flashcards + Practice Quiz.
  > 4. Share an anonymous Free-Slot link to find common hangout time with friends without exposing private titles.
  >
  > Would love your feedback on the 30-second onboarding and Burnout Radar! 🚀

---

## 5. 3 Kịch bản Video Ngắn 30s Viral (TikTok / Reels / Threads)

1. **Hook 1 — "Chụp TKB + Ca làm → 5 giây ra lịch cả kỳ có giờ đi chơi"**:
   - *0–4s*: Quay màn hình TKB rối mù + 3 ca làm thêm → *"Học đại học + đi làm thêm mà vẫn muốn đi chơi cuối tuần?"*
   - *5–18s*: Bấm Wizard 30s / Smart Import → Timeline 7 ngày hiện ra gọn gàng, môn khó vào giờ đỉnh năng lượng, tự chèn ôn Spaced +24h.
   - *19–30s*: Bấm nút **"Có kèo đi chơi"** → việc linh hoạt tự dời gọn sang hôm sau → Hiện link `pathflower.vercel.app` (miễn phí).
2. **Hook 2 — "Đẩy 5 file Slide PDF → Tự thành Lộ trình + Flashcard + Đề thi thử"**:
   - *0–5s*: *"Sắp thi mà một đống slide PDF chưa đụng tới?"*
   - *6–22s*: Kéo 5 file PDF vào nút *Thư mục PDF → Lộ trình* → Tự tách chương + sinh Flashcard SM-2 + đề trắc nghiệm ngay trên máy.
   - *23–30s*: Khoe màn hình học Flashcard & điểm thưởng.
3. **Hook 3 — "Tìm giờ rảnh nhóm đi cafe không lộ lịch riêng tư"**:
   - *0–5s*: *"Hẹn nhóm 4 đứa đi ăn mà hỏi tới hỏi lui 2 tiếng không chốt được giờ?"*
   - *6–20s*: Bấm *Giờ rảnh chung* → Chép mã ẩn danh → Ghép 3 người ra ngay khung giờ rảnh chung nổi bật.
   - *21–30s*: Bấm *Chốt lịch* + khoe ảnh Story dọc 9:16 Weekly Wrapped!
