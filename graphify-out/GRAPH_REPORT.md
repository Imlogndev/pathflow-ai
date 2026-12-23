# Graph Report - study-timeline-app  (2026-12-23)

## Corpus Check
- 156 files · ~191,663 words
- Verdict: corpus is large enough that graph structure adds value.
- Unclassified: 23 file(s) not represented in the graph (top: .xml 11, (none) 5, .properties 2)

## Summary
- 1360 nodes · 4216 edges · 74 communities (61 shown, 13 thin omitted)
- Extraction: 100% EXTRACTED · 0% INFERRED · 0% AMBIGUOUS · INFERRED: 3 edges (avg confidence: 0.92)
- Token cost: 0 input · 0 output

## Graph Freshness
- Built from commit: `5b4f68c9`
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
- aiService.ts
- date.ts
- freeformTree.ts
- public-profile.ts
- ProfileView.tsx
- accounts.ts
- FocusRoomHubView
- core.test.ts
- index.ts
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
- cloudService.ts
- ProfileView.tsx
- useCloudWorkspaceSync.ts
- importService.ts
- FreeSlotModal.tsx
- GuestWizardModal.tsx
- getTodayKey
- react
- LivingGardenScene.tsx
- PillarRingsCard.tsx
- ExampleInstrumentedTest.java
- manifest.json
- newtab.js
- v8.test.ts
- AmbientSoundEngine
- UserMode
- VoiceReplannerModal
- PathFlow (`study-timeline-app`) — Agent Skill Routing Rules
- App.tsx
- PathFlow AI — Cognitive-Science Study Studio & Life-Balance Timeline OS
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
- EnergyWaveChart.tsx
- SmartImportView
- calendarExport.ts
- auditFixes.test.ts

## God Nodes (most connected - your core abstractions)
1. `App()` - 129 edges
2. `createId()` - 81 edges
3. `getTodayKey()` - 69 edges
4. `TimelineBlock` - 61 edges
5. `addDays()` - 60 edges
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
- `handleCreateReward()` --calls--> `createId()`  [EXTRACTED]
  src/components/RewardsView.tsx → src/utils/date.ts

## Import Cycles
- None detected.

## Communities (74 total, 13 thin omitted)

### Community 0 - "createId"
Cohesion: 0.12
Nodes (13): handleAppendAiMessages(), handleBookCommonSlot(), handleDuplicateBlockTomorrow(), LibraryView(), handleQuickAdd(), RoadmapView(), handleAddDraftResource(), handleSaveLesson() (+5 more)

### Community 1 - "studyStudioService.ts"
Cohesion: 0.07
Nodes (50): pdfjs-dist@^6.5.438, pdfjs-dist, handleFocusSessionCompleted(), handleImportSharedStudyPackInWorkspace(), StudyStudioView, handleSaveNotesToKnowledgeVault(), StudioTab, StudyStudioView() (+42 more)

### Community 2 - "App.tsx"
Cohesion: 0.07
Nodes (24): App(), findNextAvailableSlot(), handleClonePublicRoadmap(), handleCloneSharedRoadmap(), handleConfirmHangout(), handleCreateRoadmap(), handleExportJson(), handleFinishSrsSession() (+16 more)

### Community 3 - "duoIsland.ts"
Cohesion: 0.15
Nodes (31): DuoIslandPanel(), handleCopyInvite(), handleCreateIsland(), handleJoinIsland(), handleToggleDecor(), DuoIslandPanelProps, LivingGardenSceneProps, buildDuoIslandInviteUrl() (+23 more)

### Community 4 - "themeEngine.ts"
Cohesion: 0.05
Nodes (75): FriendsModal, ThemeStudioModal, FocusRoomHubViewProps, FriendsModal(), handleAddFriend(), handleQuickAddPeer(), handleRemoveFriend(), FriendsModalProps (+67 more)

### Community 5 - "AdminView.tsx"
Cohesion: 0.12
Nodes (27): AdminView, AdminView(), handleDeleteUser(), handleSaveAnnouncement(), handleToggleBan(), handleTogglePlan(), handleToggleRole(), loadUsers() (+19 more)

### Community 6 - "publicProfile.ts"
Cohesion: 0.13
Nodes (22): PublicProfileView, LegalPagesView(), PATHFLOW_FAVICON_SVG, PathFlowLogo(), PathFlowLogoProps, AVATAR_BG, PublicProfileView(), handleCopyBioLink() (+14 more)

### Community 7 - "aiService.ts"
Cohesion: 0.11
Nodes (30): AiAdvisorView(), handleSend(), AiAdvisorViewProps, PROFESSIONAL_PROMPTS, renderFormattedLine(), STUDENT_PROMPTS, COMPACT_UTILITY_ITEMS, PRIMARY_NAV_ITEMS (+22 more)

### Community 8 - "date.ts"
Cohesion: 0.15
Nodes (22): CommandPaletteModal, CommandPaletteModal(), CommandPaletteModalProps, HangoutModal(), computeOverlapLayout(), matchesPillarFilter(), PILLAR_FILTERS, PillarFilterId (+14 more)

### Community 9 - "freeformTree.ts"
Cohesion: 0.07
Nodes (59): FreeformTreeCreator(), handleCanvasPlace(), handleRandomize(), FreeformTreeCreatorProps, FreeformTreeSvg(), FreeformTreeSvgProps, StickerSvg(), GUIDE_STEPS (+51 more)

### Community 10 - "public-profile.ts"
Cohesion: 0.40
Nodes (5): DEMO_PATHFLOW_PROFILE, handler(), normalizeHandle(), ReqLike, ResLike

### Community 11 - "ProfileView.tsx"
Cohesion: 0.11
Nodes (21): BlockModal(), handleSubmit(), BlockModalDraft, BlockModalProps, CATEGORIES, QUICK_DURATIONS, normalizeExternalUrl(), ProfileView() (+13 more)

### Community 12 - "accounts.ts"
Cohesion: 0.28
Nodes (15): handleUpdateAccount(), createDemoWorkspaceData(), adminDeleteLocalUser(), AVATAR_COLORS, ensureDefaultAccounts(), fetchLocalUsersForAdmin(), getAccounts(), getActiveSessionAccount() (+7 more)

### Community 13 - "FocusRoomHubView"
Cohesion: 0.18
Nodes (14): FocusRoomHubView(), broadcastState(), copyLink(), handleChangeDuration(), handleResetTimer(), handleSendCheer(), handleShareNative(), handleToggleTimer() (+6 more)

### Community 14 - "core.test.ts"
Cohesion: 0.22
Nodes (13): handleApplySmartImport(), handleAutoGenerateWeek(), handleConfirmTermPlan(), handleExportCalendarIcs(), buildManualIntervalsByDate(), getWeekDates(), sortTimelineBlocks(), generateBalancedWeekSchedule() (+5 more)

### Community 15 - "index.ts"
Cohesion: 0.10
Nodes (38): IndexedLibraryItem, LibraryFilter, LibraryViewProps, AVATAR_COLORS, ProfileViewProps, ACCENT_KEYS, RoadmapViewProps, StudyNowModalProps (+30 more)

### Community 16 - "getTodayKey"
Cohesion: 0.13
Nodes (21): @google/genai@^3.9.0, @google/genai, StudyNowModal, handleGenerateRoadmap(), handleRecommendResources(), generateActiveRecallCardsWithAi(), buildOfflineCards(), generatePracticeExercisesWithAi() (+13 more)

### Community 17 - "PathFlow AI — Store & Product Hunt Launch Kit (VI / EN)"
Cohesion: 0.15
Nodes (12): 1. Thông tin chung & URL Pháp lý (Bắt buộc trên mọi Store), 2. Chrome Web Store & Microsoft Edge Add-ons ($5 / $0), 3. Google Play Store — Android ($25 1 lần trọn đời), 4. Product Hunt & Web Directories ($0 Miễn phí), 5. 3 Kịch bản Video Ngắn 30s Viral (TikTok / Reels / Threads), Checklist vượt vòng Closed Testing 12 Tester / 14 Ngày (Tài khoản cá nhân mới), Cách xuất file `.aab` ký phát hành từ project Capacitor đã dựng sẵn, Gói tải lên trực tiếp (+4 more)

### Community 18 - "UpgradeModal.tsx"
Cohesion: 0.11
Nodes (27): handleAiUsed(), handleAuthenticated(), UpgradeModal, DEMO_ORDERS_STORAGE_KEY, UpgradeModal(), UpgradeModalProps, DemoPaymentOrder, PlanTier (+19 more)

### Community 19 - "package.json"
Cohesion: 0.18
Nodes (11): dependencies, @capacitor/core@^9.2.0, @capacitor/local-notifications@^9.0.0, @capacitor/status-bar@^9.0.2, lucide-react@^1.91.0, react@^19.3.1, react-dom@^19.3.1, @capacitor/core (+3 more)

### Community 20 - "OverviewView.tsx"
Cohesion: 0.14
Nodes (23): LiveNowBanner(), OverviewView(), OverviewViewProps, PillarRingsCard(), UserLifestyleProfile, analyzeWeeklyBurnoutRisk(), getEffectiveHabits(), buildSmartReplanProposal() (+15 more)

### Community 21 - "devDependencies"
Cohesion: 0.09
Nodes (27): config, description, devDependencies, @capacitor/android@^9.2.0, @capacitor/cli@^9.2.0, tailwindcss@^4.3.5, @tailwindcss/vite@^4.3.5, @types/react@^19.3.3 (+19 more)

### Community 22 - "FocusSanctuaryModal.tsx"
Cohesion: 0.10
Nodes (29): FocusSanctuaryModal, CUSTOM_QUICK_PICKS, DURATION_PRESETS, FocusSanctuaryModal(), applyDurationMinutes(), clampMinutes(), toggleMuteAll(), updateChannel() (+21 more)

### Community 23 - "FocusRoomHubView.tsx"
Cohesion: 0.10
Nodes (33): FocusRoomHubView, CHEER_PRESETS, FEATURED_FOCUS_ROOMS, FeaturedRoomPreset, applyIncomingPod(), enterRoom(), handleCreateCustomRoom(), handleJoinByInput() (+25 more)

### Community 24 - "ai.ts"
Cohesion: 0.20
Nodes (15): AiRequestBody, ALLOWED_ACTIONS, ALLOWED_MODELS, CACHEABLE_ACTIONS, checkGuestIpQuota(), getHashedClientIp(), getLocalTodayKey(), getServiceSupabase() (+7 more)

### Community 25 - "RewardsView.tsx"
Cohesion: 0.15
Nodes (23): handleAddCustomReward(), handleDeleteReward(), RewardsView, WeeklyWrappedModal, EMOJI_CHOICES, RewardsView(), handleCreateReward(), RewardsViewProps (+15 more)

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
Cohesion: 0.17
Nodes (18): createCustomUserWorkspaceData(), createDefaultWorkShifts(), fetchActiveCloudSession(), hydrateSyncedExtrasToLocal(), hydrateWorkspaceData(), identifierToAuthEmail(), mapCloudAccount(), normalizeAvatarColor() (+10 more)

### Community 31 - "ProfileView.tsx"
Cohesion: 0.22
Nodes (9): UserHabitProfile, analyzeUserCompletionHabits(), CHRONOTYPE_META, CognitiveEnergyTier, DEFAULT_HABIT_PROFILE, EnergyStudyWindow, getEnergyMatchedWindowsForDifficulty(), getHabitOrderedStudyWindows() (+1 more)

### Community 32 - "useCloudWorkspaceSync.ts"
Cohesion: 0.23
Nodes (11): handleDeleteCurrentAccount(), handleLogout(), SyncStatus, useCloudWorkspaceSync(), collectLocalExtrasForCloud(), deleteCurrentCloudAccount(), saveCloudWorkspace(), signOutCloudAccount() (+3 more)

### Community 33 - "importService.ts"
Cohesion: 0.17
Nodes (24): SmartImportView, ImportMode, ImportScheduleScope, handleTextFileUpload(), SmartImportViewProps, analyzeExternalInputWithAi(), detectTermDatesFromText(), EXTERNAL_AI_PROMPT_TEMPLATE (+16 more)

### Community 34 - "FreeSlotModal.tsx"
Cohesion: 0.21
Nodes (13): FreeSlotModal, FreeSlotModal(), handleAddDemoFriend(), handleAddFriend(), FreeSlotModalProps, AnonymousBusySchedule, CommonFreeSlot, createSampleFriendBusySchedule() (+5 more)

### Community 35 - "GuestWizardModal.tsx"
Cohesion: 0.18
Nodes (9): LandingPage, BillingCycle, DEMO_SCENARIOS, DemoScenarioId, FAQ_ITEMS, LandingPage(), LandingPageProps, PRO_BILLING (+1 more)

### Community 36 - "getTodayKey"
Cohesion: 0.15
Nodes (21): handleAnalyze(), TermPlannerModal(), handleSubmit(), handleAutoResolveConflict(), handleSimulateSandboxPayment(), Milestone, buildRoadmapFromDocuments(), cleanFileTitle() (+13 more)

### Community 37 - "react"
Cohesion: 0.08
Nodes (30): lucide-react, react, BatchCourseModal, GuestWizardModal, HangoutModal, SrsReviewModal, TermPlannerModal, BatchCourseModal() (+22 more)

### Community 38 - "LivingGardenScene.tsx"
Cohesion: 0.16
Nodes (21): finishFocusSession(), GardenDisplayTree, ISLAND_SLOTS, IslandPetSvg(), LivingGardenScene(), handleTapTree(), PET_SLOTS, VectorTree() (+13 more)

### Community 39 - "PillarRingsCard.tsx"
Cohesion: 0.50
Nodes (4): PillarRingsCardProps, RINGS, LifePillar, PillarBreakdown

### Community 41 - "manifest.json"
Cohesion: 0.18
Nodes (10): chrome_url_overrides, newtab, description, icons, 128, 16, 48, manifest_version (+2 more)

### Community 42 - "newtab.js"
Cohesion: 0.21
Nodes (11): loadTasks(), playChime(), renderTasks(), renderTimer(), savedTheme, saveTasks(), startPauseBtn, syncTimerTick() (+3 more)

### Community 43 - "v8.test.ts"
Cohesion: 0.12
Nodes (12): ErrorBoundary, handleApplyCustomYoutube(), DEFAULT_FREE_SPECIES, ISLAND_PETS_CATALOG, TREE_SPECIES_CATALOG, buildYouTubeEmbedUrl(), extractYouTubeVideoId(), FOCUS_YOUTUBE_STATIONS (+4 more)

### Community 45 - "UserMode"
Cohesion: 0.60
Nodes (5): NewUserOnboardingConfig, CloudRegisterPayload, FocusStyle, UserMode, RegisterPayload

### Community 46 - "VoiceReplannerModal"
Cohesion: 1.00
Nodes (3): VoiceReplannerModal(), runAnalysis(), toggleVoiceMic()

### Community 47 - "PathFlow (`study-timeline-app`) — Agent Skill Routing Rules"
Cohesion: 0.33
Nodes (5): 1. Codebase Exploration & Architecture → `graphify`, 2. UI / UX, Styling, Layouts & Components → `ui-ux-pro-max`, 3. Non-Trivial Features, Refactors & Bug Fixes → `superpowers`, 4. Keep Code Minimal & Avoid Bloat → `ponytail`, PathFlow (`study-timeline-app`) — Agent Skill Routing Rules

### Community 48 - "App.tsx"
Cohesion: 0.15
Nodes (15): AiAdvisorView, BeforeInstallPromptEvent, LegalPagesView, LibraryView, ProfileView, RoadmapView, TimelineView, LegalPagesViewProps (+7 more)

### Community 49 - "PathFlow AI — Cognitive-Science Study Studio & Life-Balance Timeline OS"
Cohesion: 0.18
Nodes (10): Environment Variables (`.env` / Vercel Dashboard), Key Engineering & Product Highlights, License, Local Development & Verification, PathFlow AI — Cognitive-Science Study Studio & Life-Balance Timeline OS, Project Structure, Security, Performance & Engineering Standards, System Architecture (+2 more)

### Community 50 - "TimelineBlock"
Cohesion: 0.12
Nodes (24): VoiceReplannerModal, LiveNowBannerProps, PositionedBlock, EXAMPLE_PROMPTS, SpeechRecognitionLike, VoiceReplannerModalProps, TermPhase, TimelineBlock (+16 more)

### Community 51 - "StudyNowModal"
Cohesion: 0.39
Nodes (10): getAllResources(), StudyNowModal(), commitLessonUpdate(), handleAddResource(), handleAttachRecommended(), handleDeleteResource(), handleGeneratePractice(), handleGenerateRecallCards() (+2 more)

### Community 52 - "vercel.json"
Cohesion: 0.25
Nodes (7): maxDuration, maxDuration, functions, api/account.ts, api/ai.ts, headers, rewrites

### Community 53 - "scripts"
Cohesion: 0.29
Nodes (7): scripts, build, dev, ext:package, mobile:sync, preview, test

### Community 54 - "StudyNowModal.tsx"
Cohesion: 0.44
Nodes (7): PracticeExerciseSet, escapeHtml(), exportFlashcardsCsv(), exportFlashcardsDocument(), exportPracticeExerciseDocument(), slugifyFileName(), triggerDownload()

### Community 56 - "Hướng dẫn Deploy PathFlow AI (Bản Online đa thiết bị — Mức 2)"
Cohesion: 0.33
Nodes (5): Bước 1: Tạo dự án Supabase (2 phút), Bước 2: Lấy Google Gemini API Key miễn phí (1 phút), Bước 3: Đưa lên GitHub & Deploy lên Vercel (2 phút), Chạy thử chế độ Cloud ngay trên máy tính (tuỳ chọn), Hướng dẫn Deploy PathFlow AI (Bản Online đa thiết bị — Mức 2)

### Community 57 - "startPointerInteraction"
Cohesion: 0.60
Nodes (4): startPointerInteraction(), cleanup(), handlePointerCancel(), handlePointerUp()

### Community 58 - "AuthScreen.tsx"
Cohesion: 0.18
Nodes (15): AuthScreen(), handleForgotPassword(), handleGoogleLogin(), handleLogin(), handleQuickEnter(), handleRegister(), AuthScreenProps, GoogleLogoMark() (+7 more)

### Community 60 - "focusGarden.ts"
Cohesion: 0.23
Nodes (12): handleUnlockGardenItem(), handleAdminGrantPerks(), adminGrantCloudUserPerks(), GardenUnlockState, IslandPetSpec, loadGardenUnlocks(), saveGardenUnlocks(), TREE_SPECIES_META (+4 more)

### Community 62 - "EnergyWaveChart.tsx"
Cohesion: 0.15
Nodes (14): CATEGORY_DOT_COLORS, CHRONO_LABEL, EnergyWaveChart(), EnergyWaveChartProps, getEnergyLevelAtHour(), COMMUNITY_ROADMAP_TEMPLATES, instantiateCommunityTemplate(), Chronotype (+6 more)

### Community 71 - "SmartImportView"
Cohesion: 0.25
Nodes (3): SmartImportView(), handleImageFile(), handlePasteImage()

### Community 73 - "calendarExport.ts"
Cohesion: 0.53
Nodes (5): RFC-5545, escapeIcsText(), exportBlocksToIcs(), formatIcsLocalDateTime(), formatIcsUtcStamp()

### Community 74 - "auditFixes.test.ts"
Cohesion: 0.32
Nodes (6): computeNextSrsState(), exportAppDataToJson(), validateImportedData(), contrastRatio(), lum(), hexToRgb()

## Knowledge Gaps
- **1 isolated node(s):** `RFC-5545`
  These have ≤1 connection - possible missing edges or undocumented components. (Counts symbols only; 330 node(s) total have ≤1 connection when file, concept and rationale nodes are included.)
- **13 thin communities (<3 nodes) omitted from report** — run `graphify query` to explore isolated nodes.

## Suggested Questions
_Questions this graph is uniquely positioned to answer:_

- **Why does `App()` connect `App.tsx` to `createId`, `studyStudioService.ts`, `duoIsland.ts`, `themeEngine.ts`, `AdminView.tsx`, `publicProfile.ts`, `aiService.ts`, `date.ts`, `freeformTree.ts`, `ProfileView.tsx`, `accounts.ts`, `core.test.ts`, `getTodayKey`, `UpgradeModal.tsx`, `OverviewView.tsx`, `FocusSanctuaryModal.tsx`, `FocusRoomHubView.tsx`, `RewardsView.tsx`, `cloudService.ts`, `useCloudWorkspaceSync.ts`, `importService.ts`, `FreeSlotModal.tsx`, `GuestWizardModal.tsx`, `getTodayKey`, `react`, `LivingGardenScene.tsx`, `App.tsx`, `TimelineBlock`, `AuthScreen.tsx`, `focusGarden.ts`, `EnergyWaveChart.tsx`?**
  _High betweenness centrality (0.055) - this node is a cross-community bridge._
- **What connects `RFC-5545` to the rest of the system?**
  _1 weakly-connected nodes found - possible documentation gaps or missing edges._
- **Should `createId` be split into smaller, more focused modules?**
  _Cohesion score 0.11594202898550725 - nodes in this community are weakly interconnected._
- **Why does `react` connect `react` to `studyStudioService.ts`, `duoIsland.ts`, `themeEngine.ts`, `AdminView.tsx`, `publicProfile.ts`, `aiService.ts`, `date.ts`, `freeformTree.ts`, `ProfileView.tsx`, `index.ts`, `getTodayKey`, `UpgradeModal.tsx`, `package.json`, `OverviewView.tsx`, `devDependencies`, `FocusSanctuaryModal.tsx`, `FocusRoomHubView.tsx`, `RewardsView.tsx`, `useCloudWorkspaceSync.ts`, `importService.ts`, `FreeSlotModal.tsx`, `GuestWizardModal.tsx`, `LivingGardenScene.tsx`, `PillarRingsCard.tsx`, `App.tsx`, `TimelineBlock`, `AuthScreen.tsx`, `EnergyWaveChart.tsx`?**
  _High betweenness centrality (0.049) - this node is a cross-community bridge._
- **Should `studyStudioService.ts` be split into smaller, more focused modules?**
  _Cohesion score 0.07305669199298656 - nodes in this community are weakly interconnected._
- **Why does `createId()` connect `createId` to `studyStudioService.ts`, `App.tsx`, `aiService.ts`, `date.ts`, `freeformTree.ts`, `ProfileView.tsx`, `accounts.ts`, `core.test.ts`, `index.ts`, `getTodayKey`, `UpgradeModal.tsx`, `RewardsView.tsx`, `cloudService.ts`, `importService.ts`, `getTodayKey`, `App.tsx`, `TimelineBlock`, `StudyNowModal`, `focusGarden.ts`, `EnergyWaveChart.tsx`?**
  _High betweenness centrality (0.047) - this node is a cross-community bridge._
- **Should `App.tsx` be split into smaller, more focused modules?**
  _Cohesion score 0.07301587301587302 - nodes in this community are weakly interconnected._