# Graph Report - study-timeline-app  (2026-12-23)

## Corpus Check
- 149 files · ~184,547 words
- Verdict: corpus is large enough that graph structure adds value.
- Unclassified: 23 file(s) not represented in the graph (top: .xml 11, (none) 5, .properties 2)

## Summary
- 1301 nodes · 3950 edges · 64 communities (51 shown, 13 thin omitted)
- Extraction: 100% EXTRACTED · 0% INFERRED · 0% AMBIGUOUS · INFERRED: 3 edges (avg confidence: 0.92)
- Token cost: 0 input · 0 output

## Graph Freshness
- Built from commit: `fd3180a0`
- Run `git rev-parse HEAD` and compare to check if the graph is stale.
- Run `graphify update .` after code changes (no API cost).

## Community Hubs (Navigation)
- createId
- studyStudioService.ts
- App.tsx
- TreeCustomizerStudio.tsx
- themeEngine.ts
- AdminView.tsx
- publicProfile.ts
- formatShortDateVi
- date.ts
- freeformTree.ts
- public-profile.ts
- ProfileView.tsx
- accounts.ts
- TimelineBlock
- @capacitor/cli
- Roadmap
- v4.test.ts
- index.ts
- package.json
- OverviewView.tsx
- devDependencies
- FocusSanctuaryModal.tsx
- focusPod.ts
- ai.ts
- RewardsView.tsx
- compilerOptions
- @supabase/supabase-js
- steps
- package-extension.mjs
- AuthScreen.tsx
- generateBalancedWeekSchedule
- UserAccount
- getTodayKey
- FreeSlotModal.tsx
- GuestWizardModal.tsx
- batchCourseBuilder.ts
- LibraryView.tsx
- TimelineBlock
- ExampleInstrumentedTest.java
- manifest.json
- newtab.js
- ErrorBoundary
- AmbientSoundEngine
- PathFlow (`study-timeline-app`) — Agent Skill Routing Rules
- RoadmapView.tsx
- scheduler.ts
- StudyNowModal
- vercel.json
- scripts
- StudyNowModal.tsx
- MainActivity.java
- Hướng dẫn Deploy PathFlow AI (Bản Online đa thiết bị — Mức 2)
- startPointerInteraction
- focusGarden.ts
- PathFlow AI — Chrome Extension (New Tab Dashboard)

## God Nodes (most connected - your core abstractions)
1. `App()` - 123 edges
2. `createId()` - 79 edges
3. `getTodayKey()` - 65 edges
4. `TimelineBlock` - 57 edges
5. `addDays()` - 56 edges
6. `UserAccount` - 52 edges
7. `react` - 49 edges
8. `Roadmap` - 45 edges
9. `FocusRoomHubView()` - 41 edges
10. `lucide-react` - 40 edges

## Surprising Connections (you probably didn't know these)
- `Cách xuất file `.aab` ký phát hành từ project Capacitor đã dựng sẵn` --references--> `canShowExternalWebCheckout()`  [INFERRED]
  docs/STORE_LAUNCH_KIT.md → src/utils/platform.ts
- `Security, Performance & Engineering Standards` --references--> `canShowExternalWebCheckout()`  [INFERRED]
  README.md → src/utils/platform.ts
- `handleConfirmHangout()` --calls--> `insertHangoutAndReschedule()`  [EXTRACTED]
  src/App.tsx → src/utils/scheduler.ts
- `handleQuickEnter()` --calls--> `setActiveSession()`  [EXTRACTED]
  src/components/AuthScreen.tsx → src/utils/accounts.ts
- `BatchCourseModalProps` --references--> `Roadmap`  [EXTRACTED]
  src/components/BatchCourseModal.tsx → src/types/index.ts

## Import Cycles
- None detected.

## Communities (64 total, 13 thin omitted)

### Community 0 - "createId"
Cohesion: 0.11
Nodes (15): handleAppendAiMessages(), handleBookCommonSlot(), handleDuplicateBlockTomorrow(), handleQuickAdd(), RoadmapView(), handleAddDraftResource(), handleSaveLesson(), handleSaveMilestone() (+7 more)

### Community 1 - "studyStudioService.ts"
Cohesion: 0.08
Nodes (46): handleFocusSessionCompleted(), handleImportSharedStudyPackInWorkspace(), StudyStudioView, handleSaveNotesToKnowledgeVault(), StudioTab, StudyStudioView(), handleCloneCommunityPack(), handleCopyShareLink() (+38 more)

### Community 2 - "App.tsx"
Cohesion: 0.05
Nodes (50): RFC-5545, AiAdvisorView, App(), findNextAvailableSlot(), handleAddCustomReward(), handleAuthenticated(), handleCloneSharedRoadmap(), handleConfirmHangout() (+42 more)

### Community 3 - "TreeCustomizerStudio.tsx"
Cohesion: 0.16
Nodes (27): GUIDE_STEPS, TreeArtworkSvg(), TreeBaseSvg(), TreeCustomizerStudio(), handleCycleStyle(), handlePlantPreviewStarter(), handleSaveTree(), updateConfig() (+19 more)

### Community 4 - "themeEngine.ts"
Cohesion: 0.06
Nodes (72): FriendsModal, ThemeStudioModal, FocusRoomHubViewProps, FriendsModal(), handleAddFriend(), handleQuickAddPeer(), handleRemoveFriend(), FriendsModalProps (+64 more)

### Community 5 - "AdminView.tsx"
Cohesion: 0.17
Nodes (18): AdminView, AdminView(), handleDeleteUser(), handleSaveAnnouncement(), handleToggleBan(), handleTogglePlan(), handleToggleRole(), AdminViewProps (+10 more)

### Community 6 - "publicProfile.ts"
Cohesion: 0.15
Nodes (20): PublicProfileView, PATHFLOW_FAVICON_SVG, PathFlowLogoProps, AVATAR_BG, PublicProfileView(), handleCopyBioLink(), PublicProfileViewProps, PublicProfileSettings (+12 more)

### Community 7 - "formatShortDateVi"
Cohesion: 0.15
Nodes (13): HangoutModal, DURATION_OPTIONS, HANGOUT_PRESETS, HangoutModal(), HangoutModalProps, TermPlannerModalProps, WeeklyWrappedModal(), handleDownloadStoryPng() (+5 more)

### Community 8 - "date.ts"
Cohesion: 0.21
Nodes (15): computeOverlapLayout(), matchesPillarFilter(), PILLAR_FILTERS, PillarFilterId, TimelineView(), getStudyProtocolMeta(), formatFullDateVi(), formatWeekdayShort() (+7 more)

### Community 9 - "freeformTree.ts"
Cohesion: 0.11
Nodes (28): FreeformTreeCreator(), handleCanvasPlace(), handleRandomize(), FreeformTreeSvg(), FreeformTreeSvgProps, StickerSvg(), addFreeformSticker(), clamp() (+20 more)

### Community 10 - "public-profile.ts"
Cohesion: 0.40
Nodes (5): DEMO_PATHFLOW_PROFILE, handler(), normalizeHandle(), ReqLike, ResLike

### Community 11 - "ProfileView.tsx"
Cohesion: 0.12
Nodes (20): BlockModal(), handleSubmit(), BlockModalDraft, BlockModalProps, CATEGORIES, QUICK_DURATIONS, normalizeExternalUrl(), ProfileView() (+12 more)

### Community 12 - "accounts.ts"
Cohesion: 0.20
Nodes (21): handleLogout(), handleUpdateAccount(), createCustomUserWorkspaceData(), createDefaultWorkShifts(), createDemoWorkspaceData(), adminDeleteLocalUser(), AVATAR_COLORS, ensureDefaultAccounts() (+13 more)

### Community 13 - "TimelineBlock"
Cohesion: 0.31
Nodes (7): CommandPaletteModal, CommandPaletteModal(), CommandPaletteModalProps, NavTab, capitalizeFirst(), inferCategory(), parseNaturalQuickTask()

### Community 14 - "@capacitor/cli"
Cohesion: 0.50
Nodes (3): config, @capacitor/cli@^9.2.0, @capacitor/cli

### Community 15 - "Roadmap"
Cohesion: 0.25
Nodes (13): LibraryView, IndexedLibraryItem, LibraryFilter, LibraryViewProps, OverviewViewProps, RoadmapViewProps, StudyNowModalProps, TimelineViewProps (+5 more)

### Community 17 - "v4.test.ts"
Cohesion: 0.06
Nodes (37): 1. Thông tin chung & URL Pháp lý (Bắt buộc trên mọi Store), 2. Chrome Web Store & Microsoft Edge Add-ons ($5 / $0), 3. Google Play Store — Android ($25 1 lần trọn đời), 4. Product Hunt & Web Directories ($0 Miễn phí), 5. 3 Kịch bản Video Ngắn 30s Viral (TikTok / Reels / Threads), Checklist vượt vòng Closed Testing 12 Tester / 14 Ngày (Tài khoản cá nhân mới), Cách xuất file `.aab` ký phát hành từ project Capacitor đã dựng sẵn, Gói tải lên trực tiếp (+29 more)

### Community 18 - "index.ts"
Cohesion: 0.09
Nodes (32): handleAiUsed(), ProfileView, AVATAR_COLORS, ProfileViewProps, NewUserOnboardingConfig, CloudRegisterPayload, AiChatMessage, AiUsageTracker (+24 more)

### Community 19 - "package.json"
Cohesion: 0.17
Nodes (12): dependencies, @capacitor/core@^9.2.0, @capacitor/local-notifications@^9.0.0, @capacitor/status-bar@^9.0.2, @google/genai@^3.9.0, lucide-react@^1.91.0, pdfjs-dist@^6.5.438, react@^19.3.1 (+4 more)

### Community 20 - "OverviewView.tsx"
Cohesion: 0.11
Nodes (27): lucide-react, react, CATEGORY_DOT_COLORS, CHRONO_LABEL, EnergyWaveChart(), EnergyWaveChartProps, getEnergyLevelAtHour(), LiveNowBanner() (+19 more)

### Community 21 - "devDependencies"
Cohesion: 0.11
Nodes (22): description, devDependencies, @capacitor/android@^9.2.0, tailwindcss@^4.3.5, @tailwindcss/vite@^4.3.5, @types/react@^19.3.3, @types/react-dom@^19.3.0, typescript@^7.0.2 (+14 more)

### Community 22 - "FocusSanctuaryModal.tsx"
Cohesion: 0.08
Nodes (33): FocusSanctuaryModal, CUSTOM_QUICK_PICKS, DURATION_PRESETS, FocusSanctuaryModal(), applyDurationMinutes(), clampMinutes(), finishFocusSession(), handleApplyCustomYoutube() (+25 more)

### Community 23 - "focusPod.ts"
Cohesion: 0.08
Nodes (49): vitest@^5.1.2, vitest, FocusRoomHubView, CHEER_PRESETS, FEATURED_FOCUS_ROOMS, FeaturedRoomPreset, FocusRoomHubView(), applyIncomingPod() (+41 more)

### Community 24 - "ai.ts"
Cohesion: 0.20
Nodes (15): AiRequestBody, ALLOWED_ACTIONS, ALLOWED_MODELS, CACHEABLE_ACTIONS, checkGuestIpQuota(), getHashedClientIp(), getLocalTodayKey(), getServiceSupabase() (+7 more)

### Community 25 - "RewardsView.tsx"
Cohesion: 0.12
Nodes (23): RewardsView, UpgradeModal, EMOJI_CHOICES, RewardsView(), handleCreateReward(), RewardsViewProps, DEMO_ORDERS_STORAGE_KEY, UpgradeModal() (+15 more)

### Community 26 - "compilerOptions"
Cohesion: 0.11
Nodes (17): compilerOptions, allowImportingTsExtensions, isolatedModules, jsx, lib, module, moduleDetection, moduleResolution (+9 more)

### Community 27 - "@supabase/supabase-js"
Cohesion: 0.14
Nodes (7): handler(), safeSecretEquals(), ALLOWED_EVENTS, @supabase/supabase-js@^2.120.0, @vercel/node@^40.0.0, @supabase/supabase-js, @vercel/node

### Community 28 - "steps"
Cohesion: 0.12
Nodes (16): jobs, verify, name, on, pull_request, push, branches, branches (+8 more)

### Community 29 - "package-extension.mjs"
Cohesion: 0.13
Nodes (12): crc32(), CRC_TABLE, EXT_DIR, generatePathFlowPng(), ICONS_DIR, manifest, manifestPath, OUT_DIR (+4 more)

### Community 30 - "AuthScreen.tsx"
Cohesion: 0.10
Nodes (33): loadUsers(), AuthScreen(), handleForgotPassword(), handleGoogleLogin(), handleLogin(), handleQuickEnter(), handleRegister(), GoogleLogoMark() (+25 more)

### Community 31 - "generateBalancedWeekSchedule"
Cohesion: 0.33
Nodes (11): handleApplySmartImport(), handleAutoGenerateWeek(), handleConfirmTermPlan(), buildManualIntervalsByDate(), getWeekDates(), sortTimelineBlocks(), generateBalancedWeekSchedule(), advanceLessonCursor() (+3 more)

### Community 32 - "UserAccount"
Cohesion: 0.11
Nodes (28): handleClonePublicRoadmap(), navigatePublicProfile(), GuestWizardModal, AiAdvisorViewProps, AuthScreenProps, GuestWizardModal(), handleGenerateAndEnter(), GuestWizardModalProps (+20 more)

### Community 33 - "getTodayKey"
Cohesion: 0.05
Nodes (71): @google/genai, SmartImportView, AiAdvisorView(), handleGenerateRoadmap(), handleSend(), PROFESSIONAL_PROMPTS, renderFormattedLine(), STUDENT_PROMPTS (+63 more)

### Community 34 - "FreeSlotModal.tsx"
Cohesion: 0.18
Nodes (13): FreeSlotModal, FreeSlotModal(), handleAddDemoFriend(), handleAddFriend(), AnonymousBusySchedule, CommonFreeSlot, createSampleFriendBusySchedule(), decodeAnonymousBusyCode() (+5 more)

### Community 35 - "GuestWizardModal.tsx"
Cohesion: 0.16
Nodes (12): LandingPage, BillingCycle, DEMO_SCENARIOS, DemoScenarioId, FAQ_ITEMS, LandingPage(), LandingPageProps, PRO_BILLING (+4 more)

### Community 36 - "batchCourseBuilder.ts"
Cohesion: 0.16
Nodes (16): BatchCourseModal, BatchCourseModal(), handleBuild(), handleFilesSelected(), BatchCourseModalProps, handleUploadFile(), Milestone, PracticeExerciseSet (+8 more)

### Community 37 - "LibraryView.tsx"
Cohesion: 0.23
Nodes (11): handleRateSrsCard(), SrsReviewModal, Modal(), SrsReviewModal(), SrsReviewModalProps, FlashcardSrsState, analyzeWeeklyBurnoutRisk(), computeNextSrsState() (+3 more)

### Community 39 - "TimelineBlock"
Cohesion: 0.11
Nodes (25): VoiceReplannerModal, FreeSlotModalProps, LiveNowBannerProps, TermPlannerModal(), handleSubmit(), PositionedBlock, handleAutoResolveConflict(), EXAMPLE_PROMPTS (+17 more)

### Community 41 - "manifest.json"
Cohesion: 0.18
Nodes (10): chrome_url_overrides, newtab, description, icons, 128, 16, 48, manifest_version (+2 more)

### Community 42 - "newtab.js"
Cohesion: 0.21
Nodes (11): loadTasks(), playChime(), renderTasks(), renderTimer(), savedTheme, saveTasks(), startPauseBtn, syncTimerTick() (+3 more)

### Community 43 - "ErrorBoundary"
Cohesion: 0.18
Nodes (4): react-dom@^19.3.1, react-dom, ErrorBoundary, ErrorBoundaryState

### Community 47 - "PathFlow (`study-timeline-app`) — Agent Skill Routing Rules"
Cohesion: 0.33
Nodes (5): 1. Codebase Exploration & Architecture → `graphify`, 2. UI / UX, Styling, Layouts & Components → `ui-ux-pro-max`, 3. Non-Trivial Features, Refactors & Bug Fixes → `superpowers`, 4. Keep Code Minimal & Avoid Bloat → `ponytail`, PathFlow (`study-timeline-app`) — Agent Skill Routing Rules

### Community 48 - "RoadmapView.tsx"
Cohesion: 0.19
Nodes (14): RoadmapView, ACCENT_KEYS, DifficultyLevel, LessonResource, decodeSharedRoadmapParam(), encodeRoadmapToShareUrl(), extractSharedRoadmapFromWindow(), fromBase64Url() (+6 more)

### Community 50 - "scheduler.ts"
Cohesion: 0.18
Nodes (16): PillarRingsCardProps, LifePillar, TermPhase, daysBetween(), buildInterleavedLessonQueue(), computeUrgencyScore(), GenerateWeekResult, getTermPhaseForDate() (+8 more)

### Community 51 - "StudyNowModal"
Cohesion: 0.28
Nodes (13): getAllResources(), StudyNowModal(), commitLessonUpdate(), handleAddResource(), handleAttachRecommended(), handleDeleteResource(), handleGeneratePractice(), handleGenerateRecallCards() (+5 more)

### Community 52 - "vercel.json"
Cohesion: 0.25
Nodes (7): maxDuration, maxDuration, functions, api/account.ts, api/ai.ts, headers, rewrites

### Community 53 - "scripts"
Cohesion: 0.29
Nodes (7): scripts, build, dev, ext:package, mobile:sync, preview, test

### Community 54 - "StudyNowModal.tsx"
Cohesion: 0.36
Nodes (8): StudyNowModal, LibraryView(), escapeHtml(), exportFlashcardsCsv(), exportFlashcardsDocument(), exportPracticeExerciseDocument(), slugifyFileName(), triggerDownload()

### Community 56 - "Hướng dẫn Deploy PathFlow AI (Bản Online đa thiết bị — Mức 2)"
Cohesion: 0.33
Nodes (5): Bước 1: Tạo dự án Supabase (2 phút), Bước 2: Lấy Google Gemini API Key miễn phí (1 phút), Bước 3: Đưa lên GitHub & Deploy lên Vercel (2 phút), Chạy thử chế độ Cloud ngay trên máy tính (tuỳ chọn), Hướng dẫn Deploy PathFlow AI (Bản Online đa thiết bị — Mức 2)

### Community 57 - "startPointerInteraction"
Cohesion: 0.60
Nodes (4): startPointerInteraction(), cleanup(), handlePointerCancel(), handlePointerUp()

### Community 60 - "focusGarden.ts"
Cohesion: 0.10
Nodes (30): handleUnlockGardenItem(), handleAdminGrantPerks(), FocusSanctuaryModalProps, FreeformTreeCreatorProps, ISLAND_SLOTS, IslandPetSvg(), LivingGardenScene(), LivingGardenSceneProps (+22 more)

## Knowledge Gaps
- **1 isolated node(s):** `RFC-5545`
  These have ≤1 connection - possible missing edges or undocumented components. (Counts symbols only; 326 node(s) total have ≤1 connection when file, concept and rationale nodes are included.)
- **13 thin communities (<3 nodes) omitted from report** — run `graphify query` to explore isolated nodes.

## Suggested Questions
_Questions this graph is uniquely positioned to answer:_

- **Why does `App()` connect `App.tsx` to `createId`, `studyStudioService.ts`, `TreeCustomizerStudio.tsx`, `themeEngine.ts`, `AdminView.tsx`, `publicProfile.ts`, `formatShortDateVi`, `freeformTree.ts`, `ProfileView.tsx`, `accounts.ts`, `TimelineBlock`, `Roadmap`, `index.ts`, `OverviewView.tsx`, `FocusSanctuaryModal.tsx`, `focusPod.ts`, `RewardsView.tsx`, `AuthScreen.tsx`, `generateBalancedWeekSchedule`, `UserAccount`, `getTodayKey`, `FreeSlotModal.tsx`, `GuestWizardModal.tsx`, `batchCourseBuilder.ts`, `LibraryView.tsx`, `TimelineBlock`, `ErrorBoundary`, `RoadmapView.tsx`, `StudyNowModal.tsx`, `focusGarden.ts`?**
  _High betweenness centrality (0.058) - this node is a cross-community bridge._
- **What connects `RFC-5545` to the rest of the system?**
  _1 weakly-connected nodes found - possible documentation gaps or missing edges._
- **Should `createId` be split into smaller, more focused modules?**
  _Cohesion score 0.10666666666666667 - nodes in this community are weakly interconnected._
- **Why does `react` connect `OverviewView.tsx` to `studyStudioService.ts`, `App.tsx`, `TreeCustomizerStudio.tsx`, `themeEngine.ts`, `AdminView.tsx`, `publicProfile.ts`, `formatShortDateVi`, `date.ts`, `freeformTree.ts`, `ProfileView.tsx`, `TimelineBlock`, `Roadmap`, `index.ts`, `package.json`, `devDependencies`, `FocusSanctuaryModal.tsx`, `focusPod.ts`, `RewardsView.tsx`, `AuthScreen.tsx`, `UserAccount`, `getTodayKey`, `FreeSlotModal.tsx`, `GuestWizardModal.tsx`, `batchCourseBuilder.ts`, `LibraryView.tsx`, `TimelineBlock`, `ErrorBoundary`, `RoadmapView.tsx`, `StudyNowModal.tsx`, `focusGarden.ts`?**
  _High betweenness centrality (0.049) - this node is a cross-community bridge._
- **Should `studyStudioService.ts` be split into smaller, more focused modules?**
  _Cohesion score 0.08490566037735849 - nodes in this community are weakly interconnected._
- **Why does `createId()` connect `createId` to `studyStudioService.ts`, `App.tsx`, `AdminView.tsx`, `date.ts`, `freeformTree.ts`, `ProfileView.tsx`, `accounts.ts`, `TimelineBlock`, `Roadmap`, `index.ts`, `RewardsView.tsx`, `generateBalancedWeekSchedule`, `UserAccount`, `getTodayKey`, `GuestWizardModal.tsx`, `batchCourseBuilder.ts`, `TimelineBlock`, `RoadmapView.tsx`, `scheduler.ts`, `StudyNowModal`, `StudyNowModal.tsx`, `focusGarden.ts`?**
  _High betweenness centrality (0.048) - this node is a cross-community bridge._
- **Should `App.tsx` be split into smaller, more focused modules?**
  _Cohesion score 0.05200341005967604 - nodes in this community are weakly interconnected._