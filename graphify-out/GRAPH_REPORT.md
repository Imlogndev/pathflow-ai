# Graph Report - study-timeline-app  (2026-12-22)

## Corpus Check
- 142 files · ~177,269 words
- Verdict: corpus is large enough that graph structure adds value.
- Unclassified: 23 file(s) not represented in the graph (top: .xml 11, (none) 5, .properties 2)

## Summary
- 1249 nodes · 3763 edges · 65 communities (51 shown, 14 thin omitted)
- Extraction: 100% EXTRACTED · 0% INFERRED · 0% AMBIGUOUS · INFERRED: 3 edges (avg confidence: 0.92)
- Token cost: 0 input · 0 output

## Graph Freshness
- Built from commit: `1d919c29`
- Run `git rev-parse HEAD` and compare to check if the graph is stale.
- Run `graphify update .` after code changes (no API cost).

## Community Hubs (Navigation)
- createId
- studyStudioService.ts
- App
- FocusRoomHubView
- themeEngine.ts
- FocusSanctuaryModal.tsx
- AiAdvisorView.tsx
- TimelineBlock
- date.ts
- TreeCustomizerStudio.tsx
- awardPoints
- ProfileView.tsx
- cloudService.ts
- RewardsView.tsx
- UserAccount
- getTodayKey
- PathFlow AI — Store & Product Hunt Launch Kit (VI / EN)
- index.ts
- package.json
- OverviewView.tsx
- devDependencies
- FocusSanctuaryModal.tsx
- focusPod.ts
- ai.ts
- UpgradeModal.tsx
- compilerOptions
- @supabase/supabase-js
- steps
- package-extension.mjs
- referral.ts
- guestMode.ts
- StudyNowModal.tsx
- FreeSlotModal.tsx
- GuestWizardModal.tsx
- react
- ExampleInstrumentedTest.java
- manifest.json
- newtab.js
- ErrorBoundary
- AmbientSoundEngine
- SmartImportView
- LegalPagesView.tsx
- PathFlow (`study-timeline-app`) — Agent Skill Routing Rules
- LibraryView.tsx
- focusGarden.ts
- scheduler.ts
- vercel.json
- scripts
- MainActivity.java
- Hướng dẫn Deploy PathFlow AI (Bản Online đa thiết bị — Mức 2)
- startPointerInteraction
- PathFlow AI — Cognitive-Science Study Studio & Life-Balance Timeline OS
- @capacitor/cli
- PathFlow AI — Chrome Extension (New Tab Dashboard)
- SrsReviewModal.tsx
- calendarExport.ts

## God Nodes (most connected - your core abstractions)
1. `App()` - 113 edges
2. `createId()` - 79 edges
3. `getTodayKey()` - 65 edges
4. `TimelineBlock` - 54 edges
5. `addDays()` - 54 edges
6. `UserAccount` - 50 edges
7. `react` - 47 edges
8. `Roadmap` - 42 edges
9. `FocusRoomHubView()` - 40 edges
10. `lucide-react` - 39 edges

## Surprising Connections (you probably didn't know these)
- `Cách xuất file `.aab` ký phát hành từ project Capacitor đã dựng sẵn` --references--> `canShowExternalWebCheckout()`  [INFERRED]
  docs/STORE_LAUNCH_KIT.md → src/utils/platform.ts
- `Security, Performance & Engineering Standards` --references--> `canShowExternalWebCheckout()`  [INFERRED]
  README.md → src/utils/platform.ts
- `WorkspaceRow` --references--> `AppData`  [EXTRACTED]
  src/services/cloudService.ts → src/types/index.ts
- `BlockModalProps` --references--> `TimelineBlock`  [EXTRACTED]
  src/components/BlockModal.tsx → src/types/index.ts
- `HangoutRescheduleResult` --references--> `TimelineBlock`  [EXTRACTED]
  src/utils/scheduler.ts → src/types/index.ts

## Import Cycles
- None detected.

## Communities (65 total, 14 thin omitted)

### Community 0 - "createId"
Cohesion: 0.05
Nodes (49): handleAppendAiMessages(), handleBookCommonSlot(), handleDuplicateBlockTomorrow(), BatchCourseModal(), handleBuild(), handleFilesSelected(), BatchCourseModalProps, handleQuickAdd() (+41 more)

### Community 1 - "studyStudioService.ts"
Cohesion: 0.10
Nodes (40): handleImportSharedStudyPackInWorkspace(), handleSaveNotesToKnowledgeVault(), StudioTab, StudyStudioView(), handleCloneCommunityPack(), handleCopyShareLink(), handleDeletePack(), handleGeneratePack() (+32 more)

### Community 2 - "App"
Cohesion: 0.07
Nodes (37): AdminView, AiAdvisorView, App(), handleCloneSharedRoadmap(), handleExportJson(), handleImportJson(), BatchCourseModal, BeforeInstallPromptEvent (+29 more)

### Community 3 - "FocusRoomHubView"
Cohesion: 0.16
Nodes (17): FocusRoomHubView(), applyIncomingPod(), broadcastState(), copyLink(), handleChangeDuration(), handleResetTimer(), handleSendCheer(), handleShareNative() (+9 more)

### Community 4 - "themeEngine.ts"
Cohesion: 0.06
Nodes (72): FriendsModal(), handleAddFriend(), handleQuickAddPeer(), handleRemoveFriend(), FriendsModalProps, MASCOT_QUOTES, MascotAvatarSvg(), ThemeMascotCompanion() (+64 more)

### Community 5 - "FocusSanctuaryModal.tsx"
Cohesion: 0.16
Nodes (16): CHEER_PRESETS, FEATURED_FOCUS_ROOMS, FeaturedRoomPreset, RoomTodoItem, DEFAULT_FREE_SPECIES, ISLAND_PETS_CATALOG, TREE_SPECIES_CATALOG, mergeFocusPodStates() (+8 more)

### Community 6 - "AiAdvisorView.tsx"
Cohesion: 0.21
Nodes (12): AiAdvisorViewProps, PROFESSIONAL_PROMPTS, STUDENT_PROMPTS, TermPlannerModalProps, ACTIVE_RECALL_CHECKLIST, SCIENCE_METHODS, ScienceMethod, STUDY_PROTOCOLS (+4 more)

### Community 7 - "TimelineBlock"
Cohesion: 0.16
Nodes (17): handleConfirmHangout(), FocusRoomHubViewProps, HangoutModalProps, LiveNowBannerProps, PositionedBlock, EXAMPLE_PROMPTS, SpeechRecognitionLike, VoiceReplannerModal() (+9 more)

### Community 8 - "date.ts"
Cohesion: 0.16
Nodes (28): handleApplySmartImport(), handleAutoGenerateWeek(), handleConfirmTermPlan(), buildManualIntervalsByDate(), computeOverlapLayout(), matchesPillarFilter(), PILLAR_FILTERS, PillarFilterId (+20 more)

### Community 9 - "TreeCustomizerStudio.tsx"
Cohesion: 0.07
Nodes (56): FreeformTreeCreator(), handleCanvasPlace(), handleRandomize(), FreeformTreeCreatorProps, FreeformTreeSvg(), FreeformTreeSvgProps, StickerSvg(), GUIDE_STEPS (+48 more)

### Community 10 - "awardPoints"
Cohesion: 0.25
Nodes (8): handleFinishSrsSession(), handleFocusSessionCompleted(), handleQuizCompleted(), handleToggleBlockComplete(), handleToggleLessonComplete(), launchCelebrationConfetti(), awardPoints(), calculateBlockPoints()

### Community 11 - "ProfileView.tsx"
Cohesion: 0.08
Nodes (31): BlockModal(), handleSubmit(), BlockModalProps, CATEGORIES, QUICK_DURATIONS, AVATAR_COLORS, normalizeExternalUrl(), ProfileView() (+23 more)

### Community 12 - "cloudService.ts"
Cohesion: 0.05
Nodes (85): handleUnlockGardenItem(), AdminView(), handleAdminGrantPerks(), handleDeleteUser(), handleSaveAnnouncement(), handleToggleBan(), handleTogglePlan(), handleToggleRole() (+77 more)

### Community 14 - "RewardsView.tsx"
Cohesion: 0.14
Nodes (18): findNextAvailableSlot(), handleAddCustomReward(), handleDeleteReward(), handleRedeemReward(), handleScheduleLesson(), RewardsView, EMOJI_CHOICES, RewardsView() (+10 more)

### Community 15 - "UserAccount"
Cohesion: 0.19
Nodes (18): AuthScreenProps, CommandPaletteModalProps, GuestWizardModalProps, QUICK_TEMPLATES, OverviewViewProps, ProfileViewProps, RoadmapViewProps, COMPACT_UTILITY_ITEMS (+10 more)

### Community 16 - "getTodayKey"
Cohesion: 0.17
Nodes (24): ImportMode, ImportScheduleScope, handleTextFileUpload(), SmartImportViewProps, analyzeExternalInputWithAi(), detectTermDatesFromText(), EXTERNAL_AI_PROMPT_TEMPLATE, extractUrls() (+16 more)

### Community 17 - "PathFlow AI — Store & Product Hunt Launch Kit (VI / EN)"
Cohesion: 0.15
Nodes (12): 1. Thông tin chung & URL Pháp lý (Bắt buộc trên mọi Store), 2. Chrome Web Store & Microsoft Edge Add-ons ($5 / $0), 3. Google Play Store — Android ($25 1 lần trọn đời), 4. Product Hunt & Web Directories ($0 Miễn phí), 5. 3 Kịch bản Video Ngắn 30s Viral (TikTok / Reels / Threads), Checklist vượt vòng Closed Testing 12 Tester / 14 Ngày (Tài khoản cá nhân mới), Cách xuất file `.aab` ký phát hành từ project Capacitor đã dựng sẵn, Gói tải lên trực tiếp (+4 more)

### Community 18 - "index.ts"
Cohesion: 0.11
Nodes (23): BlockModalDraft, ACCENT_KEYS, CommunityRoadmapTemplate, AiChatMessage, AiUsageTracker, BlockCategory, DifficultyLevel, FlashcardSrsState (+15 more)

### Community 19 - "package.json"
Cohesion: 0.14
Nodes (14): dependencies, @capacitor/core@^9.2.0, @capacitor/local-notifications@^9.0.0, @capacitor/status-bar@^9.0.2, @google/genai@^3.9.0, lucide-react@^1.91.0, pdfjs-dist@^6.5.438, react@^19.3.1 (+6 more)

### Community 20 - "OverviewView.tsx"
Cohesion: 0.16
Nodes (15): CommandPaletteModal(), CATEGORY_DOT_COLORS, CHRONO_LABEL, EnergyWaveChart(), EnergyWaveChartProps, getEnergyLevelAtHour(), LiveNowBanner(), OverviewView() (+7 more)

### Community 21 - "devDependencies"
Cohesion: 0.11
Nodes (22): description, devDependencies, @capacitor/android@^9.2.0, tailwindcss@^4.3.5, @tailwindcss/vite@^4.3.5, @types/react@^19.3.3, @types/react-dom@^19.3.0, typescript@^7.0.2 (+14 more)

### Community 22 - "FocusSanctuaryModal.tsx"
Cohesion: 0.11
Nodes (25): CUSTOM_QUICK_PICKS, DURATION_PRESETS, FocusSanctuaryModal(), applyDurationMinutes(), clampMinutes(), finishFocusSession(), handleApplyCustomYoutube(), toggleMuteAll() (+17 more)

### Community 23 - "focusPod.ts"
Cohesion: 0.13
Nodes (23): vitest@^5.1.2, vitest, enterRoom(), handleCreateCustomRoom(), handleJoinByInput(), getPublicAppOrigin(), sanitizeAppUrl(), shouldSubscribePresence() (+15 more)

### Community 24 - "ai.ts"
Cohesion: 0.20
Nodes (15): AiRequestBody, ALLOWED_ACTIONS, ALLOWED_MODELS, CACHEABLE_ACTIONS, checkGuestIpQuota(), getHashedClientIp(), getLocalTodayKey(), getServiceSupabase() (+7 more)

### Community 25 - "UpgradeModal.tsx"
Cohesion: 0.11
Nodes (23): handleAiUsed(), handleCreateRoadmap(), handleSaveStudyPackToRoadmap(), UpgradeModal, DEMO_ORDERS_STORAGE_KEY, loadDemoOrders(), UpgradeModal(), handleSimulateSandboxPayment() (+15 more)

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

### Community 30 - "referral.ts"
Cohesion: 0.15
Nodes (15): handleAuthenticated(), handleDeleteCurrentAccount(), handleLogout(), handleUpdateAccount(), deleteCurrentCloudAccount(), signOutCloudAccount(), getAccounts(), clearGuestSession() (+7 more)

### Community 32 - "guestMode.ts"
Cohesion: 0.16
Nodes (16): GuestWizardModal(), handleGenerateAndEnter(), instantiateCommunityTemplate(), SyncStatus, useCloudWorkspaceSync(), collectLocalExtrasForCloud(), fetchActiveCloudSession(), saveCloudWorkspace() (+8 more)

### Community 33 - "StudyNowModal.tsx"
Cohesion: 0.15
Nodes (26): @google/genai, AiAdvisorView(), handleGenerateRoadmap(), handleSend(), renderFormattedLine(), Sidebar(), buildScienceSystemPrompt(), askAiCoach() (+18 more)

### Community 34 - "FreeSlotModal.tsx"
Cohesion: 0.18
Nodes (13): FreeSlotModal(), handleAddDemoFriend(), handleAddFriend(), FreeSlotModalProps, AnonymousBusySchedule, CommonFreeSlot, createSampleFriendBusySchedule(), decodeAnonymousBusyCode() (+5 more)

### Community 35 - "GuestWizardModal.tsx"
Cohesion: 0.18
Nodes (9): BillingCycle, DEMO_SCENARIOS, DemoScenarioId, FAQ_ITEMS, LandingPage(), LandingPageProps, PRO_BILLING, ShowcaseTab (+1 more)

### Community 39 - "react"
Cohesion: 0.17
Nodes (14): lucide-react, react, ErrorBoundaryState, DURATION_OPTIONS, HANGOUT_PRESETS, HangoutModal(), Modal(), ModalProps (+6 more)

### Community 41 - "manifest.json"
Cohesion: 0.18
Nodes (10): chrome_url_overrides, newtab, description, icons, 128, 16, 48, manifest_version (+2 more)

### Community 42 - "newtab.js"
Cohesion: 0.21
Nodes (11): loadTasks(), playChime(), renderTasks(), renderTimer(), savedTheme, saveTasks(), startPauseBtn, syncTimerTick() (+3 more)

### Community 45 - "SmartImportView"
Cohesion: 0.22
Nodes (4): SmartImportView(), handleAnalyze(), handleImageFile(), handlePasteImage()

### Community 46 - "LegalPagesView.tsx"
Cohesion: 0.28
Nodes (6): LegalPagesView, LegalPagesView(), LegalPagesViewProps, APP_CONFIG, getLegalSlugFromPath(), LegalPageSlug

### Community 47 - "PathFlow (`study-timeline-app`) — Agent Skill Routing Rules"
Cohesion: 0.33
Nodes (5): 1. Codebase Exploration & Architecture → `graphify`, 2. UI / UX, Styling, Layouts & Components → `ui-ux-pro-max`, 3. Non-Trivial Features, Refactors & Bug Fixes → `superpowers`, 4. Keep Code Minimal & Avoid Bloat → `ponytail`, PathFlow (`study-timeline-app`) — Agent Skill Routing Rules

### Community 48 - "LibraryView.tsx"
Cohesion: 0.20
Nodes (16): IndexedLibraryItem, LibraryFilter, LibraryView(), LibraryViewProps, ActiveRecallCard, LessonItem, LessonResource, PracticeExerciseSet (+8 more)

### Community 49 - "focusGarden.ts"
Cohesion: 0.13
Nodes (20): ISLAND_SLOTS, IslandPetSvg(), LivingGardenScene(), LivingGardenSceneProps, PET_SLOTS, VectorTree(), countGardenTreeTiers(), GardenUnlockState (+12 more)

### Community 50 - "scheduler.ts"
Cohesion: 0.16
Nodes (16): PillarRingsCardProps, RINGS, LifePillar, TermPhase, buildInterleavedLessonQueue(), computeUrgencyScore(), GenerateWeekResult, HangoutRescheduleResult (+8 more)

### Community 52 - "vercel.json"
Cohesion: 0.25
Nodes (7): maxDuration, maxDuration, functions, api/account.ts, api/ai.ts, headers, rewrites

### Community 53 - "scripts"
Cohesion: 0.29
Nodes (7): scripts, build, dev, ext:package, mobile:sync, preview, test

### Community 56 - "Hướng dẫn Deploy PathFlow AI (Bản Online đa thiết bị — Mức 2)"
Cohesion: 0.33
Nodes (5): Bước 1: Tạo dự án Supabase (2 phút), Bước 2: Lấy Google Gemini API Key miễn phí (1 phút), Bước 3: Đưa lên GitHub & Deploy lên Vercel (2 phút), Chạy thử chế độ Cloud ngay trên máy tính (tuỳ chọn), Hướng dẫn Deploy PathFlow AI (Bản Online đa thiết bị — Mức 2)

### Community 57 - "startPointerInteraction"
Cohesion: 0.60
Nodes (4): startPointerInteraction(), cleanup(), handlePointerCancel(), handlePointerUp()

### Community 58 - "PathFlow AI — Cognitive-Science Study Studio & Life-Balance Timeline OS"
Cohesion: 0.18
Nodes (10): Environment Variables (`.env` / Vercel Dashboard), Key Engineering & Product Highlights, License, Local Development & Verification, PathFlow AI — Cognitive-Science Study Studio & Life-Balance Timeline OS, Project Structure, Security, Performance & Engineering Standards, System Architecture (+2 more)

### Community 60 - "@capacitor/cli"
Cohesion: 0.50
Nodes (3): config, @capacitor/cli@^9.2.0, @capacitor/cli

### Community 62 - "SrsReviewModal.tsx"
Cohesion: 0.36
Nodes (7): handleRateSrsCard(), SrsReviewModal(), SrsReviewModalProps, computeNextSrsState(), getDueFlashcards(), getSrsRatingPreviewDays(), SrsRating

### Community 71 - "calendarExport.ts"
Cohesion: 0.43
Nodes (6): RFC-5545, handleExportCalendarIcs(), escapeIcsText(), exportBlocksToIcs(), formatIcsLocalDateTime(), formatIcsUtcStamp()

## Knowledge Gaps
- **1 isolated node(s):** `RFC-5545`
  These have ≤1 connection - possible missing edges or undocumented components. (Counts symbols only; 314 node(s) total have ≤1 connection when file, concept and rationale nodes are included.)
- **14 thin communities (<3 nodes) omitted from report** — run `graphify query` to explore isolated nodes.

## Suggested Questions
_Questions this graph is uniquely positioned to answer:_

- **Why does `App()` connect `App` to `createId`, `studyStudioService.ts`, `themeEngine.ts`, `TimelineBlock`, `date.ts`, `awardPoints`, `ProfileView.tsx`, `cloudService.ts`, `RewardsView.tsx`, `OverviewView.tsx`, `focusPod.ts`, `UpgradeModal.tsx`, `referral.ts`, `guestMode.ts`, `StudyNowModal.tsx`, `react`, `LegalPagesView.tsx`, `SrsReviewModal.tsx`, `calendarExport.ts`?**
  _High betweenness centrality (0.067) - this node is a cross-community bridge._
- **What connects `RFC-5545` to the rest of the system?**
  _1 weakly-connected nodes found - possible documentation gaps or missing edges._
- **Should `createId` be split into smaller, more focused modules?**
  _Cohesion score 0.05336951605608322 - nodes in this community are weakly interconnected._
- **Why does `react` connect `react` to `createId`, `studyStudioService.ts`, `App`, `themeEngine.ts`, `FocusSanctuaryModal.tsx`, `AiAdvisorView.tsx`, `TimelineBlock`, `date.ts`, `TreeCustomizerStudio.tsx`, `ProfileView.tsx`, `cloudService.ts`, `RewardsView.tsx`, `UserAccount`, `getTodayKey`, `index.ts`, `package.json`, `OverviewView.tsx`, `devDependencies`, `FocusSanctuaryModal.tsx`, `UpgradeModal.tsx`, `guestMode.ts`, `StudyNowModal.tsx`, `FreeSlotModal.tsx`, `GuestWizardModal.tsx`, `LegalPagesView.tsx`, `LibraryView.tsx`, `focusGarden.ts`, `scheduler.ts`, `SrsReviewModal.tsx`?**
  _High betweenness centrality (0.066) - this node is a cross-community bridge._
- **Should `studyStudioService.ts` be split into smaller, more focused modules?**
  _Cohesion score 0.09528214616096208 - nodes in this community are weakly interconnected._
- **Why does `lucide-react` connect `react` to `createId`, `studyStudioService.ts`, `App`, `themeEngine.ts`, `FocusSanctuaryModal.tsx`, `AiAdvisorView.tsx`, `TimelineBlock`, `date.ts`, `TreeCustomizerStudio.tsx`, `ProfileView.tsx`, `cloudService.ts`, `RewardsView.tsx`, `UserAccount`, `getTodayKey`, `index.ts`, `package.json`, `OverviewView.tsx`, `devDependencies`, `FocusSanctuaryModal.tsx`, `UpgradeModal.tsx`, `StudyNowModal.tsx`, `FreeSlotModal.tsx`, `GuestWizardModal.tsx`, `LegalPagesView.tsx`, `LibraryView.tsx`, `focusGarden.ts`, `SrsReviewModal.tsx`?**
  _High betweenness centrality (0.053) - this node is a cross-community bridge._
- **Should `App` be split into smaller, more focused modules?**
  _Cohesion score 0.06509803921568627 - nodes in this community are weakly interconnected._