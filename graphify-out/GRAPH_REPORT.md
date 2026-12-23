# Graph Report - study-timeline-app  (2026-12-23)

## Corpus Check
- 164 files · ~203,460 words
- Verdict: corpus is large enough that graph structure adds value.
- Unclassified: 23 file(s) not represented in the graph (top: .xml 11, (none) 5, .properties 2)

## Summary
- 1439 nodes · 4494 edges · 80 communities (68 shown, 12 thin omitted)
- Extraction: 100% EXTRACTED · 0% INFERRED · 0% AMBIGUOUS · INFERRED: 3 edges (avg confidence: 0.92)
- Token cost: 0 input · 0 output

## Graph Freshness
- Built from commit: `f801c346`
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
- TreeCustomizerStudio.tsx
- public-profile.ts
- ProfileView
- accounts.ts
- FocusRoomHubView
- scheduler.ts
- roadmapShare.ts
- RoadmapView.tsx
- v4.test.ts
- nativeBridge.ts
- package.json
- analytics.ts
- devDependencies
- FocusSanctuaryModal.tsx
- FocusRoomHubView.tsx
- ai.ts
- RewardsView.tsx
- compilerOptions
- @supabase/supabase-js
- steps
- package-extension.mjs
- friendsService.ts
- ProfileView.tsx
- UserAccount
- importService.ts
- FreeSlotModal.tsx
- GuestWizardModal.tsx
- batchCourseBuilder.ts
- react
- LivingGardenScene.tsx
- EnergyWaveChart.tsx
- ExampleInstrumentedTest.java
- manifest.json
- newtab.js
- usePresenceAndTheme.ts
- AmbientSoundEngine
- core.test.ts
- index.ts
- PathFlow (`study-timeline-app`) — Agent Skill Routing Rules
- LegalPagesView.tsx
- useCloudWorkspaceSync.ts
- awardPoints
- StudyNowModal
- vercel.json
- scripts
- StudyNowModal.tsx
- MainActivity.java
- Hướng dẫn Deploy PathFlow AI (Bản Online đa thiết bị — Mức 2)
- startPointerInteraction
- cloudService.ts
- telemetry.ts
- PathFlow AI — Chrome Extension (New Tab Dashboard)
- OverviewView.tsx
- getTodayKey
- streakFreeze.ts
- calendarExport.ts
- TimelineBlock
- BlockModal.tsx
- UserMode
- index.ts
- redeemReward
- @capacitor/cli

## God Nodes (most connected - your core abstractions)
1. `App()` - 134 edges
2. `createId()` - 81 edges
3. `getTodayKey()` - 71 edges
4. `TimelineBlock` - 66 edges
5. `addDays()` - 64 edges
6. `UserAccount` - 52 edges
7. `react` - 52 edges
8. `Roadmap` - 47 edges
9. `lucide-react` - 43 edges
10. `FocusRoomHubView()` - 42 edges

## Surprising Connections (you probably didn't know these)
- `Cách xuất file `.aab` ký phát hành từ project Capacitor đã dựng sẵn` --references--> `canShowExternalWebCheckout()`  [INFERRED]
  docs/STORE_LAUNCH_KIT.md → src/utils/platform.ts
- `Security, Performance & Engineering Standards` --references--> `canShowExternalWebCheckout()`  [INFERRED]
  README.md → src/utils/platform.ts
- `handleConfirmHangout()` --calls--> `insertHangoutAndReschedule()`  [EXTRACTED]
  src/App.tsx → src/utils/scheduler.ts
- `handleRateSrsCard()` --calls--> `computeNextSrsState()`  [EXTRACTED]
  src/App.tsx → src/utils/srs.ts
- `PositionedBlock` --references--> `TimelineBlock`  [EXTRACTED]
  src/components/TimelineView.tsx → src/types/index.ts

## Import Cycles
- None detected.

## Communities (80 total, 12 thin omitted)

### Community 0 - "createId"
Cohesion: 0.11
Nodes (15): handleAppendAiMessages(), handleBookCommonSlot(), handleDuplicateBlockTomorrow(), handleQuickAdd(), handleCreateReward(), RoadmapView(), handleAddDraftResource(), handleSaveLesson() (+7 more)

### Community 1 - "studyStudioService.ts"
Cohesion: 0.06
Nodes (59): handleImportSharedStudyPackInWorkspace(), handleSaveNotesToKnowledgeVault(), StudioTab, StudyStudioView(), extractPdfRange(), handleCloneCommunityPack(), handleCopyShareLink(), handleDeletePack() (+51 more)

### Community 2 - "App.tsx"
Cohesion: 0.06
Nodes (44): AdminView, AiAdvisorView, App(), handleCloneSharedRoadmap(), handleConfirmHangout(), handleExportJson(), handleImportJson(), handleRateSrsCard() (+36 more)

### Community 3 - "duoIsland.ts"
Cohesion: 0.19
Nodes (27): DuoIslandPanel(), handleCopyInvite(), handleCreateIsland(), handleJoinIsland(), handleToggleDecor(), DuoIslandPanelProps, buildDuoIslandInviteUrl(), createDuoIslandLocal() (+19 more)

### Community 4 - "themeEngine.ts"
Cohesion: 0.10
Nodes (36): MASCOT_QUOTES, MascotAvatarSvg(), ThemeMascotCompanion(), CATEGORY_TABS, EMOJI_CHOICES, QUICK_CUSTOM_RECIPES, ThemeStudioModal(), handleAutoPinFrequent() (+28 more)

### Community 5 - "AdminView.tsx"
Cohesion: 0.13
Nodes (26): handleUnlockGardenItem(), AdminView(), handleAdminGrantPerks(), handleDeleteUser(), handleSaveAnnouncement(), handleToggleBan(), handleTogglePlan(), handleToggleRole() (+18 more)

### Community 6 - "publicProfile.ts"
Cohesion: 0.18
Nodes (18): AVATAR_BG, PublicProfileView(), handleCopyBioLink(), PublicProfileViewProps, CommunityRoadmapTemplate, AccentColor, buildPublicProfilePayload(), buildPublicProfileUrl() (+10 more)

### Community 7 - "AiAdvisorView.tsx"
Cohesion: 0.13
Nodes (27): AiAdvisorView(), handleGenerateRoadmap(), handleSend(), AiAdvisorViewProps, PROFESSIONAL_PROMPTS, renderFormattedLine(), STUDENT_PROMPTS, buildScienceSystemPrompt() (+19 more)

### Community 8 - "date.ts"
Cohesion: 0.21
Nodes (15): computeOverlapLayout(), matchesPillarFilter(), PILLAR_FILTERS, PillarFilterId, PositionedBlock, TimelineView(), handleAutoResolveConflict(), getStudyProtocolMeta() (+7 more)

### Community 9 - "TreeCustomizerStudio.tsx"
Cohesion: 0.07
Nodes (61): FreeformTreeCreator(), handleCanvasPlace(), handleRandomize(), FreeformTreeCreatorProps, FreeformTreeSvg(), FreeformTreeSvgProps, StickerSvg(), GUIDE_STEPS (+53 more)

### Community 10 - "public-profile.ts"
Cohesion: 0.40
Nodes (5): DEMO_PATHFLOW_PROFILE, handler(), normalizeHandle(), ReqLike, ResLike

### Community 11 - "ProfileView"
Cohesion: 0.27
Nodes (9): ProfileView(), handleAddFixed(), handleAddMonthly(), handleAddShift(), toggleHabitDay(), updateContact(), updateHabits(), updateSocial() (+1 more)

### Community 12 - "accounts.ts"
Cohesion: 0.29
Nodes (15): createCustomUserWorkspaceData(), createDefaultWorkShifts(), createDemoWorkspaceData(), adminDeleteLocalUser(), AVATAR_COLORS, ensureDefaultAccounts(), fetchLocalUsersForAdmin(), getActiveSessionAccount() (+7 more)

### Community 13 - "FocusRoomHubView"
Cohesion: 0.16
Nodes (15): FocusRoomHubView(), broadcastState(), copyLink(), handleChangeDuration(), handleResetTimer(), handleSendCheer(), handleShareNative(), handleToggleTimer() (+7 more)

### Community 14 - "scheduler.ts"
Cohesion: 0.12
Nodes (24): PillarRingsCardProps, EXAMPLE_PROMPTS, SpeechRecognitionLike, VoiceReplannerModal(), runAnalysis(), toggleVoiceMic(), VoiceReplannerModalProps, LifePillar (+16 more)

### Community 15 - "roadmapShare.ts"
Cohesion: 0.33
Nodes (8): LibraryViewProps, LessonResource, decodeSharedRoadmapParam(), encodeRoadmapToShareUrl(), extractSharedRoadmapFromWindow(), fromBase64Url(), SharedRoadmapPayload, toBase64Url()

### Community 16 - "RoadmapView.tsx"
Cohesion: 0.21
Nodes (11): ACCENT_KEYS, COMPACT_UTILITY_ITEMS, PRIMARY_NAV_ITEMS, Sidebar(), DifficultyLevel, Priority, getRoadmapStats(), ACCENT_STYLES (+3 more)

### Community 17 - "v4.test.ts"
Cohesion: 0.08
Nodes (23): 1. Thông tin chung & URL Pháp lý (Bắt buộc trên mọi Store), 2. Chrome Web Store & Microsoft Edge Add-ons ($5 / $0), 3. Google Play Store — Android ($25 1 lần trọn đời), 4. Product Hunt & Web Directories ($0 Miễn phí), 5. 3 Kịch bản Video Ngắn 30s Viral (TikTok / Reels / Threads), Checklist vượt vòng Closed Testing 12 Tester / 14 Ngày (Tài khoản cá nhân mới), Cách xuất file `.aab` ký phát hành từ project Capacitor đã dựng sẵn, Gói tải lên trực tiếp (+15 more)

### Community 18 - "nativeBridge.ts"
Cohesion: 0.13
Nodes (22): @capacitor/local-notifications, buildNativeNotificationPlan(), cancelPathFlowNativeReminders(), DEFAULT_BLOCK_REMIND_BEFORE_MINUTES, ensureNativeNotificationChannel(), formatDateKeyLocal(), isMinuteInQuietHours(), isPathFlowManagedNotificationId() (+14 more)

### Community 19 - "package.json"
Cohesion: 0.15
Nodes (13): dependencies, @capacitor/core@^9.2.0, @capacitor/local-notifications@^9.0.0, @capacitor/status-bar@^9.0.2, @google/genai@^3.9.0, lucide-react@^1.91.0, pdfjs-dist@^6.5.438, react@^19.3.1 (+5 more)

### Community 20 - "analytics.ts"
Cohesion: 0.13
Nodes (26): handleSaveBlock(), ALLOWED_TECHNICAL_METADATA_KEYS, computeCoreProductFunnelRows(), computeFunnelConversionRows(), CORE_FUNNEL_EVENTS, CORE_FUNNEL_STEPS_META, CoreFunnelEventName, CoreProductFunnelRow (+18 more)

### Community 21 - "devDependencies"
Cohesion: 0.11
Nodes (23): description, devDependencies, @capacitor/android@^9.2.0, tailwindcss@^4.3.5, @tailwindcss/vite@^4.3.5, @types/react@^19.3.3, @types/react-dom@^19.3.0, typescript@^7.0.2 (+15 more)

### Community 22 - "FocusSanctuaryModal.tsx"
Cohesion: 0.12
Nodes (27): CUSTOM_QUICK_PICKS, DURATION_PRESETS, FocusSanctuaryModal(), applyDurationMinutes(), clampMinutes(), finishFocusSession(), handleApplyCustomYoutube(), SessionChecklistItem (+19 more)

### Community 23 - "FocusRoomHubView.tsx"
Cohesion: 0.12
Nodes (30): vitest, CHEER_PRESETS, FEATURED_FOCUS_ROOMS, FeaturedRoomPreset, applyIncomingPod(), enterRoom(), handleCreateCustomRoom(), handleJoinByInput() (+22 more)

### Community 24 - "ai.ts"
Cohesion: 0.20
Nodes (15): AiRequestBody, ALLOWED_ACTIONS, ALLOWED_MODELS, CACHEABLE_ACTIONS, checkGuestIpQuota(), getHashedClientIp(), getLocalTodayKey(), getServiceSupabase() (+7 more)

### Community 25 - "RewardsView.tsx"
Cohesion: 0.14
Nodes (20): RewardsView, FocusSanctuaryModalProps, EMOJI_CHOICES, RewardsView(), RewardsViewProps, TreeCustomizerStudioProps, UpgradeModal(), RewardItem (+12 more)

### Community 26 - "compilerOptions"
Cohesion: 0.11
Nodes (17): compilerOptions, allowImportingTsExtensions, isolatedModules, jsx, lib, module, moduleDetection, moduleResolution (+9 more)

### Community 27 - "@supabase/supabase-js"
Cohesion: 0.17
Nodes (6): handler(), safeSecretEquals(), @supabase/supabase-js@^2.120.0, @vercel/node@^40.0.0, @supabase/supabase-js, @vercel/node

### Community 28 - "steps"
Cohesion: 0.12
Nodes (16): jobs, verify, name, on, pull_request, push, branches, branches (+8 more)

### Community 29 - "package-extension.mjs"
Cohesion: 0.13
Nodes (12): crc32(), CRC_TABLE, EXT_DIR, generatePathFlowPng(), ICONS_DIR, manifest, manifestPath, OUT_DIR (+4 more)

### Community 30 - "friendsService.ts"
Cohesion: 0.23
Nodes (16): FriendsModal(), handleAddFriend(), handleQuickAddPeer(), handleRemoveFriend(), FriendsModalProps, addFriendConnection(), buildFriendInviteUrl(), extractFriendInviteFromWindow() (+8 more)

### Community 31 - "ProfileView.tsx"
Cohesion: 0.21
Nodes (10): UserHabitProfile, analyzeUserCompletionHabits(), CHRONOTYPE_META, CognitiveEnergyTier, DEFAULT_HABIT_PROFILE, EnergyStudyWindow, getEffectiveHabits(), getEnergyMatchedWindowsForDifficulty() (+2 more)

### Community 32 - "UserAccount"
Cohesion: 0.16
Nodes (20): AuthScreenProps, GuestWizardModal(), handleGenerateAndEnter(), GuestWizardModalProps, QUICK_TEMPLATES, RoadmapViewProps, SidebarProps, SmartImportViewProps (+12 more)

### Community 33 - "importService.ts"
Cohesion: 0.19
Nodes (22): ImportMode, ImportScheduleScope, handleTextFileUpload(), analyzeExternalInputWithAi(), detectTermDatesFromText(), EXTERNAL_AI_PROMPT_TEMPLATE, extractUrls(), ImportIntent (+14 more)

### Community 34 - "FreeSlotModal.tsx"
Cohesion: 0.23
Nodes (12): FreeSlotModal(), handleAddDemoFriend(), handleAddFriend(), FreeSlotModalProps, AnonymousBusySchedule, CommonFreeSlot, createSampleFriendBusySchedule(), decodeAnonymousBusyCode() (+4 more)

### Community 35 - "GuestWizardModal.tsx"
Cohesion: 0.16
Nodes (11): BillingCycle, DEMO_SCENARIOS, DemoScenarioId, FAQ_ITEMS, LandingPage(), LandingPageProps, PRO_BILLING, ShowcaseTab (+3 more)

### Community 36 - "batchCourseBuilder.ts"
Cohesion: 0.33
Nodes (9): Milestone, PracticeExerciseSet, buildRoadmapFromDocuments(), cleanFileTitle(), extractHeadingsOrTopics(), extractKeySentences(), synthesizeCardsFromText(), synthesizePracticeSet() (+1 more)

### Community 37 - "react"
Cohesion: 0.08
Nodes (31): lucide-react, react, react-dom, BatchCourseModal(), handleBuild(), handleFilesSelected(), ErrorBoundary, ErrorBoundaryState (+23 more)

### Community 38 - "LivingGardenScene.tsx"
Cohesion: 0.11
Nodes (28): GardenDisplayTree, ISLAND_SLOTS, IslandPetSvg(), LivingGardenScene(), handleTapTree(), LivingGardenSceneProps, PET_SLOTS, VectorTree() (+20 more)

### Community 39 - "EnergyWaveChart.tsx"
Cohesion: 0.23
Nodes (9): CATEGORY_DOT_COLORS, CHRONO_LABEL, EnergyWaveChartProps, getEnergyLevelAtHour(), handleSendTestDigest(), Chronotype, analyzeWeeklyBurnoutRisk(), BurnoutRadarReport (+1 more)

### Community 41 - "manifest.json"
Cohesion: 0.18
Nodes (10): chrome_url_overrides, newtab, description, icons, 128, 16, 48, manifest_version (+2 more)

### Community 42 - "newtab.js"
Cohesion: 0.21
Nodes (11): loadTasks(), playChime(), renderTasks(), renderTimer(), savedTheme, saveTasks(), startPauseBtn, syncTimerTick() (+3 more)

### Community 43 - "usePresenceAndTheme.ts"
Cohesion: 0.32
Nodes (11): usePresenceAndTheme(), fetchCloudAnnouncement(), clearPendingFriendInvite(), loadLocalAnnouncement(), syncNativeStatusBar(), applyAppThemeToDocument(), getSavedActiveThemeId(), loadPinnedThemeIds() (+3 more)

### Community 44 - "AmbientSoundEngine"
Cohesion: 0.27
Nodes (4): toggleRain(), toggleMuteAll(), updateChannel(), AmbientSoundEngine

### Community 45 - "core.test.ts"
Cohesion: 0.16
Nodes (16): handleApplySmartImport(), handleAutoGenerateWeek(), handleConfirmTermPlan(), buildManualIntervalsByDate(), getWeekDates(), generateBalancedWeekSchedule(), advanceLessonCursor(), peekNextLesson() (+8 more)

### Community 46 - "index.ts"
Cohesion: 0.16
Nodes (14): handleAiUsed(), handleCreateRoadmap(), handleSaveStudyPackToRoadmap(), PlanTier, ProPlanCode, FREE_DAILY_AI_LIMIT, FREE_MAX_ROADMAPS, incrementLocalAiUsage() (+6 more)

### Community 47 - "PathFlow (`study-timeline-app`) — Agent Skill Routing Rules"
Cohesion: 0.33
Nodes (5): 1. Codebase Exploration & Architecture → `graphify`, 2. UI / UX, Styling, Layouts & Components → `ui-ux-pro-max`, 3. Non-Trivial Features, Refactors & Bug Fixes → `superpowers`, 4. Keep Code Minimal & Avoid Bloat → `ponytail`, PathFlow (`study-timeline-app`) — Agent Skill Routing Rules

### Community 48 - "LegalPagesView.tsx"
Cohesion: 0.31
Nodes (5): LegalPagesView(), LegalPagesViewProps, APP_CONFIG, sanitizeAppUrl(), LegalPageSlug

### Community 49 - "useCloudWorkspaceSync.ts"
Cohesion: 0.13
Nodes (18): handleAuthenticated(), handleClonePublicRoadmap(), handleDeleteCurrentAccount(), handleLogout(), handleUpdateAccount(), navigatePublicProfile(), SyncStatus, useCloudWorkspaceSync() (+10 more)

### Community 50 - "awardPoints"
Cohesion: 0.29
Nodes (7): handleFinishSrsSession(), handleFocusSessionCompleted(), handleQuizCompleted(), handleToggleBlockComplete(), handleToggleLessonComplete(), awardPoints(), calculateBlockPoints()

### Community 51 - "StudyNowModal"
Cohesion: 0.18
Nodes (19): getAllResources(), StudyNowModal(), commitLessonUpdate(), handleAddResource(), handleAttachRecommended(), handleDeleteResource(), handleGeneratePractice(), handleGenerateRecallCards() (+11 more)

### Community 52 - "vercel.json"
Cohesion: 0.25
Nodes (7): maxDuration, maxDuration, functions, api/account.ts, api/ai.ts, headers, rewrites

### Community 53 - "scripts"
Cohesion: 0.29
Nodes (7): scripts, build, dev, ext:package, mobile:sync, preview, test

### Community 54 - "StudyNowModal.tsx"
Cohesion: 0.29
Nodes (11): IndexedLibraryItem, LibraryFilter, LibraryView(), ActiveRecallCard, DueFlashcardItem, escapeHtml(), exportFlashcardsCsv(), exportFlashcardsDocument() (+3 more)

### Community 56 - "Hướng dẫn Deploy PathFlow AI (Bản Online đa thiết bị — Mức 2)"
Cohesion: 0.33
Nodes (5): Bước 1: Tạo dự án Supabase (2 phút), Bước 2: Lấy Google Gemini API Key miễn phí (1 phút), Bước 3: Đưa lên GitHub & Deploy lên Vercel (2 phút), Chạy thử chế độ Cloud ngay trên máy tính (tuỳ chọn), Hướng dẫn Deploy PathFlow AI (Bản Online đa thiết bị — Mức 2)

### Community 57 - "startPointerInteraction"
Cohesion: 0.60
Nodes (4): startPointerInteraction(), cleanup(), handlePointerCancel(), handlePointerUp()

### Community 58 - "cloudService.ts"
Cohesion: 0.14
Nodes (27): AuthScreen(), handleForgotPassword(), handleGoogleLogin(), handleLogin(), handleQuickEnter(), handleRegister(), GoogleLogoMark(), PROFESSION_GROUPS (+19 more)

### Community 60 - "telemetry.ts"
Cohesion: 0.40
Nodes (5): ALLOWED_EVENTS, ALLOWED_META_KEYS, CORE_FUNNEL_EVENTS, handler(), sanitizeServerMetadata()

### Community 62 - "OverviewView.tsx"
Cohesion: 0.12
Nodes (27): EnergyWaveChart(), LiveNowBanner(), OverviewView(), PillarRingsCard(), RINGS, getNearestExamCountdown(), formatDurationVi(), formatMinutesToTime() (+19 more)

### Community 71 - "getTodayKey"
Cohesion: 0.11
Nodes (22): handleExportCalendarIcs(), SmartImportView(), handleAnalyze(), handleImageFile(), handlePasteImage(), handleScheduleExamBlocks(), TermPlannerModal(), handleSubmit() (+14 more)

### Community 72 - "streakFreeze.ts"
Cohesion: 0.20
Nodes (20): handleAddCustomReward(), handleDeleteReward(), claimFocusSessionOnce(), clearActiveFocusSession(), createFocusSessionId(), findNextUpBlock(), isFocusSessionClaimed(), PersistedFocusSession (+12 more)

### Community 73 - "calendarExport.ts"
Cohesion: 0.53
Nodes (5): RFC-5545, escapeIcsText(), exportBlocksToIcs(), formatIcsLocalDateTime(), formatIcsUtcStamp()

### Community 74 - "TimelineBlock"
Cohesion: 0.15
Nodes (19): BatchCourseModalProps, CommandPaletteModal(), CommandPaletteModalProps, FocusRoomHubViewProps, LiveNowBannerProps, OverviewViewProps, ProfileViewProps, TimelineViewProps (+11 more)

### Community 75 - "BlockModal.tsx"
Cohesion: 0.24
Nodes (8): BlockModal(), handleSubmit(), BlockModalDraft, BlockModalProps, CATEGORIES, QUICK_DURATIONS, BlockCategory, buildGoogleCalendarEventUrl()

### Community 76 - "UserMode"
Cohesion: 0.47
Nodes (6): NewUserOnboardingConfig, CloudRegisterPayload, FocusStyle, UserMode, RegisterPayload, GuestWizardInput

### Community 77 - "index.ts"
Cohesion: 0.15
Nodes (15): AVATAR_COLORS, normalizeExternalUrl(), AiChatMessage, AiUsageTracker, FixedWeeklyEvent, FlashcardSrsState, MonthlyRecurringEvent, NotificationSettings (+7 more)

### Community 78 - "redeemReward"
Cohesion: 0.50
Nodes (4): findNextAvailableSlot(), handleRedeemReward(), handleScheduleLesson(), redeemReward()

### Community 79 - "@capacitor/cli"
Cohesion: 0.50
Nodes (3): config, @capacitor/cli@^9.2.0, @capacitor/cli

## Knowledge Gaps
- **1 isolated node(s):** `RFC-5545`
  These have ≤1 connection - possible missing edges or undocumented components. (Counts symbols only; 351 node(s) total have ≤1 connection when file, concept and rationale nodes are included.)
- **12 thin communities (<3 nodes) omitted from report** — run `graphify query` to explore isolated nodes.

## Suggested Questions
_Questions this graph is uniquely positioned to answer:_

- **Why does `App()` connect `App.tsx` to `createId`, `studyStudioService.ts`, `duoIsland.ts`, `AdminView.tsx`, `publicProfile.ts`, `TreeCustomizerStudio.tsx`, `accounts.ts`, `roadmapShare.ts`, `RoadmapView.tsx`, `analytics.ts`, `FocusRoomHubView.tsx`, `RewardsView.tsx`, `UserAccount`, `GuestWizardModal.tsx`, `react`, `LivingGardenScene.tsx`, `usePresenceAndTheme.ts`, `core.test.ts`, `index.ts`, `useCloudWorkspaceSync.ts`, `awardPoints`, `cloudService.ts`, `OverviewView.tsx`, `getTodayKey`, `streakFreeze.ts`, `BlockModal.tsx`, `redeemReward`?**
  _High betweenness centrality (0.054) - this node is a cross-community bridge._
- **What connects `RFC-5545` to the rest of the system?**
  _1 weakly-connected nodes found - possible documentation gaps or missing edges._
- **Should `createId` be split into smaller, more focused modules?**
  _Cohesion score 0.10666666666666667 - nodes in this community are weakly interconnected._
- **Why does `react` connect `react` to `studyStudioService.ts`, `App.tsx`, `duoIsland.ts`, `themeEngine.ts`, `AdminView.tsx`, `publicProfile.ts`, `AiAdvisorView.tsx`, `date.ts`, `TreeCustomizerStudio.tsx`, `scheduler.ts`, `RoadmapView.tsx`, `package.json`, `devDependencies`, `FocusSanctuaryModal.tsx`, `FocusRoomHubView.tsx`, `RewardsView.tsx`, `friendsService.ts`, `UserAccount`, `importService.ts`, `FreeSlotModal.tsx`, `GuestWizardModal.tsx`, `LivingGardenScene.tsx`, `EnergyWaveChart.tsx`, `usePresenceAndTheme.ts`, `LegalPagesView.tsx`, `useCloudWorkspaceSync.ts`, `StudyNowModal`, `StudyNowModal.tsx`, `cloudService.ts`, `OverviewView.tsx`, `TimelineBlock`, `BlockModal.tsx`, `index.ts`?**
  _High betweenness centrality (0.054) - this node is a cross-community bridge._
- **Should `studyStudioService.ts` be split into smaller, more focused modules?**
  _Cohesion score 0.05974124809741248 - nodes in this community are weakly interconnected._
- **Why does `createId()` connect `createId` to `studyStudioService.ts`, `App.tsx`, `AdminView.tsx`, `AiAdvisorView.tsx`, `date.ts`, `TreeCustomizerStudio.tsx`, `ProfileView`, `accounts.ts`, `scheduler.ts`, `roadmapShare.ts`, `RoadmapView.tsx`, `RewardsView.tsx`, `UserAccount`, `importService.ts`, `batchCourseBuilder.ts`, `react`, `core.test.ts`, `index.ts`, `awardPoints`, `StudyNowModal`, `StudyNowModal.tsx`, `getTodayKey`, `streakFreeze.ts`, `TimelineBlock`, `BlockModal.tsx`, `index.ts`, `redeemReward`?**
  _High betweenness centrality (0.047) - this node is a cross-community bridge._
- **Should `App.tsx` be split into smaller, more focused modules?**
  _Cohesion score 0.056107539450613676 - nodes in this community are weakly interconnected._