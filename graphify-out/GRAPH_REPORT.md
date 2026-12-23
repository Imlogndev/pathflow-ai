# Graph Report - study-timeline-app  (2026-12-23)

## Corpus Check
- 157 files · ~192,732 words
- Verdict: corpus is large enough that graph structure adds value.
- Unclassified: 23 file(s) not represented in the graph (top: .xml 11, (none) 5, .properties 2)

## Summary
- 1365 nodes · 4246 edges · 80 communities (67 shown, 13 thin omitted)
- Extraction: 100% EXTRACTED · 0% INFERRED · 0% AMBIGUOUS · INFERRED: 3 edges (avg confidence: 0.92)
- Token cost: 0 input · 0 output

## Graph Freshness
- Built from commit: `c6fa2cf6`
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
- ProfileView
- accounts.ts
- FocusRoomHubView
- scheduler.ts
- RoadmapView.tsx
- getTodayKey
- v4.test.ts
- UpgradeModal.tsx
- package.json
- smartReplan.ts
- devDependencies
- FocusSanctuaryModal.tsx
- FocusRoomHubView.tsx
- ai.ts
- RewardsView.tsx
- compilerOptions
- @supabase/supabase-js
- steps
- package-extension.mjs
- cloudService.ts
- ProfileView.tsx
- guestMode.ts
- importService.ts
- FreeSlotModal.tsx
- GuestWizardModal.tsx
- batchCourseBuilder.ts
- react
- LivingGardenScene.tsx
- TreeCustomizerStudio.tsx
- ExampleInstrumentedTest.java
- manifest.json
- newtab.js
- FocusRoomHubView.tsx
- AmbientSoundEngine
- auditFixes.test.ts
- index.ts
- PathFlow (`study-timeline-app`) — Agent Skill Routing Rules
- LegalPagesView.tsx
- referral.ts
- TimelineBlock
- StudyNowModal
- vercel.json
- scripts
- StudyNowModal.tsx
- MainActivity.java
- Hướng dẫn Deploy PathFlow AI (Bản Online đa thiết bị — Mức 2)
- startPointerInteraction
- AuthScreen.tsx
- focusGarden.ts
- PathFlow AI — Chrome Extension (New Tab Dashboard)
- getTodayKey
- SmartImportView
- getWeekDates
- calendarExport.ts
- UserAccount
- BlockModal.tsx
- TreeCustomizerStudio
- formatShortDateVi
- FreeformTreeSvg
- @capacitor/cli

## God Nodes (most connected - your core abstractions)
1. `App()` - 130 edges
2. `createId()` - 81 edges
3. `getTodayKey()` - 69 edges
4. `TimelineBlock` - 61 edges
5. `addDays()` - 61 edges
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
- `handleConfirmHangout()` --calls--> `insertHangoutAndReschedule()`  [EXTRACTED]
  src/App.tsx → src/utils/scheduler.ts
- `handleRateSrsCard()` --calls--> `computeNextSrsState()`  [EXTRACTED]
  src/App.tsx → src/utils/srs.ts
- `handleApplyCustomYoutube()` --calls--> `extractYouTubeVideoId()`  [EXTRACTED]
  src/components/FocusSanctuaryModal.tsx → src/utils/focusSanctuaryRules.ts

## Import Cycles
- None detected.

## Communities (80 total, 13 thin omitted)

### Community 0 - "createId"
Cohesion: 0.11
Nodes (15): handleAppendAiMessages(), handleBookCommonSlot(), handleDuplicateBlockTomorrow(), handleQuickAdd(), RoadmapView(), handleAddDraftResource(), handleSaveLesson(), handleSaveMilestone() (+7 more)

### Community 1 - "studyStudioService.ts"
Cohesion: 0.08
Nodes (48): handleImportSharedStudyPackInWorkspace(), handleSaveNotesToKnowledgeVault(), StudioTab, StudyStudioView(), handleCloneCommunityPack(), handleCopyShareLink(), handleDeletePack(), handleGeneratePack() (+40 more)

### Community 2 - "App.tsx"
Cohesion: 0.05
Nodes (50): AdminView, AiAdvisorView, App(), handleAiUsed(), handleClonePublicRoadmap(), handleConfirmHangout(), handleExportJson(), handleFinishSrsSession() (+42 more)

### Community 3 - "duoIsland.ts"
Cohesion: 0.19
Nodes (26): DuoIslandPanel(), handleCopyInvite(), handleCreateIsland(), handleJoinIsland(), handleToggleDecor(), DuoIslandPanelProps, buildDuoIslandInviteUrl(), createDuoIslandLocal() (+18 more)

### Community 4 - "themeEngine.ts"
Cohesion: 0.07
Nodes (59): FriendsModal(), handleAddFriend(), handleQuickAddPeer(), handleRemoveFriend(), MASCOT_QUOTES, MascotAvatarSvg(), ThemeMascotCompanion(), CATEGORY_TABS (+51 more)

### Community 5 - "AdminView.tsx"
Cohesion: 0.13
Nodes (26): handleUnlockGardenItem(), AdminView(), handleAdminGrantPerks(), handleDeleteUser(), handleSaveAnnouncement(), handleToggleBan(), handleTogglePlan(), handleToggleRole() (+18 more)

### Community 6 - "publicProfile.ts"
Cohesion: 0.19
Nodes (15): FreeformTreeCreatorProps, AVATAR_BG, PublicProfileView(), handleCopyBioLink(), PublicProfileViewProps, PublicProfileSettings, DuoIslandTree, FocusGardenTree (+7 more)

### Community 7 - "AiAdvisorView.tsx"
Cohesion: 0.16
Nodes (15): AiAdvisorView(), handleGenerateRoadmap(), handleSend(), AiAdvisorViewProps, PROFESSIONAL_PROMPTS, renderFormattedLine(), STUDENT_PROMPTS, ACTIVE_RECALL_CHECKLIST (+7 more)

### Community 8 - "date.ts"
Cohesion: 0.14
Nodes (26): TermPlannerModal(), handleSubmit(), computeOverlapLayout(), matchesPillarFilter(), PILLAR_FILTERS, PillarFilterId, TimelineView(), handleAutoResolveConflict() (+18 more)

### Community 9 - "freeformTree.ts"
Cohesion: 0.12
Nodes (24): FreeformTreeCreator(), handleCanvasPlace(), handleRandomize(), addFreeformSticker(), clamp(), clearFreeformStickers(), createRandomFreeformDesign(), DEFAULT_FREEFORM_DESIGN (+16 more)

### Community 10 - "public-profile.ts"
Cohesion: 0.40
Nodes (5): DEMO_PATHFLOW_PROFILE, handler(), normalizeHandle(), ReqLike, ResLike

### Community 11 - "ProfileView"
Cohesion: 0.22
Nodes (11): normalizeExternalUrl(), ProfileView(), handleAddFixed(), handleAddMonthly(), handleAddShift(), toggleHabitDay(), updateContact(), updateHabits() (+3 more)

### Community 12 - "accounts.ts"
Cohesion: 0.21
Nodes (16): handleDeleteCurrentAccount(), handleQuickEnter(), handleRegister(), deleteCurrentCloudAccount(), AVATAR_COLORS, ensureDefaultAccounts(), fetchLocalUsersForAdmin(), getActiveSessionAccount() (+8 more)

### Community 13 - "FocusRoomHubView"
Cohesion: 0.18
Nodes (15): FocusRoomHubView(), applyIncomingPod(), broadcastState(), copyLink(), handleChangeDuration(), handleResetTimer(), handleSendCheer(), handleShareNative() (+7 more)

### Community 14 - "scheduler.ts"
Cohesion: 0.11
Nodes (28): handleApplySmartImport(), handleAutoGenerateWeek(), handleConfirmTermPlan(), buildManualIntervalsByDate(), PillarRingsCardProps, RINGS, LifePillar, TermPhase (+20 more)

### Community 15 - "RoadmapView.tsx"
Cohesion: 0.16
Nodes (18): FocusRoomHubViewProps, FriendsModalProps, ACCENT_KEYS, CommunityRoadmapTemplate, FriendConnection, OnlinePresencePeer, AccentColor, DifficultyLevel (+10 more)

### Community 16 - "getTodayKey"
Cohesion: 0.18
Nodes (21): @google/genai, buildScienceSystemPrompt(), askAiCoach(), dayName(), generateActiveRecallCardsWithAi(), generateOfflineAdvice(), generatePracticeExercisesWithAi(), generateRoadmapWithAi() (+13 more)

### Community 17 - "v4.test.ts"
Cohesion: 0.07
Nodes (33): 1. Thông tin chung & URL Pháp lý (Bắt buộc trên mọi Store), 2. Chrome Web Store & Microsoft Edge Add-ons ($5 / $0), 3. Google Play Store — Android ($25 1 lần trọn đời), 4. Product Hunt & Web Directories ($0 Miễn phí), 5. 3 Kịch bản Video Ngắn 30s Viral (TikTok / Reels / Threads), Checklist vượt vòng Closed Testing 12 Tester / 14 Ngày (Tài khoản cá nhân mới), Cách xuất file `.aab` ký phát hành từ project Capacitor đã dựng sẵn, Gói tải lên trực tiếp (+25 more)

### Community 18 - "UpgradeModal.tsx"
Cohesion: 0.18
Nodes (13): handleCloneSharedRoadmap(), handleCreateRoadmap(), handleSaveStudyPackToRoadmap(), UpgradeModal, DEMO_ORDERS_STORAGE_KEY, UpgradeModal(), UpgradeModalProps, DemoPaymentOrder (+5 more)

### Community 19 - "package.json"
Cohesion: 0.13
Nodes (19): dependencies, @capacitor/core@^9.2.0, @capacitor/local-notifications@^9.0.0, @capacitor/status-bar@^9.0.2, @google/genai@^3.9.0, lucide-react@^1.91.0, pdfjs-dist@^6.5.438, react@^19.3.1 (+11 more)

### Community 20 - "smartReplan.ts"
Cohesion: 0.15
Nodes (16): TermPlannerModalProps, WeeklyWrappedModalProps, TermScheduleConfig, UserLifestyleProfile, buildSmartReplanProposal(), getDayIntervals(), DeadlineStressSummary, diffDays() (+8 more)

### Community 21 - "devDependencies"
Cohesion: 0.11
Nodes (18): devDependencies, @capacitor/android@^9.2.0, tailwindcss@^4.3.5, @tailwindcss/vite@^4.3.5, @types/react@^19.3.3, @types/react-dom@^19.3.0, typescript@^7.0.2, vite@^8.4.3 (+10 more)

### Community 22 - "FocusSanctuaryModal.tsx"
Cohesion: 0.14
Nodes (30): vitest, CUSTOM_QUICK_PICKS, DURATION_PRESETS, FocusSanctuaryModal(), applyDurationMinutes(), clampMinutes(), finishFocusSession(), handleApplyCustomYoutube() (+22 more)

### Community 23 - "FocusRoomHubView.tsx"
Cohesion: 0.13
Nodes (23): enterRoom(), handleCreateCustomRoom(), handleJoinByInput(), getPublicAppOrigin(), sanitizeAppUrl(), shouldSubscribePresence(), buildFocusPodInviteUrl(), clampPodDuration() (+15 more)

### Community 24 - "ai.ts"
Cohesion: 0.20
Nodes (15): AiRequestBody, ALLOWED_ACTIONS, ALLOWED_MODELS, CACHEABLE_ACTIONS, checkGuestIpQuota(), getHashedClientIp(), getLocalTodayKey(), getServiceSupabase() (+7 more)

### Community 25 - "RewardsView.tsx"
Cohesion: 0.15
Nodes (18): findNextAvailableSlot(), handleAddCustomReward(), handleDeleteReward(), handleRedeemReward(), handleScheduleLesson(), RewardsView, EMOJI_CHOICES, RewardsView() (+10 more)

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

### Community 30 - "cloudService.ts"
Cohesion: 0.19
Nodes (16): loadUsers(), handleLogin(), fetchActiveCloudSession(), fetchAllCloudUsersForAdmin(), hydrateSyncedExtrasToLocal(), hydrateWorkspaceData(), identifierToAuthEmail(), mapCloudAccount() (+8 more)

### Community 31 - "ProfileView.tsx"
Cohesion: 0.14
Nodes (15): AVATAR_COLORS, Chronotype, MonthlyRecurringEvent, SocialLinks, UserHabitProfile, WorkShiftTemplate, DAY_OPTIONS, GuestWizardInput (+7 more)

### Community 32 - "guestMode.ts"
Cohesion: 0.18
Nodes (14): GuestWizardModal(), handleGenerateAndEnter(), instantiateCommunityTemplate(), SyncStatus, useCloudWorkspaceSync(), collectLocalExtrasForCloud(), saveCloudWorkspace(), saveAccountWorkspace() (+6 more)

### Community 33 - "importService.ts"
Cohesion: 0.19
Nodes (22): ImportMode, ImportScheduleScope, handleTextFileUpload(), analyzeExternalInputWithAi(), detectTermDatesFromText(), EXTERNAL_AI_PROMPT_TEMPLATE, extractUrls(), ImportIntent (+14 more)

### Community 34 - "FreeSlotModal.tsx"
Cohesion: 0.22
Nodes (11): FreeSlotModal(), handleAddDemoFriend(), handleAddFriend(), AnonymousBusySchedule, CommonFreeSlot, createSampleFriendBusySchedule(), decodeAnonymousBusyCode(), encodeAnonymousBusyCode() (+3 more)

### Community 35 - "GuestWizardModal.tsx"
Cohesion: 0.17
Nodes (10): LandingPage, BillingCycle, DEMO_SCENARIOS, DemoScenarioId, FAQ_ITEMS, LandingPageProps, PRO_BILLING, ShowcaseTab (+2 more)

### Community 36 - "batchCourseBuilder.ts"
Cohesion: 0.18
Nodes (14): BatchCourseModal(), handleBuild(), handleFilesSelected(), BatchCourseModalProps, handleUploadFile(), Milestone, buildRoadmapFromDocuments(), cleanFileTitle() (+6 more)

### Community 37 - "react"
Cohesion: 0.10
Nodes (18): lucide-react, react, FriendsModal, GuestWizardModal, HangoutModal, SrsReviewModal, ErrorBoundary, ErrorBoundaryState (+10 more)

### Community 38 - "LivingGardenScene.tsx"
Cohesion: 0.19
Nodes (17): GardenDisplayTree, ISLAND_SLOTS, IslandPetSvg(), LivingGardenScene(), handleTapTree(), LivingGardenSceneProps, PET_SLOTS, VectorTree() (+9 more)

### Community 39 - "TreeCustomizerStudio.tsx"
Cohesion: 0.20
Nodes (22): FreeformTreeSvgProps, GUIDE_STEPS, FreeformStickerKind, FreeformTreeDesign, CustomParticleMode, CustomTreeBaseId, CustomTreeColors, CustomTreePaletteId (+14 more)

### Community 41 - "manifest.json"
Cohesion: 0.18
Nodes (10): chrome_url_overrides, newtab, description, icons, 128, 16, 48, manifest_version (+2 more)

### Community 42 - "newtab.js"
Cohesion: 0.21
Nodes (11): loadTasks(), playChime(), renderTasks(), renderTimer(), savedTheme, saveTasks(), startPauseBtn, syncTimerTick() (+3 more)

### Community 43 - "FocusRoomHubView.tsx"
Cohesion: 0.20
Nodes (14): CHEER_PRESETS, FEATURED_FOCUS_ROOMS, FeaturedRoomPreset, RoomTodoItem, getEffectiveGardenUnlocks(), calculateSharedFocusPoints(), mergeFocusPodStates(), buildYouTubeEmbedUrl() (+6 more)

### Community 44 - "AmbientSoundEngine"
Cohesion: 0.27
Nodes (4): toggleRain(), toggleMuteAll(), updateChannel(), AmbientSoundEngine

### Community 45 - "auditFixes.test.ts"
Cohesion: 0.26
Nodes (11): createCustomUserWorkspaceData(), createDefaultWorkShifts(), createDemoWorkspaceData(), NewUserOnboardingConfig, CloudRegisterPayload, FocusStyle, UserMode, RegisterPayload (+3 more)

### Community 46 - "index.ts"
Cohesion: 0.15
Nodes (15): AiChatMessage, AiUsageTracker, FlashcardSrsState, NotificationSettings, PlanTier, ProPlanCode, RewardHistoryEntry, SyncedWorkspaceExtras (+7 more)

### Community 47 - "PathFlow (`study-timeline-app`) — Agent Skill Routing Rules"
Cohesion: 0.33
Nodes (5): 1. Codebase Exploration & Architecture → `graphify`, 2. UI / UX, Styling, Layouts & Components → `ui-ux-pro-max`, 3. Non-Trivial Features, Refactors & Bug Fixes → `superpowers`, 4. Keep Code Minimal & Avoid Bloat → `ponytail`, PathFlow (`study-timeline-app`) — Agent Skill Routing Rules

### Community 48 - "LegalPagesView.tsx"
Cohesion: 0.38
Nodes (5): LegalPagesView, LegalPagesViewProps, APP_CONFIG, getLegalSlugFromPath(), LegalPageSlug

### Community 49 - "referral.ts"
Cohesion: 0.17
Nodes (13): handleAuthenticated(), handleLogout(), handleUpdateAccount(), signOutCloudAccount(), getAccounts(), clearGuestSession(), loadGuestSession(), captureReferralFromUrl() (+5 more)

### Community 50 - "TimelineBlock"
Cohesion: 0.15
Nodes (18): FreeSlotModalProps, HangoutModalProps, LiveNowBannerProps, PositionedBlock, EXAMPLE_PROMPTS, SpeechRecognitionLike, VoiceReplannerModal(), runAnalysis() (+10 more)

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
Cohesion: 0.31
Nodes (10): LibraryFilter, LibraryView(), ActiveRecallCard, DueFlashcardItem, escapeHtml(), exportFlashcardsCsv(), exportFlashcardsDocument(), exportPracticeExerciseDocument() (+2 more)

### Community 56 - "Hướng dẫn Deploy PathFlow AI (Bản Online đa thiết bị — Mức 2)"
Cohesion: 0.33
Nodes (5): Bước 1: Tạo dự án Supabase (2 phút), Bước 2: Lấy Google Gemini API Key miễn phí (1 phút), Bước 3: Đưa lên GitHub & Deploy lên Vercel (2 phút), Chạy thử chế độ Cloud ngay trên máy tính (tuỳ chọn), Hướng dẫn Deploy PathFlow AI (Bản Online đa thiết bị — Mức 2)

### Community 57 - "startPointerInteraction"
Cohesion: 0.60
Nodes (4): startPointerInteraction(), cleanup(), handlePointerCancel(), handlePointerUp()

### Community 58 - "AuthScreen.tsx"
Cohesion: 0.16
Nodes (15): AuthScreen(), handleForgotPassword(), handleGoogleLogin(), GoogleLogoMark(), PROFESSION_GROUPS, LandingPage(), LegalPagesView(), PathFlowLogo() (+7 more)

### Community 60 - "focusGarden.ts"
Cohesion: 0.11
Nodes (16): AMBIENT_CHANNELS, AmbientChannelId, AmbientChannelMeta, KALIMBA_NOTES, LOFI_PIANO_CHORDS, RunningChannel, launchCelebrationConfetti(), DEFAULT_FREE_SPECIES (+8 more)

### Community 62 - "getTodayKey"
Cohesion: 0.16
Nodes (19): CATEGORY_DOT_COLORS, CHRONO_LABEL, EnergyWaveChart(), EnergyWaveChartProps, getEnergyLevelAtHour(), LiveNowBanner(), OverviewView(), PillarRingsCard() (+11 more)

### Community 71 - "SmartImportView"
Cohesion: 0.22
Nodes (4): SmartImportView(), handleAnalyze(), handleImageFile(), handlePasteImage()

### Community 72 - "getWeekDates"
Cohesion: 0.35
Nodes (10): handleExportCalendarIcs(), WeeklyWrappedModal(), getStudyProtocolMeta(), getWeekDates(), ensureStreakFreezeState(), evaluateStreakWithFreeze(), getTotalShields(), getWeekAnchorKey() (+2 more)

### Community 73 - "calendarExport.ts"
Cohesion: 0.53
Nodes (5): RFC-5545, escapeIcsText(), exportBlocksToIcs(), formatIcsLocalDateTime(), formatIcsUtcStamp()

### Community 74 - "UserAccount"
Cohesion: 0.16
Nodes (22): AuthScreenProps, CommandPaletteModalProps, GuestWizardModalProps, IndexedLibraryItem, LibraryViewProps, OverviewViewProps, ProfileViewProps, RoadmapViewProps (+14 more)

### Community 75 - "BlockModal.tsx"
Cohesion: 0.24
Nodes (9): BlockModal(), handleSubmit(), BlockModalDraft, BlockModalProps, CATEGORIES, QUICK_DURATIONS, BlockCategory, Priority (+1 more)

### Community 76 - "TreeCustomizerStudio"
Cohesion: 0.31
Nodes (11): TreeArtworkSvg(), TreeBaseSvg(), TreeCustomizerStudio(), handleCycleStyle(), handlePlantPreviewStarter(), handleSaveTree(), updateConfig(), updateCustomColorField() (+3 more)

### Community 77 - "formatShortDateVi"
Cohesion: 0.22
Nodes (6): CommandPaletteModal(), HangoutModal(), handleSendTestDigest(), handleDownloadStoryPng(), formatShortDateVi(), buildDailyDigestText()

### Community 79 - "@capacitor/cli"
Cohesion: 0.50
Nodes (3): config, @capacitor/cli@^9.2.0, @capacitor/cli

## Knowledge Gaps
- **1 isolated node(s):** `RFC-5545`
  These have ≤1 connection - possible missing edges or undocumented components. (Counts symbols only; 330 node(s) total have ≤1 connection when file, concept and rationale nodes are included.)
- **13 thin communities (<3 nodes) omitted from report** — run `graphify query` to explore isolated nodes.

## Suggested Questions
_Questions this graph is uniquely positioned to answer:_

- **Why does `App()` connect `App.tsx` to `createId`, `studyStudioService.ts`, `duoIsland.ts`, `themeEngine.ts`, `AdminView.tsx`, `date.ts`, `freeformTree.ts`, `accounts.ts`, `scheduler.ts`, `RoadmapView.tsx`, `UpgradeModal.tsx`, `FocusSanctuaryModal.tsx`, `FocusRoomHubView.tsx`, `RewardsView.tsx`, `cloudService.ts`, `guestMode.ts`, `GuestWizardModal.tsx`, `react`, `LivingGardenScene.tsx`, `TreeCustomizerStudio.tsx`, `LegalPagesView.tsx`, `referral.ts`, `AuthScreen.tsx`, `getTodayKey`, `getWeekDates`, `UserAccount`, `BlockModal.tsx`?**
  _High betweenness centrality (0.059) - this node is a cross-community bridge._
- **What connects `RFC-5545` to the rest of the system?**
  _1 weakly-connected nodes found - possible documentation gaps or missing edges._
- **Should `createId` be split into smaller, more focused modules?**
  _Cohesion score 0.10666666666666667 - nodes in this community are weakly interconnected._
- **Why does `react` connect `react` to `studyStudioService.ts`, `App.tsx`, `duoIsland.ts`, `themeEngine.ts`, `AdminView.tsx`, `publicProfile.ts`, `AiAdvisorView.tsx`, `date.ts`, `scheduler.ts`, `RoadmapView.tsx`, `getTodayKey`, `UpgradeModal.tsx`, `package.json`, `smartReplan.ts`, `FocusSanctuaryModal.tsx`, `RewardsView.tsx`, `ProfileView.tsx`, `guestMode.ts`, `importService.ts`, `FreeSlotModal.tsx`, `GuestWizardModal.tsx`, `batchCourseBuilder.ts`, `LivingGardenScene.tsx`, `TreeCustomizerStudio.tsx`, `FocusRoomHubView.tsx`, `LegalPagesView.tsx`, `TimelineBlock`, `StudyNowModal.tsx`, `AuthScreen.tsx`, `getTodayKey`, `getWeekDates`, `UserAccount`, `BlockModal.tsx`?**
  _High betweenness centrality (0.053) - this node is a cross-community bridge._
- **Should `studyStudioService.ts` be split into smaller, more focused modules?**
  _Cohesion score 0.07987012987012987 - nodes in this community are weakly interconnected._
- **Why does `lucide-react` connect `react` to `studyStudioService.ts`, `App.tsx`, `duoIsland.ts`, `themeEngine.ts`, `AdminView.tsx`, `publicProfile.ts`, `AiAdvisorView.tsx`, `date.ts`, `RoadmapView.tsx`, `getTodayKey`, `UpgradeModal.tsx`, `package.json`, `smartReplan.ts`, `FocusSanctuaryModal.tsx`, `RewardsView.tsx`, `ProfileView.tsx`, `importService.ts`, `FreeSlotModal.tsx`, `GuestWizardModal.tsx`, `batchCourseBuilder.ts`, `LivingGardenScene.tsx`, `TreeCustomizerStudio.tsx`, `FocusRoomHubView.tsx`, `LegalPagesView.tsx`, `TimelineBlock`, `StudyNowModal.tsx`, `AuthScreen.tsx`, `getTodayKey`, `getWeekDates`, `UserAccount`?**
  _High betweenness centrality (0.041) - this node is a cross-community bridge._
- **Should `App.tsx` be split into smaller, more focused modules?**
  _Cohesion score 0.05257936507936508 - nodes in this community are weakly interconnected._