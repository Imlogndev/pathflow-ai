# Graph Report - study-timeline-app  (2026-12-22)

## Corpus Check
- 138 files · ~172,180 words
- Verdict: corpus is large enough that graph structure adds value.
- Unclassified: 23 file(s) not represented in the graph (top: .xml 11, (none) 5, .properties 2)

## Summary
- 1209 nodes · 3622 edges · 72 communities (58 shown, 14 thin omitted)
- Extraction: 100% EXTRACTED · 0% INFERRED · 0% AMBIGUOUS · INFERRED: 3 edges (avg confidence: 0.92)
- Token cost: 0 input · 0 output

## Graph Freshness
- Built from commit: `56c1314f`
- Run `git rev-parse HEAD` and compare to check if the graph is stale.
- Run `graphify update .` after code changes (no API cost).

## Community Hubs (Navigation)
- RoadmapView
- studyStudioService.ts
- App
- FocusRoomHubView.tsx
- themeEngine.ts
- FocusSanctuaryModal.tsx
- AiAdvisorView.tsx
- ProfileView
- date.ts
- TreeCustomizerStudio.tsx
- generateBalancedWeekSchedule
- index.ts
- AdminView.tsx
- roadmapShare.ts
- RewardsView.tsx
- TimelineBlock
- getTodayKey
- PathFlow AI — Store & Product Hunt Launch Kit (VI / EN)
- RoadmapView.tsx
- package.json
- OverviewView.tsx
- devDependencies
- FocusSanctuaryModal.tsx
- AuthScreen.tsx
- ai.ts
- UpgradeModal.tsx
- compilerOptions
- @supabase/supabase-js
- steps
- package-extension.mjs
- accounts.ts
- cloudService.ts
- guestMode.ts
- StudyNowModal.tsx
- FreeSlotModal.tsx
- GuestWizardModal.tsx
- createId
- StudyNowModal
- aiService.ts
- react
- ExampleInstrumentedTest.java
- manifest.json
- newtab.js
- ErrorBoundary
- AmbientSoundEngine
- SmartImportView
- App.tsx
- PathFlow (`study-timeline-app`) — Agent Skill Routing Rules
- LibraryView.tsx
- focusGarden.ts
- scheduler.ts
- seedData.ts
- vercel.json
- scripts
- handleUnlockGardenItem
- MainActivity.java
- Hướng dẫn Deploy PathFlow AI (Bản Online đa thiết bị — Mức 2)
- startPointerInteraction
- PathFlow AI — Cognitive-Science Study Studio & Life-Balance Timeline OS
- @capacitor/cli
- PathFlow AI — Chrome Extension (New Tab Dashboard)
- SrsReviewModal.tsx
- calendarExport.ts

## God Nodes (most connected - your core abstractions)
1. `App()` - 111 edges
2. `createId()` - 76 edges
3. `getTodayKey()` - 65 edges
4. `TimelineBlock` - 54 edges
5. `addDays()` - 54 edges
6. `UserAccount` - 50 edges
7. `react` - 45 edges
8. `Roadmap` - 42 edges
9. `FocusRoomHubView()` - 40 edges
10. `lucide-react` - 38 edges

## Surprising Connections (you probably didn't know these)
- `Cách xuất file `.aab` ký phát hành từ project Capacitor đã dựng sẵn` --references--> `canShowExternalWebCheckout()`  [INFERRED]
  docs/STORE_LAUNCH_KIT.md → src/utils/platform.ts
- `Security, Performance & Engineering Standards` --references--> `canShowExternalWebCheckout()`  [INFERRED]
  README.md → src/utils/platform.ts
- `handleQuickEnter()` --calls--> `setActiveSession()`  [EXTRACTED]
  src/components/AuthScreen.tsx → src/utils/accounts.ts
- `handleCreateReward()` --calls--> `createId()`  [EXTRACTED]
  src/components/RewardsView.tsx → src/utils/date.ts
- `BlockModalProps` --references--> `TimelineBlock`  [EXTRACTED]
  src/components/BlockModal.tsx → src/types/index.ts

## Import Cycles
- None detected.

## Communities (72 total, 14 thin omitted)

### Community 0 - "RoadmapView"
Cohesion: 0.13
Nodes (8): handleQuickAdd(), RoadmapView(), handleAddDraftResource(), handleSaveLesson(), handleSaveMilestone(), handleSaveRoadmap(), openEditLesson(), detectResourceType()

### Community 1 - "studyStudioService.ts"
Cohesion: 0.09
Nodes (44): handleImportSharedStudyPackInWorkspace(), handleSaveNotesToKnowledgeVault(), StudioTab, StudyStudioView(), handleCloneCommunityPack(), handleCopyShareLink(), handleDeletePack(), handleGeneratePack() (+36 more)

### Community 2 - "App"
Cohesion: 0.06
Nodes (31): App(), findNextAvailableSlot(), handleAddCustomReward(), handleCloneSharedRoadmap(), handleCreateRoadmap(), handleDeleteReward(), handleExportJson(), handleFinishSrsSession() (+23 more)

### Community 3 - "FocusRoomHubView.tsx"
Cohesion: 0.10
Nodes (39): CHEER_PRESETS, FEATURED_FOCUS_ROOMS, FeaturedRoomPreset, FocusRoomHubView(), applyIncomingPod(), broadcastState(), copyLink(), enterRoom() (+31 more)

### Community 4 - "themeEngine.ts"
Cohesion: 0.05
Nodes (74): FriendsModal, FocusRoomHubViewProps, FriendsModal(), handleAddFriend(), handleQuickAddPeer(), handleRemoveFriend(), FriendsModalProps, MASCOT_QUOTES (+66 more)

### Community 5 - "FocusSanctuaryModal.tsx"
Cohesion: 0.15
Nodes (18): FocusSanctuaryModal(), applyDurationMinutes(), clampMinutes(), handleApplyCustomYoutube(), toggleMuteAll(), updateChannel(), evaluateSpeciesAvailability(), getTreeSpeciesSpec() (+10 more)

### Community 6 - "AiAdvisorView.tsx"
Cohesion: 0.14
Nodes (17): AiAdvisorView, AiAdvisorView(), handleGenerateRoadmap(), handleSend(), AiAdvisorViewProps, PROFESSIONAL_PROMPTS, renderFormattedLine(), STUDENT_PROMPTS (+9 more)

### Community 7 - "ProfileView"
Cohesion: 0.21
Nodes (12): BlockModal(), handleSubmit(), normalizeExternalUrl(), ProfileView(), handleAddFixed(), handleAddMonthly(), handleAddShift(), toggleHabitDay() (+4 more)

### Community 8 - "date.ts"
Cohesion: 0.14
Nodes (24): handleDuplicateBlockTomorrow(), TermPlannerModal(), handleSubmit(), computeOverlapLayout(), matchesPillarFilter(), PILLAR_FILTERS, PillarFilterId, TimelineView() (+16 more)

### Community 9 - "TreeCustomizerStudio.tsx"
Cohesion: 0.14
Nodes (30): TreeCustomizerStudio, GUIDE_STEPS, TreeArtworkSvg(), TreeBaseSvg(), TreeCustomizerStudio(), handleCycleStyle(), handlePlantPreviewStarter(), handleSaveTree() (+22 more)

### Community 10 - "generateBalancedWeekSchedule"
Cohesion: 0.29
Nodes (12): handleApplySmartImport(), handleAutoGenerateWeek(), handleConfirmTermPlan(), handleExportCalendarIcs(), buildManualIntervalsByDate(), getWeekDates(), sortTimelineBlocks(), generateBalancedWeekSchedule() (+4 more)

### Community 11 - "index.ts"
Cohesion: 0.07
Nodes (30): AVATAR_COLORS, handleSendTestDigest(), AiChatMessage, AiUsageTracker, FlashcardSrsState, MonthlyRecurringEvent, NotificationSettings, PracticeMcqItem (+22 more)

### Community 12 - "AdminView.tsx"
Cohesion: 0.13
Nodes (24): AdminView, AdminView(), handleDeleteUser(), handleSaveAnnouncement(), handleToggleBan(), handleTogglePlan(), handleToggleRole(), AdminViewProps (+16 more)

### Community 13 - "roadmapShare.ts"
Cohesion: 0.39
Nodes (7): LessonResource, decodeSharedRoadmapParam(), encodeRoadmapToShareUrl(), extractSharedRoadmapFromWindow(), fromBase64Url(), SharedRoadmapPayload, toBase64Url()

### Community 14 - "RewardsView.tsx"
Cohesion: 0.13
Nodes (21): handleAuthenticated(), RewardsView, EMOJI_CHOICES, RewardsView(), handleCreateReward(), RewardsViewProps, UpgradeModal(), RewardItem (+13 more)

### Community 15 - "TimelineBlock"
Cohesion: 0.11
Nodes (28): CommandPaletteModal, BatchCourseModalProps, CommandPaletteModal(), CommandPaletteModalProps, FreeSlotModalProps, IndexedLibraryItem, LibraryViewProps, LiveNowBannerProps (+20 more)

### Community 16 - "getTodayKey"
Cohesion: 0.15
Nodes (28): SmartImportView, ImportMode, ImportScheduleScope, handleTextFileUpload(), SmartImportViewProps, askAiCoach(), analyzeExternalInputWithAi(), detectTermDatesFromText() (+20 more)

### Community 17 - "PathFlow AI — Store & Product Hunt Launch Kit (VI / EN)"
Cohesion: 0.15
Nodes (12): 1. Thông tin chung & URL Pháp lý (Bắt buộc trên mọi Store), 2. Chrome Web Store & Microsoft Edge Add-ons ($5 / $0), 3. Google Play Store — Android ($25 1 lần trọn đời), 4. Product Hunt & Web Directories ($0 Miễn phí), 5. 3 Kịch bản Video Ngắn 30s Viral (TikTok / Reels / Threads), Checklist vượt vòng Closed Testing 12 Tester / 14 Ngày (Tài khoản cá nhân mới), Cách xuất file `.aab` ký phát hành từ project Capacitor đã dựng sẵn, Gói tải lên trực tiếp (+4 more)

### Community 18 - "RoadmapView.tsx"
Cohesion: 0.15
Nodes (16): BlockModalDraft, BlockModalProps, CATEGORIES, QUICK_DURATIONS, ACCENT_KEYS, COMPACT_UTILITY_ITEMS, PRIMARY_NAV_ITEMS, Sidebar() (+8 more)

### Community 19 - "package.json"
Cohesion: 0.13
Nodes (15): dependencies, @capacitor/core@^9.2.0, @capacitor/local-notifications@^9.0.0, @capacitor/status-bar@^9.0.2, @google/genai@^3.9.0, lucide-react@^1.91.0, pdfjs-dist@^6.5.438, react@^19.3.1 (+7 more)

### Community 20 - "OverviewView.tsx"
Cohesion: 0.18
Nodes (14): CATEGORY_DOT_COLORS, CHRONO_LABEL, EnergyWaveChart(), EnergyWaveChartProps, getEnergyLevelAtHour(), LiveNowBanner(), OverviewView(), PillarRingsCard() (+6 more)

### Community 21 - "devDependencies"
Cohesion: 0.11
Nodes (22): description, devDependencies, @capacitor/android@^9.2.0, tailwindcss@^4.3.5, @tailwindcss/vite@^4.3.5, @types/react@^19.3.3, @types/react-dom@^19.3.0, typescript@^7.0.2 (+14 more)

### Community 22 - "FocusSanctuaryModal.tsx"
Cohesion: 0.12
Nodes (16): vitest@^5.1.2, vitest, CUSTOM_QUICK_PICKS, DURATION_PRESETS, FocusSanctuaryModalProps, SessionChecklistItem, TreeCustomizerStudioProps, AMBIENT_CHANNELS (+8 more)

### Community 23 - "AuthScreen.tsx"
Cohesion: 0.16
Nodes (16): AuthScreen(), handleForgotPassword(), handleGoogleLogin(), handleQuickEnter(), GoogleLogoMark(), PROFESSION_GROUPS, APP_CONFIG, getPublicAppOrigin() (+8 more)

### Community 24 - "ai.ts"
Cohesion: 0.20
Nodes (15): AiRequestBody, ALLOWED_ACTIONS, ALLOWED_MODELS, CACHEABLE_ACTIONS, checkGuestIpQuota(), getHashedClientIp(), getLocalTodayKey(), getServiceSupabase() (+7 more)

### Community 25 - "UpgradeModal.tsx"
Cohesion: 0.16
Nodes (16): handleAiUsed(), UpgradeModal, DEMO_ORDERS_STORAGE_KEY, UpgradeModalProps, DemoPaymentOrder, PlanTier, ProPlanCode, FREE_DAILY_AI_LIMIT (+8 more)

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

### Community 30 - "accounts.ts"
Cohesion: 0.21
Nodes (20): handleLogout(), handleUpdateAccount(), createCustomUserWorkspaceData(), createDemoWorkspaceData(), adminDeleteLocalUser(), AVATAR_COLORS, ensureDefaultAccounts(), fetchLocalUsersForAdmin() (+12 more)

### Community 31 - "cloudService.ts"
Cohesion: 0.14
Nodes (22): loadUsers(), handleLogin(), handleRegister(), collectLocalExtrasForCloud(), fetchActiveCloudSession(), fetchAllCloudUsersForAdmin(), hydrateSyncedExtrasToLocal(), hydrateWorkspaceData() (+14 more)

### Community 32 - "guestMode.ts"
Cohesion: 0.14
Nodes (21): GuestWizardModal, AuthScreenProps, GuestWizardModal(), handleGenerateAndEnter(), GuestWizardModalProps, QUICK_TEMPLATES, COMMUNITY_ROADMAP_TEMPLATES, CommunityRoadmapTemplate (+13 more)

### Community 33 - "StudyNowModal.tsx"
Cohesion: 0.21
Nodes (13): handleRecommendResources(), generateActiveRecallCardsWithAi(), buildOfflineCards(), generatePracticeExercisesWithAi(), buildOfflinePractice(), uploadStudyFileToCloud(), extractYouTubeEmbedUrl(), buildSmartOfflineRecommendations() (+5 more)

### Community 34 - "FreeSlotModal.tsx"
Cohesion: 0.20
Nodes (12): FreeSlotModal(), handleAddDemoFriend(), handleAddFriend(), AnonymousBusySchedule, CommonFreeSlot, createSampleFriendBusySchedule(), decodeAnonymousBusyCode(), encodeAnonymousBusyCode() (+4 more)

### Community 35 - "GuestWizardModal.tsx"
Cohesion: 0.18
Nodes (9): LandingPage, BillingCycle, DEMO_SCENARIOS, DemoScenarioId, FAQ_ITEMS, LandingPage(), LandingPageProps, PRO_BILLING (+1 more)

### Community 36 - "createId"
Cohesion: 0.27
Nodes (12): handleAppendAiMessages(), handleBookCommonSlot(), Milestone, PracticeExerciseSet, buildRoadmapFromDocuments(), cleanFileTitle(), extractHeadingsOrTopics(), extractKeySentences() (+4 more)

### Community 37 - "StudyNowModal"
Cohesion: 0.39
Nodes (10): getAllResources(), StudyNowModal(), commitLessonUpdate(), handleAddResource(), handleAttachRecommended(), handleDeleteResource(), handleGeneratePractice(), handleGenerateRecallCards() (+2 more)

### Community 38 - "aiService.ts"
Cohesion: 0.38
Nodes (10): WeeklyWrappedModal(), handleDownloadStoryPng(), getStudyProtocolMeta(), buildContextSummary(), dayName(), generateOfflineAdvice(), formatDurationVi(), formatShortDateVi() (+2 more)

### Community 39 - "react"
Cohesion: 0.11
Nodes (22): lucide-react, react, BatchCourseModal, HangoutModal, TermPlannerModal, VoiceReplannerModal, BatchCourseModal(), handleBuild() (+14 more)

### Community 41 - "manifest.json"
Cohesion: 0.18
Nodes (10): chrome_url_overrides, newtab, description, icons, 128, 16, 48, manifest_version (+2 more)

### Community 42 - "newtab.js"
Cohesion: 0.21
Nodes (11): loadTasks(), playChime(), renderTasks(), renderTimer(), savedTheme, saveTasks(), startPauseBtn, syncTimerTick() (+3 more)

### Community 45 - "SmartImportView"
Cohesion: 0.22
Nodes (4): SmartImportView(), handleAnalyze(), handleImageFile(), handlePasteImage()

### Community 46 - "App.tsx"
Cohesion: 0.16
Nodes (13): handleDeleteCurrentAccount(), handleImportJson(), BeforeInstallPromptEvent, LegalPagesView, LegalPagesView(), LegalPagesViewProps, ToastMessage, useToast() (+5 more)

### Community 47 - "PathFlow (`study-timeline-app`) — Agent Skill Routing Rules"
Cohesion: 0.33
Nodes (5): 1. Codebase Exploration & Architecture → `graphify`, 2. UI / UX, Styling, Layouts & Components → `ui-ux-pro-max`, 3. Non-Trivial Features, Refactors & Bug Fixes → `superpowers`, 4. Keep Code Minimal & Avoid Bloat → `ponytail`, PathFlow (`study-timeline-app`) — Agent Skill Routing Rules

### Community 48 - "LibraryView.tsx"
Cohesion: 0.28
Nodes (11): LibraryView, LibraryFilter, LibraryView(), ActiveRecallCard, DueFlashcardItem, escapeHtml(), exportFlashcardsCsv(), exportFlashcardsDocument() (+3 more)

### Community 49 - "focusGarden.ts"
Cohesion: 0.11
Nodes (24): ISLAND_SLOTS, IslandPetSvg(), LivingGardenScene(), LivingGardenSceneProps, PET_SLOTS, VectorTree(), shouldUseCloudSync(), countGardenTreeTiers() (+16 more)

### Community 50 - "scheduler.ts"
Cohesion: 0.12
Nodes (21): handleConfirmHangout(), HangoutModal(), PillarRingsCardProps, RINGS, LifePillar, TermPhase, buildInterleavedLessonQueue(), computeUrgencyScore() (+13 more)

### Community 51 - "seedData.ts"
Cohesion: 0.39
Nodes (7): createDefaultWorkShifts(), NewUserOnboardingConfig, CloudRegisterPayload, FocusStyle, UserMode, RegisterPayload, GuestWizardInput

### Community 52 - "vercel.json"
Cohesion: 0.25
Nodes (7): maxDuration, maxDuration, functions, api/account.ts, api/ai.ts, headers, rewrites

### Community 53 - "scripts"
Cohesion: 0.29
Nodes (7): scripts, build, dev, ext:package, mobile:sync, preview, test

### Community 54 - "handleUnlockGardenItem"
Cohesion: 0.43
Nodes (7): handleUnlockGardenItem(), handleAdminGrantPerks(), adminGrantCloudUserPerks(), loadGardenUnlocks(), saveGardenUnlocks(), unlockGardenSpecies(), unlockIslandPet()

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
Cohesion: 0.28
Nodes (7): handleRateSrsCard(), SrsReviewModal, SrsReviewModal(), SrsReviewModalProps, computeNextSrsState(), getSrsRatingPreviewDays(), SrsRating

### Community 71 - "calendarExport.ts"
Cohesion: 0.53
Nodes (5): RFC-5545, escapeIcsText(), exportBlocksToIcs(), formatIcsLocalDateTime(), formatIcsUtcStamp()

## Knowledge Gaps
- **1 isolated node(s):** `RFC-5545`
  These have ≤1 connection - possible missing edges or undocumented components. (Counts symbols only; 302 node(s) total have ≤1 connection when file, concept and rationale nodes are included.)
- **14 thin communities (<3 nodes) omitted from report** — run `graphify query` to explore isolated nodes.

## Suggested Questions
_Questions this graph is uniquely positioned to answer:_

- **Why does `App()` connect `App` to `studyStudioService.ts`, `FocusRoomHubView.tsx`, `themeEngine.ts`, `AiAdvisorView.tsx`, `ProfileView`, `date.ts`, `TreeCustomizerStudio.tsx`, `generateBalancedWeekSchedule`, `AdminView.tsx`, `roadmapShare.ts`, `RewardsView.tsx`, `TimelineBlock`, `getTodayKey`, `RoadmapView.tsx`, `OverviewView.tsx`, `AuthScreen.tsx`, `UpgradeModal.tsx`, `accounts.ts`, `cloudService.ts`, `guestMode.ts`, `GuestWizardModal.tsx`, `createId`, `react`, `App.tsx`, `LibraryView.tsx`, `focusGarden.ts`, `scheduler.ts`, `handleUnlockGardenItem`, `SrsReviewModal.tsx`?**
  _High betweenness centrality (0.060) - this node is a cross-community bridge._
- **What connects `RFC-5545` to the rest of the system?**
  _1 weakly-connected nodes found - possible documentation gaps or missing edges._
- **Should `RoadmapView` be split into smaller, more focused modules?**
  _Cohesion score 0.13071895424836602 - nodes in this community are weakly interconnected._
- **Why does `react` connect `react` to `studyStudioService.ts`, `FocusRoomHubView.tsx`, `themeEngine.ts`, `AiAdvisorView.tsx`, `date.ts`, `TreeCustomizerStudio.tsx`, `index.ts`, `AdminView.tsx`, `RewardsView.tsx`, `TimelineBlock`, `getTodayKey`, `RoadmapView.tsx`, `package.json`, `OverviewView.tsx`, `devDependencies`, `FocusSanctuaryModal.tsx`, `AuthScreen.tsx`, `UpgradeModal.tsx`, `guestMode.ts`, `StudyNowModal.tsx`, `FreeSlotModal.tsx`, `GuestWizardModal.tsx`, `aiService.ts`, `App.tsx`, `LibraryView.tsx`, `focusGarden.ts`, `scheduler.ts`, `SrsReviewModal.tsx`?**
  _High betweenness centrality (0.057) - this node is a cross-community bridge._
- **Should `studyStudioService.ts` be split into smaller, more focused modules?**
  _Cohesion score 0.09071117561683599 - nodes in this community are weakly interconnected._
- **Why does `lucide-react` connect `react` to `studyStudioService.ts`, `FocusRoomHubView.tsx`, `themeEngine.ts`, `AiAdvisorView.tsx`, `date.ts`, `TreeCustomizerStudio.tsx`, `index.ts`, `AdminView.tsx`, `RewardsView.tsx`, `TimelineBlock`, `getTodayKey`, `RoadmapView.tsx`, `package.json`, `OverviewView.tsx`, `devDependencies`, `FocusSanctuaryModal.tsx`, `AuthScreen.tsx`, `UpgradeModal.tsx`, `guestMode.ts`, `StudyNowModal.tsx`, `FreeSlotModal.tsx`, `GuestWizardModal.tsx`, `aiService.ts`, `App.tsx`, `LibraryView.tsx`, `focusGarden.ts`, `SrsReviewModal.tsx`?**
  _High betweenness centrality (0.048) - this node is a cross-community bridge._
- **Should `App` be split into smaller, more focused modules?**
  _Cohesion score 0.06312292358803986 - nodes in this community are weakly interconnected._