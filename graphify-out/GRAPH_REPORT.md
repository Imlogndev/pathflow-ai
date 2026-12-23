# Graph Report - study-timeline-app  (2026-12-23)

## Corpus Check
- 153 files · ~189,476 words
- Verdict: corpus is large enough that graph structure adds value.
- Unclassified: 23 file(s) not represented in the graph (top: .xml 11, (none) 5, .properties 2)

## Summary
- 1342 nodes · 4113 edges · 75 communities (62 shown, 13 thin omitted)
- Extraction: 100% EXTRACTED · 0% INFERRED · 0% AMBIGUOUS · INFERRED: 3 edges (avg confidence: 0.92)
- Token cost: 0 input · 0 output

## Graph Freshness
- Built from commit: `ab2b4cfe`
- Run `git rev-parse HEAD` and compare to check if the graph is stale.
- Run `graphify update .` after code changes (no API cost).

## Community Hubs (Navigation)
- createId
- studyStudioService.ts
- App.tsx
- duoIsland.ts
- themeEngine.ts
- AdminView.tsx
- publicProfile.ts
- AiAdvisorView.tsx
- date.ts
- freeformTree.ts
- public-profile.ts
- ProfileView.tsx
- accounts.ts
- FocusRoomHubView
- @capacitor/cli
- Roadmap
- getTodayKey
- PathFlow AI — Store & Product Hunt Launch Kit (VI / EN)
- UpgradeModal.tsx
- package.json
- OverviewView.tsx
- devDependencies
- FocusSanctuaryModal.tsx
- FocusRoomHubView.tsx
- ai.ts
- RewardsView.tsx
- compilerOptions
- @supabase/supabase-js
- steps
- package-extension.mjs
- AuthScreen.tsx
- ProfileView.tsx
- guestMode.ts
- importService.ts
- FreeSlotModal.tsx
- GuestWizardModal.tsx
- batchCourseBuilder.ts
- LibraryView.tsx
- LivingGardenScene.tsx
- TimelineBlock
- ExampleInstrumentedTest.java
- manifest.json
- newtab.js
- ErrorBoundary
- AmbientSoundEngine
- v5.test.ts
- RoadmapView.tsx
- PathFlow (`study-timeline-app`) — Agent Skill Routing Rules
- roadmapShare.ts
- PathFlow AI — Cognitive-Science Study Studio & Life-Balance Timeline OS
- scheduler.ts
- StudyNowModal
- vercel.json
- scripts
- StudyNowModal.tsx
- MainActivity.java
- Hướng dẫn Deploy PathFlow AI (Bản Online đa thiết bị — Mức 2)
- startPointerInteraction
- AppData
- focusGarden.ts
- PathFlow AI — Chrome Extension (New Tab Dashboard)
- EnergyWaveChart.tsx
- SmartImportView
- index.ts
- calendarExport.ts
- auditFixes.test.ts

## God Nodes (most connected - your core abstractions)
1. `App()` - 126 edges
2. `createId()` - 79 edges
3. `getTodayKey()` - 66 edges
4. `addDays()` - 58 edges
5. `TimelineBlock` - 57 edges
6. `UserAccount` - 52 edges
7. `react` - 50 edges
8. `Roadmap` - 45 edges
9. `FocusRoomHubView()` - 42 edges
10. `lucide-react` - 41 edges

## Surprising Connections (you probably didn't know these)
- `Cách xuất file `.aab` ký phát hành từ project Capacitor đã dựng sẵn` --references--> `canShowExternalWebCheckout()`  [INFERRED]
  docs/STORE_LAUNCH_KIT.md → src/utils/platform.ts
- `Security, Performance & Engineering Standards` --references--> `canShowExternalWebCheckout()`  [INFERRED]
  README.md → src/utils/platform.ts
- `WorkspaceRow` --references--> `AppData`  [EXTRACTED]
  src/services/cloudService.ts → src/types/index.ts
- `PositionedBlock` --references--> `TimelineBlock`  [EXTRACTED]
  src/components/TimelineView.tsx → src/types/index.ts
- `BlockModalProps` --references--> `TimelineBlock`  [EXTRACTED]
  src/components/BlockModal.tsx → src/types/index.ts

## Import Cycles
- None detected.

## Communities (75 total, 13 thin omitted)

### Community 0 - "createId"
Cohesion: 0.13
Nodes (12): handleAppendAiMessages(), handleQuickAdd(), RoadmapView(), handleAddDraftResource(), handleSaveLesson(), handleSaveMilestone(), handleSaveRoadmap(), openEditLesson() (+4 more)

### Community 1 - "studyStudioService.ts"
Cohesion: 0.08
Nodes (44): handleImportSharedStudyPackInWorkspace(), StudyStudioView, handleSaveNotesToKnowledgeVault(), StudioTab, StudyStudioView(), handleCloneCommunityPack(), handleCopyShareLink(), handleDeletePack() (+36 more)

### Community 2 - "App.tsx"
Cohesion: 0.06
Nodes (44): AdminView, App(), findNextAvailableSlot(), handleAddCustomReward(), handleClonePublicRoadmap(), handleCloneSharedRoadmap(), handleCreateRoadmap(), handleDeleteCurrentAccount() (+36 more)

### Community 3 - "duoIsland.ts"
Cohesion: 0.18
Nodes (28): DuoIslandPanel(), handleCopyInvite(), handleCreateIsland(), handleJoinIsland(), handleToggleDecor(), DuoIslandPanelProps, buildDuoIslandInviteUrl(), createDuoIslandLocal() (+20 more)

### Community 4 - "themeEngine.ts"
Cohesion: 0.05
Nodes (75): FriendsModal, ThemeStudioModal, FocusRoomHubViewProps, FriendsModal(), handleAddFriend(), handleQuickAddPeer(), handleRemoveFriend(), FriendsModalProps (+67 more)

### Community 5 - "AdminView.tsx"
Cohesion: 0.15
Nodes (25): AdminView(), handleAdminGrantPerks(), handleDeleteUser(), handleSaveAnnouncement(), handleToggleBan(), handleTogglePlan(), handleToggleRole(), AdminViewProps (+17 more)

### Community 6 - "publicProfile.ts"
Cohesion: 0.16
Nodes (20): PublicProfileView, PATHFLOW_FAVICON_SVG, PathFlowLogoProps, AVATAR_BG, PublicProfileView(), handleCopyBioLink(), PublicProfileViewProps, AccentColor (+12 more)

### Community 7 - "AiAdvisorView.tsx"
Cohesion: 0.13
Nodes (19): AiAdvisorView, TermPlannerModal, AiAdvisorView(), handleGenerateRoadmap(), handleSend(), AiAdvisorViewProps, PROFESSIONAL_PROMPTS, renderFormattedLine() (+11 more)

### Community 8 - "date.ts"
Cohesion: 0.13
Nodes (26): handleDuplicateBlockTomorrow(), TimelineView, TermPlannerModal(), handleSubmit(), computeOverlapLayout(), matchesPillarFilter(), PILLAR_FILTERS, PillarFilterId (+18 more)

### Community 9 - "freeformTree.ts"
Cohesion: 0.07
Nodes (61): FreeformTreeCreator(), handleCanvasPlace(), handleRandomize(), FreeformTreeCreatorProps, FreeformTreeSvg(), FreeformTreeSvgProps, StickerSvg(), GUIDE_STEPS (+53 more)

### Community 10 - "public-profile.ts"
Cohesion: 0.40
Nodes (5): DEMO_PATHFLOW_PROFILE, handler(), normalizeHandle(), ReqLike, ResLike

### Community 11 - "ProfileView.tsx"
Cohesion: 0.15
Nodes (15): BlockModal(), handleSubmit(), normalizeExternalUrl(), ProfileView(), handleAddFixed(), handleAddMonthly(), handleAddShift(), handleSendTestDigest() (+7 more)

### Community 12 - "accounts.ts"
Cohesion: 0.19
Nodes (23): handleLogout(), handleUpdateAccount(), createCustomUserWorkspaceData(), createDefaultWorkShifts(), createDemoWorkspaceData(), NewUserOnboardingConfig, CloudRegisterPayload, FocusStyle (+15 more)

### Community 13 - "FocusRoomHubView"
Cohesion: 0.14
Nodes (22): FocusRoomHubView(), applyIncomingPod(), broadcastState(), copyLink(), enterRoom(), handleChangeDuration(), handleCreateCustomRoom(), handleJoinByInput() (+14 more)

### Community 14 - "@capacitor/cli"
Cohesion: 0.50
Nodes (3): config, @capacitor/cli@^9.2.0, @capacitor/cli

### Community 15 - "Roadmap"
Cohesion: 0.24
Nodes (15): WeeklyWrappedModal, FreeSlotModalProps, IndexedLibraryItem, LibraryViewProps, OverviewViewProps, ProfileViewProps, RoadmapViewProps, StudyNowModalProps (+7 more)

### Community 16 - "getTodayKey"
Cohesion: 0.20
Nodes (21): @google/genai, StudyNowModal, buildScienceSystemPrompt(), getStudyProtocolMeta(), askAiCoach(), buildContextSummary(), dayName(), generateActiveRecallCardsWithAi() (+13 more)

### Community 17 - "PathFlow AI — Store & Product Hunt Launch Kit (VI / EN)"
Cohesion: 0.15
Nodes (12): 1. Thông tin chung & URL Pháp lý (Bắt buộc trên mọi Store), 2. Chrome Web Store & Microsoft Edge Add-ons ($5 / $0), 3. Google Play Store — Android ($25 1 lần trọn đời), 4. Product Hunt & Web Directories ($0 Miễn phí), 5. 3 Kịch bản Video Ngắn 30s Viral (TikTok / Reels / Threads), Checklist vượt vòng Closed Testing 12 Tester / 14 Ngày (Tài khoản cá nhân mới), Cách xuất file `.aab` ký phát hành từ project Capacitor đã dựng sẵn, Gói tải lên trực tiếp (+4 more)

### Community 18 - "UpgradeModal.tsx"
Cohesion: 0.16
Nodes (16): handleAiUsed(), UpgradeModal, DEMO_ORDERS_STORAGE_KEY, UpgradeModalProps, DemoPaymentOrder, PlanTier, ProPlanCode, FREE_DAILY_AI_LIMIT (+8 more)

### Community 19 - "package.json"
Cohesion: 0.13
Nodes (19): dependencies, @capacitor/core@^9.2.0, @capacitor/local-notifications@^9.0.0, @capacitor/status-bar@^9.0.2, @google/genai@^3.9.0, lucide-react@^1.91.0, pdfjs-dist@^6.5.438, react@^19.3.1 (+11 more)

### Community 20 - "OverviewView.tsx"
Cohesion: 0.13
Nodes (24): LiveNowBanner(), LiveNowBannerProps, OverviewView(), PillarRingsCard(), WeeklyWrappedModal(), handleDownloadStoryPng(), generateOfflineAdvice(), getNearestExamCountdown() (+16 more)

### Community 21 - "devDependencies"
Cohesion: 0.11
Nodes (18): devDependencies, @capacitor/android@^9.2.0, tailwindcss@^4.3.5, @tailwindcss/vite@^4.3.5, @types/react@^19.3.3, @types/react-dom@^19.3.0, typescript@^7.0.2, vite@^8.4.3 (+10 more)

### Community 22 - "FocusSanctuaryModal.tsx"
Cohesion: 0.14
Nodes (24): FocusSanctuaryModal, CUSTOM_QUICK_PICKS, DURATION_PRESETS, FocusSanctuaryModal(), applyDurationMinutes(), clampMinutes(), finishFocusSession(), handleApplyCustomYoutube() (+16 more)

### Community 23 - "FocusRoomHubView.tsx"
Cohesion: 0.12
Nodes (23): FocusRoomHubView, CHEER_PRESETS, FEATURED_FOCUS_ROOMS, FeaturedRoomPreset, RoomTodoItem, APP_CONFIG, sanitizeAppUrl(), shouldUseCloudSync() (+15 more)

### Community 24 - "ai.ts"
Cohesion: 0.20
Nodes (15): AiRequestBody, ALLOWED_ACTIONS, ALLOWED_MODELS, CACHEABLE_ACTIONS, checkGuestIpQuota(), getHashedClientIp(), getLocalTodayKey(), getServiceSupabase() (+7 more)

### Community 25 - "RewardsView.tsx"
Cohesion: 0.11
Nodes (26): handleAuthenticated(), RewardsView, FocusSanctuaryModalProps, EMOJI_CHOICES, RewardsView(), handleCreateReward(), RewardsViewProps, TreeCustomizerStudioProps (+18 more)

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
Cohesion: 0.09
Nodes (36): loadUsers(), AuthScreen(), handleForgotPassword(), handleGoogleLogin(), handleLogin(), handleQuickEnter(), handleRegister(), GoogleLogoMark() (+28 more)

### Community 31 - "ProfileView.tsx"
Cohesion: 0.13
Nodes (16): ProfileView, AVATAR_COLORS, MonthlyRecurringEvent, SocialLinks, UserHabitProfile, WorkShiftTemplate, analyzeUserCompletionHabits(), CHRONOTYPE_META (+8 more)

### Community 32 - "guestMode.ts"
Cohesion: 0.17
Nodes (16): GuestWizardModal, GuestWizardModal(), handleGenerateAndEnter(), GuestWizardModalProps, QUICK_TEMPLATES, COMMUNITY_ROADMAP_TEMPLATES, CommunityRoadmapTemplate, instantiateCommunityTemplate() (+8 more)

### Community 33 - "importService.ts"
Cohesion: 0.14
Nodes (27): SmartImportView, ImportMode, ImportScheduleScope, handleTextFileUpload(), SmartImportViewProps, analyzeExternalInputWithAi(), detectTermDatesFromText(), EXTERNAL_AI_PROMPT_TEMPLATE (+19 more)

### Community 34 - "FreeSlotModal.tsx"
Cohesion: 0.22
Nodes (11): FreeSlotModal(), handleAddDemoFriend(), handleAddFriend(), AnonymousBusySchedule, CommonFreeSlot, createSampleFriendBusySchedule(), decodeAnonymousBusyCode(), encodeAnonymousBusyCode() (+3 more)

### Community 35 - "GuestWizardModal.tsx"
Cohesion: 0.15
Nodes (11): LandingPage, BillingCycle, DEMO_SCENARIOS, DemoScenarioId, FAQ_ITEMS, LandingPage(), LandingPageProps, PRO_BILLING (+3 more)

### Community 36 - "batchCourseBuilder.ts"
Cohesion: 0.21
Nodes (13): BatchCourseModal, BatchCourseModal(), handleBuild(), handleFilesSelected(), BatchCourseModalProps, PracticeExerciseSet, buildRoadmapFromDocuments(), cleanFileTitle() (+5 more)

### Community 37 - "LibraryView.tsx"
Cohesion: 0.15
Nodes (16): lucide-react, handleRateSrsCard(), SrsReviewModal, Modal(), ModalProps, SrsReviewModal(), SrsReviewModalProps, VoiceReplannerModal() (+8 more)

### Community 38 - "LivingGardenScene.tsx"
Cohesion: 0.19
Nodes (17): GardenDisplayTree, ISLAND_SLOTS, IslandPetSvg(), LivingGardenScene(), handleTapTree(), LivingGardenSceneProps, PET_SLOTS, VectorTree() (+9 more)

### Community 39 - "TimelineBlock"
Cohesion: 0.11
Nodes (26): handleBookCommonSlot(), handleConfirmHangout(), CommandPaletteModal, HangoutModal, VoiceReplannerModal, CommandPaletteModal(), CommandPaletteModalProps, DURATION_OPTIONS (+18 more)

### Community 41 - "manifest.json"
Cohesion: 0.18
Nodes (10): chrome_url_overrides, newtab, description, icons, 128, 16, 48, manifest_version (+2 more)

### Community 42 - "newtab.js"
Cohesion: 0.21
Nodes (11): loadTasks(), playChime(), renderTasks(), renderTimer(), savedTheme, saveTasks(), startPauseBtn, syncTimerTick() (+3 more)

### Community 43 - "ErrorBoundary"
Cohesion: 0.22
Nodes (3): react, ErrorBoundary, ErrorBoundaryState

### Community 45 - "v5.test.ts"
Cohesion: 0.14
Nodes (12): vitest, handleFinishSrsSession(), handleQuizCompleted(), AMBIENT_CHANNELS, AmbientChannelId, AmbientChannelMeta, KALIMBA_NOTES, LOFI_PIANO_CHORDS (+4 more)

### Community 46 - "RoadmapView.tsx"
Cohesion: 0.21
Nodes (12): RoadmapView, BlockModalDraft, BlockModalProps, CATEGORIES, QUICK_DURATIONS, ACCENT_KEYS, BlockCategory, Milestone (+4 more)

### Community 47 - "PathFlow (`study-timeline-app`) — Agent Skill Routing Rules"
Cohesion: 0.33
Nodes (5): 1. Codebase Exploration & Architecture → `graphify`, 2. UI / UX, Styling, Layouts & Components → `ui-ux-pro-max`, 3. Non-Trivial Features, Refactors & Bug Fixes → `superpowers`, 4. Keep Code Minimal & Avoid Bloat → `ponytail`, PathFlow (`study-timeline-app`) — Agent Skill Routing Rules

### Community 48 - "roadmapShare.ts"
Cohesion: 0.39
Nodes (7): LessonResource, decodeSharedRoadmapParam(), encodeRoadmapToShareUrl(), extractSharedRoadmapFromWindow(), fromBase64Url(), SharedRoadmapPayload, toBase64Url()

### Community 49 - "PathFlow AI — Cognitive-Science Study Studio & Life-Balance Timeline OS"
Cohesion: 0.18
Nodes (10): Environment Variables (`.env` / Vercel Dashboard), Key Engineering & Product Highlights, License, Local Development & Verification, PathFlow AI — Cognitive-Science Study Studio & Life-Balance Timeline OS, Project Structure, Security, Performance & Engineering Standards, System Architecture (+2 more)

### Community 50 - "scheduler.ts"
Cohesion: 0.11
Nodes (29): handleApplySmartImport(), handleAutoGenerateWeek(), handleConfirmTermPlan(), buildManualIntervalsByDate(), PillarRingsCardProps, RINGS, LifePillar, TermPhase (+21 more)

### Community 51 - "StudyNowModal"
Cohesion: 0.35
Nodes (11): getAllResources(), StudyNowModal(), commitLessonUpdate(), handleAddResource(), handleAttachRecommended(), handleDeleteResource(), handleGeneratePractice(), handleGenerateRecallCards() (+3 more)

### Community 52 - "vercel.json"
Cohesion: 0.25
Nodes (7): maxDuration, maxDuration, functions, api/account.ts, api/ai.ts, headers, rewrites

### Community 53 - "scripts"
Cohesion: 0.29
Nodes (7): scripts, build, dev, ext:package, mobile:sync, preview, test

### Community 54 - "StudyNowModal.tsx"
Cohesion: 0.33
Nodes (9): LibraryView, LibraryFilter, LibraryView(), escapeHtml(), exportFlashcardsCsv(), exportFlashcardsDocument(), exportPracticeExerciseDocument(), slugifyFileName() (+1 more)

### Community 56 - "Hướng dẫn Deploy PathFlow AI (Bản Online đa thiết bị — Mức 2)"
Cohesion: 0.33
Nodes (5): Bước 1: Tạo dự án Supabase (2 phút), Bước 2: Lấy Google Gemini API Key miễn phí (1 phút), Bước 3: Đưa lên GitHub & Deploy lên Vercel (2 phút), Chạy thử chế độ Cloud ngay trên máy tính (tuỳ chọn), Hướng dẫn Deploy PathFlow AI (Bản Online đa thiết bị — Mức 2)

### Community 57 - "startPointerInteraction"
Cohesion: 0.60
Nodes (4): startPointerInteraction(), cleanup(), handlePointerCancel(), handlePointerUp()

### Community 58 - "AppData"
Cohesion: 0.25
Nodes (8): AuthScreenProps, COMPACT_UTILITY_ITEMS, PRIMARY_NAV_ITEMS, Sidebar(), SidebarProps, AppData, exportAppDataToJson(), getRoadmapStats()

### Community 60 - "focusGarden.ts"
Cohesion: 0.22
Nodes (12): handleUnlockGardenItem(), DEFAULT_FREE_SPECIES, GardenUnlockState, ISLAND_PETS_CATALOG, IslandPetSpec, loadGardenUnlocks(), saveGardenUnlocks(), TREE_SPECIES_CATALOG (+4 more)

### Community 62 - "EnergyWaveChart.tsx"
Cohesion: 0.24
Nodes (6): CATEGORY_DOT_COLORS, CHRONO_LABEL, EnergyWaveChart(), EnergyWaveChartProps, getEnergyLevelAtHour(), BurnoutRadarReport

### Community 71 - "SmartImportView"
Cohesion: 0.22
Nodes (4): SmartImportView(), handleAnalyze(), handleImageFile(), handlePasteImage()

### Community 72 - "index.ts"
Cohesion: 0.22
Nodes (8): AiChatMessage, AiUsageTracker, NotificationSettings, PracticeWrittenItem, PublicProfileSettings, RewardHistoryEntry, SyncedWorkspaceExtras, UserContactInfo

### Community 73 - "calendarExport.ts"
Cohesion: 0.43
Nodes (6): RFC-5545, handleExportCalendarIcs(), escapeIcsText(), exportBlocksToIcs(), formatIcsLocalDateTime(), formatIcsUtcStamp()

### Community 74 - "auditFixes.test.ts"
Cohesion: 0.40
Nodes (5): mergeFocusPodStates(), contrastRatio(), lum(), hexToRgb(), BUILT_IN_THEMES

## Knowledge Gaps
- **1 isolated node(s):** `RFC-5545`
  These have ≤1 connection - possible missing edges or undocumented components. (Counts symbols only; 329 node(s) total have ≤1 connection when file, concept and rationale nodes are included.)
- **13 thin communities (<3 nodes) omitted from report** — run `graphify query` to explore isolated nodes.

## Suggested Questions
_Questions this graph is uniquely positioned to answer:_

- **Why does `App()` connect `App.tsx` to `createId`, `studyStudioService.ts`, `duoIsland.ts`, `themeEngine.ts`, `AdminView.tsx`, `publicProfile.ts`, `AiAdvisorView.tsx`, `date.ts`, `freeformTree.ts`, `ProfileView.tsx`, `accounts.ts`, `Roadmap`, `getTodayKey`, `UpgradeModal.tsx`, `OverviewView.tsx`, `FocusSanctuaryModal.tsx`, `FocusRoomHubView.tsx`, `RewardsView.tsx`, `AuthScreen.tsx`, `ProfileView.tsx`, `guestMode.ts`, `importService.ts`, `GuestWizardModal.tsx`, `batchCourseBuilder.ts`, `LibraryView.tsx`, `TimelineBlock`, `ErrorBoundary`, `v5.test.ts`, `RoadmapView.tsx`, `roadmapShare.ts`, `scheduler.ts`, `StudyNowModal.tsx`, `AppData`, `focusGarden.ts`, `calendarExport.ts`?**
  _High betweenness centrality (0.062) - this node is a cross-community bridge._
- **What connects `RFC-5545` to the rest of the system?**
  _1 weakly-connected nodes found - possible documentation gaps or missing edges._
- **Should `createId` be split into smaller, more focused modules?**
  _Cohesion score 0.12554112554112554 - nodes in this community are weakly interconnected._
- **Why does `createId()` connect `createId` to `studyStudioService.ts`, `App.tsx`, `date.ts`, `freeformTree.ts`, `ProfileView.tsx`, `accounts.ts`, `getTodayKey`, `UpgradeModal.tsx`, `RewardsView.tsx`, `ProfileView.tsx`, `guestMode.ts`, `importService.ts`, `batchCourseBuilder.ts`, `TimelineBlock`, `RoadmapView.tsx`, `roadmapShare.ts`, `scheduler.ts`, `StudyNowModal`, `StudyNowModal.tsx`, `focusGarden.ts`?**
  _High betweenness centrality (0.053) - this node is a cross-community bridge._
- **Should `studyStudioService.ts` be split into smaller, more focused modules?**
  _Cohesion score 0.08127721335268505 - nodes in this community are weakly interconnected._
- **Why does `react` connect `ErrorBoundary` to `studyStudioService.ts`, `App.tsx`, `duoIsland.ts`, `themeEngine.ts`, `AdminView.tsx`, `publicProfile.ts`, `AiAdvisorView.tsx`, `date.ts`, `freeformTree.ts`, `Roadmap`, `getTodayKey`, `UpgradeModal.tsx`, `package.json`, `OverviewView.tsx`, `FocusSanctuaryModal.tsx`, `FocusRoomHubView.tsx`, `RewardsView.tsx`, `AuthScreen.tsx`, `ProfileView.tsx`, `guestMode.ts`, `importService.ts`, `FreeSlotModal.tsx`, `GuestWizardModal.tsx`, `batchCourseBuilder.ts`, `LibraryView.tsx`, `LivingGardenScene.tsx`, `TimelineBlock`, `RoadmapView.tsx`, `scheduler.ts`, `StudyNowModal.tsx`, `AppData`, `EnergyWaveChart.tsx`?**
  _High betweenness centrality (0.051) - this node is a cross-community bridge._
- **Should `App.tsx` be split into smaller, more focused modules?**
  _Cohesion score 0.060109289617486336 - nodes in this community are weakly interconnected._