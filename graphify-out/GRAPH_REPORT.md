# Graph Report - study-timeline-app  (2026-12-23)

## Corpus Check
- 142 files · ~177,695 words
- Verdict: corpus is large enough that graph structure adds value.
- Unclassified: 23 file(s) not represented in the graph (top: .xml 11, (none) 5, .properties 2)

## Summary
- 1251 nodes · 3771 edges · 71 communities (57 shown, 14 thin omitted)
- Extraction: 100% EXTRACTED · 0% INFERRED · 0% AMBIGUOUS · INFERRED: 3 edges (avg confidence: 0.92)
- Token cost: 0 input · 0 output

## Graph Freshness
- Built from commit: `c587170d`
- Run `git rev-parse HEAD` and compare to check if the graph is stale.
- Run `graphify update .` after code changes (no API cost).

## Community Hubs (Navigation)
- createId
- studyStudioService.ts
- App.tsx
- FocusRoomHubView
- themeEngine.ts
- AdminView.tsx
- AiAdvisorView.tsx
- formatShortDateVi
- date.ts
- TreeCustomizerStudio.tsx
- v5.test.ts
- ProfileView.tsx
- accounts.ts
- TimelineBlock
- RewardsView.tsx
- UserAccount
- getTodayKey
- v4.test.ts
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
- AuthScreen.tsx
- generateBalancedWeekSchedule
- guestMode.ts
- StudyNowModal.tsx
- FreeSlotModal.tsx
- GuestWizardModal.tsx
- batchCourseBuilder.ts
- LibraryView.tsx
- RoadmapView.tsx
- VoiceReplannerModal.tsx
- ExampleInstrumentedTest.java
- manifest.json
- newtab.js
- ErrorBoundary
- AmbientSoundEngine
- SmartImportView
- planLimits.ts
- PathFlow (`study-timeline-app`) — Agent Skill Routing Rules
- roadmapShare.ts
- cloudService.ts
- scheduler.ts
- StudyNowModal
- vercel.json
- scripts
- StudyNowModal.tsx
- MainActivity.java
- Hướng dẫn Deploy PathFlow AI (Bản Online đa thiết bị — Mức 2)
- startPointerInteraction
- useCloudWorkspaceSync.ts
- unlockGardenSpecies
- PathFlow AI — Chrome Extension (New Tab Dashboard)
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
9. `FocusRoomHubView()` - 41 edges
10. `lucide-react` - 39 edges

## Surprising Connections (you probably didn't know these)
- `Cách xuất file `.aab` ký phát hành từ project Capacitor đã dựng sẵn` --references--> `canShowExternalWebCheckout()`  [INFERRED]
  docs/STORE_LAUNCH_KIT.md → src/utils/platform.ts
- `Security, Performance & Engineering Standards` --references--> `canShowExternalWebCheckout()`  [INFERRED]
  README.md → src/utils/platform.ts
- `handleRateSrsCard()` --calls--> `computeNextSrsState()`  [EXTRACTED]
  src/App.tsx → src/utils/srs.ts
- `BlockModalProps` --references--> `TimelineBlock`  [EXTRACTED]
  src/components/BlockModal.tsx → src/types/index.ts
- `LiveNowBannerProps` --references--> `TimelineBlock`  [EXTRACTED]
  src/components/LiveNowBanner.tsx → src/types/index.ts

## Import Cycles
- None detected.

## Communities (71 total, 14 thin omitted)

### Community 0 - "createId"
Cohesion: 0.12
Nodes (14): handleAppendAiMessages(), handleBookCommonSlot(), handleDuplicateBlockTomorrow(), handleQuickAdd(), RoadmapView(), handleAddDraftResource(), handleSaveLesson(), handleSaveMilestone() (+6 more)

### Community 1 - "studyStudioService.ts"
Cohesion: 0.09
Nodes (42): handleImportSharedStudyPackInWorkspace(), handleSaveNotesToKnowledgeVault(), StudioTab, StudyStudioView(), handleCloneCommunityPack(), handleCopyShareLink(), handleDeletePack(), handleGeneratePack() (+34 more)

### Community 2 - "App.tsx"
Cohesion: 0.07
Nodes (32): App(), findNextAvailableSlot(), handleAddCustomReward(), handleCloneSharedRoadmap(), handleCreateRoadmap(), handleDeleteReward(), handleExportJson(), handleImportJson() (+24 more)

### Community 3 - "FocusRoomHubView"
Cohesion: 0.18
Nodes (15): FocusRoomHubView(), applyIncomingPod(), broadcastState(), copyLink(), handleChangeDuration(), handleResetTimer(), handleSendCheer(), handleShareNative() (+7 more)

### Community 4 - "themeEngine.ts"
Cohesion: 0.06
Nodes (64): FriendsModal, ThemeStudioModal, FocusRoomHubViewProps, FriendsModal(), handleAddFriend(), handleQuickAddPeer(), handleRemoveFriend(), FriendsModalProps (+56 more)

### Community 5 - "AdminView.tsx"
Cohesion: 0.14
Nodes (25): AdminView, AdminView(), handleDeleteUser(), handleSaveAnnouncement(), handleToggleBan(), handleTogglePlan(), handleToggleRole(), AdminViewProps (+17 more)

### Community 6 - "AiAdvisorView.tsx"
Cohesion: 0.19
Nodes (13): AiAdvisorView, AiAdvisorViewProps, PROFESSIONAL_PROMPTS, renderFormattedLine(), STUDENT_PROMPTS, ACTIVE_RECALL_CHECKLIST, SCIENCE_METHODS, ScienceMethod (+5 more)

### Community 7 - "formatShortDateVi"
Cohesion: 0.47
Nodes (7): WeeklyWrappedModal(), handleDownloadStoryPng(), getStudyProtocolMeta(), buildContextSummary(), formatDurationVi(), formatShortDateVi(), calculatePillarBreakdown()

### Community 8 - "date.ts"
Cohesion: 0.17
Nodes (22): TermPlannerModal(), handleSubmit(), computeOverlapLayout(), matchesPillarFilter(), PILLAR_FILTERS, PillarFilterId, TimelineView(), handleAutoResolveConflict() (+14 more)

### Community 9 - "TreeCustomizerStudio.tsx"
Cohesion: 0.05
Nodes (77): FocusSanctuaryModalProps, FreeformTreeCreator(), handleCanvasPlace(), handleRandomize(), FreeformTreeCreatorProps, FreeformTreeSvg(), FreeformTreeSvgProps, StickerSvg() (+69 more)

### Community 10 - "v5.test.ts"
Cohesion: 0.12
Nodes (16): vitest@^5.1.2, vitest, handleFinishSrsSession(), handleFocusSessionCompleted(), handleQuizCompleted(), handleToggleBlockComplete(), handleToggleLessonComplete(), AMBIENT_CHANNELS (+8 more)

### Community 11 - "ProfileView.tsx"
Cohesion: 0.15
Nodes (15): BlockModal(), handleSubmit(), normalizeExternalUrl(), ProfileView(), handleAddFixed(), handleAddMonthly(), handleAddShift(), handleSendTestDigest() (+7 more)

### Community 12 - "accounts.ts"
Cohesion: 0.16
Nodes (26): handleLogout(), handleUpdateAccount(), createCustomUserWorkspaceData(), createDefaultWorkShifts(), createDemoWorkspaceData(), NewUserOnboardingConfig, CloudRegisterPayload, FocusStyle (+18 more)

### Community 13 - "TimelineBlock"
Cohesion: 0.31
Nodes (7): CommandPaletteModal, CommandPaletteModal(), CommandPaletteModalProps, NavTab, capitalizeFirst(), inferCategory(), parseNaturalQuickTask()

### Community 14 - "RewardsView.tsx"
Cohesion: 0.23
Nodes (11): RewardsView, EMOJI_CHOICES, RewardsViewProps, RewardItem, UserRewardsState, ISLAND_PETS_CATALOG, IslandPetId, TREE_SPECIES_CATALOG (+3 more)

### Community 15 - "UserAccount"
Cohesion: 0.19
Nodes (19): AuthScreenProps, GuestWizardModalProps, OverviewViewProps, ProfileViewProps, RoadmapViewProps, COMPACT_UTILITY_ITEMS, PRIMARY_NAV_ITEMS, Sidebar() (+11 more)

### Community 16 - "getTodayKey"
Cohesion: 0.19
Nodes (22): ImportMode, ImportScheduleScope, handleTextFileUpload(), analyzeExternalInputWithAi(), detectTermDatesFromText(), EXTERNAL_AI_PROMPT_TEMPLATE, extractUrls(), extractYouTubeEmbedUrl() (+14 more)

### Community 17 - "v4.test.ts"
Cohesion: 0.06
Nodes (37): 1. Thông tin chung & URL Pháp lý (Bắt buộc trên mọi Store), 2. Chrome Web Store & Microsoft Edge Add-ons ($5 / $0), 3. Google Play Store — Android ($25 1 lần trọn đời), 4. Product Hunt & Web Directories ($0 Miễn phí), 5. 3 Kịch bản Video Ngắn 30s Viral (TikTok / Reels / Threads), Checklist vượt vòng Closed Testing 12 Tester / 14 Ngày (Tài khoản cá nhân mới), Cách xuất file `.aab` ký phát hành từ project Capacitor đã dựng sẵn, Gói tải lên trực tiếp (+29 more)

### Community 18 - "index.ts"
Cohesion: 0.10
Nodes (24): AVATAR_COLORS, TermPlannerModalProps, UpgradeModalProps, AiChatMessage, AiUsageTracker, DemoPaymentOrder, FixedWeeklyEvent, MonthlyRecurringEvent (+16 more)

### Community 19 - "package.json"
Cohesion: 0.15
Nodes (13): dependencies, @capacitor/core@^9.2.0, @capacitor/local-notifications@^9.0.0, @capacitor/status-bar@^9.0.2, lucide-react@^1.91.0, pdfjs-dist@^6.5.438, react@^19.3.1, react-dom@^19.3.1 (+5 more)

### Community 20 - "OverviewView.tsx"
Cohesion: 0.10
Nodes (24): lucide-react, react, CATEGORY_DOT_COLORS, CHRONO_LABEL, EnergyWaveChart(), EnergyWaveChartProps, getEnergyLevelAtHour(), ErrorBoundaryState (+16 more)

### Community 21 - "devDependencies"
Cohesion: 0.10
Nodes (25): config, description, devDependencies, @capacitor/android@^9.2.0, @capacitor/cli@^9.2.0, tailwindcss@^4.3.5, @tailwindcss/vite@^4.3.5, @types/react@^19.3.3 (+17 more)

### Community 22 - "FocusSanctuaryModal.tsx"
Cohesion: 0.13
Nodes (24): FocusSanctuaryModal, CUSTOM_QUICK_PICKS, DURATION_PRESETS, FocusSanctuaryModal(), applyDurationMinutes(), clampMinutes(), finishFocusSession(), handleApplyCustomYoutube() (+16 more)

### Community 23 - "focusPod.ts"
Cohesion: 0.13
Nodes (27): FocusRoomHubView, CHEER_PRESETS, FEATURED_FOCUS_ROOMS, FeaturedRoomPreset, enterRoom(), handleCreateCustomRoom(), handleJoinByInput(), RoomTodoItem (+19 more)

### Community 24 - "ai.ts"
Cohesion: 0.20
Nodes (15): AiRequestBody, ALLOWED_ACTIONS, ALLOWED_MODELS, CACHEABLE_ACTIONS, checkGuestIpQuota(), getHashedClientIp(), getLocalTodayKey(), getServiceSupabase() (+7 more)

### Community 25 - "UpgradeModal.tsx"
Cohesion: 0.15
Nodes (16): Modal(), ModalProps, RewardsView(), handleCreateReward(), DEMO_ORDERS_STORAGE_KEY, loadDemoOrders(), UpgradeModal(), handleSimulateSandboxPayment() (+8 more)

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
Cohesion: 0.15
Nodes (20): AuthScreen(), handleForgotPassword(), handleGoogleLogin(), handleLogin(), handleQuickEnter(), handleRegister(), GoogleLogoMark(), PROFESSION_GROUPS (+12 more)

### Community 31 - "generateBalancedWeekSchedule"
Cohesion: 0.22
Nodes (13): handleApplySmartImport(), handleAutoGenerateWeek(), handleConfirmTermPlan(), buildManualIntervalsByDate(), getWeekDates(), sortTimelineBlocks(), DEFAULT_REWARD_CATALOG, generateBalancedWeekSchedule() (+5 more)

### Community 32 - "guestMode.ts"
Cohesion: 0.17
Nodes (19): handleAuthenticated(), GuestWizardModal, GuestWizardModal(), handleGenerateAndEnter(), QUICK_TEMPLATES, COMMUNITY_ROADMAP_TEMPLATES, instantiateCommunityTemplate(), Chronotype (+11 more)

### Community 33 - "StudyNowModal.tsx"
Cohesion: 0.13
Nodes (25): @google/genai@^3.9.0, @google/genai, AiAdvisorView(), handleGenerateRoadmap(), handleSend(), handleRecommendResources(), buildScienceSystemPrompt(), askAiCoach() (+17 more)

### Community 34 - "FreeSlotModal.tsx"
Cohesion: 0.23
Nodes (12): FreeSlotModal, FreeSlotModal(), handleAddDemoFriend(), handleAddFriend(), AnonymousBusySchedule, CommonFreeSlot, createSampleFriendBusySchedule(), decodeAnonymousBusyCode() (+4 more)

### Community 35 - "GuestWizardModal.tsx"
Cohesion: 0.17
Nodes (10): LandingPage, BillingCycle, DEMO_SCENARIOS, DemoScenarioId, FAQ_ITEMS, LandingPage(), LandingPageProps, PRO_BILLING (+2 more)

### Community 36 - "batchCourseBuilder.ts"
Cohesion: 0.16
Nodes (16): BatchCourseModal, BatchCourseModal(), handleBuild(), handleFilesSelected(), BatchCourseModalProps, handleUploadFile(), Milestone, PracticeExerciseSet (+8 more)

### Community 37 - "LibraryView.tsx"
Cohesion: 0.20
Nodes (13): IndexedLibraryItem, LibraryFilter, SrsReviewModal(), SrsReviewModalProps, ActiveRecallCard, FlashcardSrsState, analyzeWeeklyBurnoutRisk(), computeNextSrsState() (+5 more)

### Community 38 - "RoadmapView.tsx"
Cohesion: 0.18
Nodes (14): RoadmapView, BlockModalDraft, BlockModalProps, CATEGORIES, QUICK_DURATIONS, ACCENT_KEYS, BlockCategory, DifficultyLevel (+6 more)

### Community 39 - "VoiceReplannerModal.tsx"
Cohesion: 0.22
Nodes (11): VoiceReplannerModal, EXAMPLE_PROMPTS, SpeechRecognitionLike, VoiceReplannerModal(), runAnalysis(), toggleVoiceMic(), VoiceReplannerModalProps, findFreeSlotOnDay() (+3 more)

### Community 41 - "manifest.json"
Cohesion: 0.18
Nodes (10): chrome_url_overrides, newtab, description, icons, 128, 16, 48, manifest_version (+2 more)

### Community 42 - "newtab.js"
Cohesion: 0.21
Nodes (11): loadTasks(), playChime(), renderTasks(), renderTimer(), savedTheme, saveTasks(), startPauseBtn, syncTimerTick() (+3 more)

### Community 45 - "SmartImportView"
Cohesion: 0.22
Nodes (4): SmartImportView(), handleAnalyze(), handleImageFile(), handlePasteImage()

### Community 46 - "planLimits.ts"
Cohesion: 0.24
Nodes (10): handleAiUsed(), PlanTier, ProPlanCode, FREE_DAILY_AI_LIMIT, FREE_MAX_ROADMAPS, incrementLocalAiUsage(), isAccountPro(), isAdminOrTesterAccount() (+2 more)

### Community 47 - "PathFlow (`study-timeline-app`) — Agent Skill Routing Rules"
Cohesion: 0.33
Nodes (5): 1. Codebase Exploration & Architecture → `graphify`, 2. UI / UX, Styling, Layouts & Components → `ui-ux-pro-max`, 3. Non-Trivial Features, Refactors & Bug Fixes → `superpowers`, 4. Keep Code Minimal & Avoid Bloat → `ponytail`, PathFlow (`study-timeline-app`) — Agent Skill Routing Rules

### Community 48 - "roadmapShare.ts"
Cohesion: 0.31
Nodes (9): LibraryViewProps, AccentColor, LessonResource, decodeSharedRoadmapParam(), encodeRoadmapToShareUrl(), extractSharedRoadmapFromWindow(), fromBase64Url(), SharedRoadmapPayload (+1 more)

### Community 49 - "cloudService.ts"
Cohesion: 0.21
Nodes (13): loadUsers(), fetchActiveCloudSession(), fetchAllCloudUsersForAdmin(), hydrateSyncedExtrasToLocal(), hydrateWorkspaceData(), mapCloudAccount(), normalizeAvatarColor(), signOutCloudAccount() (+5 more)

### Community 50 - "scheduler.ts"
Cohesion: 0.13
Nodes (22): handleConfirmHangout(), HangoutModal, FreeSlotModalProps, DURATION_OPTIONS, HANGOUT_PRESETS, HangoutModal(), HangoutModalProps, PositionedBlock (+14 more)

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
Cohesion: 0.36
Nodes (8): StudyNowModal, LibraryView(), escapeHtml(), exportFlashcardsCsv(), exportFlashcardsDocument(), exportPracticeExerciseDocument(), slugifyFileName(), triggerDownload()

### Community 56 - "Hướng dẫn Deploy PathFlow AI (Bản Online đa thiết bị — Mức 2)"
Cohesion: 0.33
Nodes (5): Bước 1: Tạo dự án Supabase (2 phút), Bước 2: Lấy Google Gemini API Key miễn phí (1 phút), Bước 3: Đưa lên GitHub & Deploy lên Vercel (2 phút), Chạy thử chế độ Cloud ngay trên máy tính (tuỳ chọn), Hướng dẫn Deploy PathFlow AI (Bản Online đa thiết bị — Mức 2)

### Community 57 - "startPointerInteraction"
Cohesion: 0.60
Nodes (4): startPointerInteraction(), cleanup(), handlePointerCancel(), handlePointerUp()

### Community 58 - "useCloudWorkspaceSync.ts"
Cohesion: 0.28
Nodes (8): handleDeleteCurrentAccount(), SyncStatus, useCloudWorkspaceSync(), collectLocalExtrasForCloud(), deleteCurrentCloudAccount(), saveCloudWorkspace(), shouldUseCloudSync(), isGuestAccount()

### Community 60 - "unlockGardenSpecies"
Cohesion: 0.43
Nodes (7): handleUnlockGardenItem(), handleAdminGrantPerks(), adminGrantCloudUserPerks(), loadGardenUnlocks(), saveGardenUnlocks(), unlockGardenSpecies(), unlockIslandPet()

### Community 71 - "calendarExport.ts"
Cohesion: 0.43
Nodes (6): RFC-5545, handleExportCalendarIcs(), escapeIcsText(), exportBlocksToIcs(), formatIcsLocalDateTime(), formatIcsUtcStamp()

## Knowledge Gaps
- **1 isolated node(s):** `RFC-5545`
  These have ≤1 connection - possible missing edges or undocumented components. (Counts symbols only; 315 node(s) total have ≤1 connection when file, concept and rationale nodes are included.)
- **14 thin communities (<3 nodes) omitted from report** — run `graphify query` to explore isolated nodes.

## Suggested Questions
_Questions this graph is uniquely positioned to answer:_

- **Why does `App()` connect `App.tsx` to `createId`, `studyStudioService.ts`, `themeEngine.ts`, `AdminView.tsx`, `AiAdvisorView.tsx`, `TreeCustomizerStudio.tsx`, `v5.test.ts`, `ProfileView.tsx`, `accounts.ts`, `TimelineBlock`, `RewardsView.tsx`, `UserAccount`, `v4.test.ts`, `OverviewView.tsx`, `FocusSanctuaryModal.tsx`, `focusPod.ts`, `UpgradeModal.tsx`, `AuthScreen.tsx`, `generateBalancedWeekSchedule`, `guestMode.ts`, `FreeSlotModal.tsx`, `GuestWizardModal.tsx`, `batchCourseBuilder.ts`, `RoadmapView.tsx`, `VoiceReplannerModal.tsx`, `planLimits.ts`, `roadmapShare.ts`, `cloudService.ts`, `scheduler.ts`, `StudyNowModal.tsx`, `useCloudWorkspaceSync.ts`, `unlockGardenSpecies`, `calendarExport.ts`?**
  _High betweenness centrality (0.060) - this node is a cross-community bridge._
- **What connects `RFC-5545` to the rest of the system?**
  _1 weakly-connected nodes found - possible documentation gaps or missing edges._
- **Should `createId` be split into smaller, more focused modules?**
  _Cohesion score 0.11594202898550725 - nodes in this community are weakly interconnected._
- **Why does `react` connect `OverviewView.tsx` to `studyStudioService.ts`, `App.tsx`, `themeEngine.ts`, `AdminView.tsx`, `AiAdvisorView.tsx`, `formatShortDateVi`, `date.ts`, `TreeCustomizerStudio.tsx`, `TimelineBlock`, `RewardsView.tsx`, `UserAccount`, `getTodayKey`, `v4.test.ts`, `index.ts`, `package.json`, `devDependencies`, `FocusSanctuaryModal.tsx`, `focusPod.ts`, `UpgradeModal.tsx`, `AuthScreen.tsx`, `guestMode.ts`, `FreeSlotModal.tsx`, `GuestWizardModal.tsx`, `batchCourseBuilder.ts`, `LibraryView.tsx`, `RoadmapView.tsx`, `VoiceReplannerModal.tsx`, `scheduler.ts`, `StudyNowModal.tsx`, `useCloudWorkspaceSync.ts`?**
  _High betweenness centrality (0.055) - this node is a cross-community bridge._
- **Should `studyStudioService.ts` be split into smaller, more focused modules?**
  _Cohesion score 0.09268707482993198 - nodes in this community are weakly interconnected._
- **Why does `createId()` connect `createId` to `studyStudioService.ts`, `App.tsx`, `date.ts`, `TreeCustomizerStudio.tsx`, `v5.test.ts`, `ProfileView.tsx`, `accounts.ts`, `TimelineBlock`, `RewardsView.tsx`, `getTodayKey`, `index.ts`, `UpgradeModal.tsx`, `generateBalancedWeekSchedule`, `guestMode.ts`, `StudyNowModal.tsx`, `batchCourseBuilder.ts`, `LibraryView.tsx`, `RoadmapView.tsx`, `VoiceReplannerModal.tsx`, `roadmapShare.ts`, `scheduler.ts`, `StudyNowModal`, `StudyNowModal.tsx`, `unlockGardenSpecies`?**
  _High betweenness centrality (0.048) - this node is a cross-community bridge._
- **Should `App.tsx` be split into smaller, more focused modules?**
  _Cohesion score 0.07030527289546716 - nodes in this community are weakly interconnected._