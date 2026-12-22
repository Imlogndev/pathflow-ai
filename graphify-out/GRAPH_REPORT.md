# Graph Report - study-timeline-app  (2026-12-22)

## Corpus Check
- 137 files · ~171,915 words
- Verdict: corpus is large enough that graph structure adds value.
- Unclassified: 23 file(s) not represented in the graph (top: .xml 11, (none) 5, .properties 2)

## Summary
- 1202 nodes · 3582 edges · 69 communities (56 shown, 13 thin omitted)
- Extraction: 100% EXTRACTED · 0% INFERRED · 0% AMBIGUOUS · INFERRED: 3 edges (avg confidence: 0.92)
- Token cost: 0 input · 0 output

## Graph Freshness
- Built from commit: `9d740f6c`
- Run `git rev-parse HEAD` and compare to check if the graph is stale.
- Run `graphify update .` after code changes (no API cost).

## Community Hubs (Navigation)
- RoadmapView
- studyStudioService.ts
- App.tsx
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
- UserAccount
- getTodayKey
- v4.test.ts
- awardPoints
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
- createId
- FreeSlotModal.tsx
- GuestWizardModal.tsx
- batchCourseBuilder.ts
- StudyNowModal
- CommandPaletteModal.tsx
- react
- ExampleInstrumentedTest.java
- manifest.json
- newtab.js
- react
- AmbientSoundEngine
- SmartImportView
- referral.ts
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
- @capacitor/cli
- PathFlow AI — Chrome Extension (New Tab Dashboard)

## God Nodes (most connected - your core abstractions)
1. `App()` - 110 edges
2. `createId()` - 76 edges
3. `getTodayKey()` - 65 edges
4. `TimelineBlock` - 54 edges
5. `addDays()` - 54 edges
6. `UserAccount` - 49 edges
7. `react` - 45 edges
8. `Roadmap` - 42 edges
9. `FocusRoomHubView()` - 38 edges
10. `lucide-react` - 38 edges

## Surprising Connections (you probably didn't know these)
- `Cách xuất file `.aab` ký phát hành từ project Capacitor đã dựng sẵn` --references--> `canShowExternalWebCheckout()`  [INFERRED]
  docs/STORE_LAUNCH_KIT.md → src/utils/platform.ts
- `Security, Performance & Engineering Standards` --references--> `canShowExternalWebCheckout()`  [INFERRED]
  README.md → src/utils/platform.ts
- `WorkspaceRow` --references--> `AppData`  [EXTRACTED]
  src/services/cloudService.ts → src/types/index.ts
- `BatchCourseModalProps` --references--> `Roadmap`  [EXTRACTED]
  src/components/BatchCourseModal.tsx → src/types/index.ts
- `BlockModalProps` --references--> `TimelineBlock`  [EXTRACTED]
  src/components/BlockModal.tsx → src/types/index.ts

## Import Cycles
- None detected.

## Communities (69 total, 13 thin omitted)

### Community 0 - "RoadmapView"
Cohesion: 0.13
Nodes (8): handleQuickAdd(), RoadmapView(), handleAddDraftResource(), handleSaveLesson(), handleSaveMilestone(), handleSaveRoadmap(), openEditLesson(), detectResourceType()

### Community 1 - "studyStudioService.ts"
Cohesion: 0.10
Nodes (42): handleImportSharedStudyPackInWorkspace(), handleSaveNotesToKnowledgeVault(), StudioTab, StudyStudioView(), handleCloneCommunityPack(), handleCopyShareLink(), handleDeletePack(), handleGeneratePack() (+34 more)

### Community 2 - "App.tsx"
Cohesion: 0.06
Nodes (43): AdminView, AiAdvisorView, App(), handleCloneSharedRoadmap(), handleCreateRoadmap(), handleExportJson(), handleImportJson(), handleRateSrsCard() (+35 more)

### Community 3 - "FocusRoomHubView.tsx"
Cohesion: 0.10
Nodes (37): CHEER_PRESETS, FEATURED_FOCUS_ROOMS, FeaturedRoomPreset, FocusRoomHubView(), applyIncomingPod(), broadcastState(), copyLink(), enterRoom() (+29 more)

### Community 4 - "themeEngine.ts"
Cohesion: 0.07
Nodes (61): FriendsModal(), handleAddFriend(), handleQuickAddPeer(), handleRemoveFriend(), FriendsModalProps, MASCOT_QUOTES, MascotAvatarSvg(), ThemeMascotCompanion() (+53 more)

### Community 5 - "FocusSanctuaryModal.tsx"
Cohesion: 0.17
Nodes (17): FocusSanctuaryModal(), applyDurationMinutes(), clampMinutes(), handleApplyCustomYoutube(), toggleMuteAll(), updateChannel(), evaluateSpeciesAvailability(), getTreeSpeciesSpec() (+9 more)

### Community 6 - "AiAdvisorView.tsx"
Cohesion: 0.19
Nodes (14): AiAdvisorViewProps, PROFESSIONAL_PROMPTS, STUDENT_PROMPTS, TermPlannerModalProps, ACTIVE_RECALL_CHECKLIST, buildScienceSystemPrompt(), SCIENCE_METHODS, ScienceMethod (+6 more)

### Community 7 - "ProfileView"
Cohesion: 0.17
Nodes (13): BlockModal(), handleSubmit(), normalizeExternalUrl(), ProfileView(), handleAddFixed(), handleAddMonthly(), handleAddShift(), toggleHabitDay() (+5 more)

### Community 8 - "date.ts"
Cohesion: 0.14
Nodes (29): handleExportCalendarIcs(), TermPlannerModal(), handleSubmit(), computeOverlapLayout(), matchesPillarFilter(), PILLAR_FILTERS, PillarFilterId, TimelineView() (+21 more)

### Community 9 - "TreeCustomizerStudio.tsx"
Cohesion: 0.14
Nodes (29): GUIDE_STEPS, TreeArtworkSvg(), TreeBaseSvg(), TreeCustomizerStudio(), handleCycleStyle(), handlePlantPreviewStarter(), handleSaveTree(), updateConfig() (+21 more)

### Community 10 - "generateBalancedWeekSchedule"
Cohesion: 0.24
Nodes (12): handleApplySmartImport(), handleAutoGenerateWeek(), handleConfirmTermPlan(), buildManualIntervalsByDate(), getDayOfWeek(), getWeekOfMonth(), sortTimelineBlocks(), generateBalancedWeekSchedule() (+4 more)

### Community 11 - "index.ts"
Cohesion: 0.07
Nodes (41): BlockModalDraft, BlockModalProps, CATEGORIES, QUICK_DURATIONS, AVATAR_COLORS, handleSendTestDigest(), ACCENT_KEYS, CommunityRoadmapTemplate (+33 more)

### Community 12 - "AdminView.tsx"
Cohesion: 0.15
Nodes (24): AdminView(), handleDeleteUser(), handleSaveAnnouncement(), handleToggleBan(), handleTogglePlan(), handleToggleRole(), AdminViewProps, loadDemoOrders() (+16 more)

### Community 13 - "roadmapShare.ts"
Cohesion: 0.39
Nodes (7): LessonResource, decodeSharedRoadmapParam(), encodeRoadmapToShareUrl(), extractSharedRoadmapFromWindow(), fromBase64Url(), SharedRoadmapPayload, toBase64Url()

### Community 14 - "RewardsView.tsx"
Cohesion: 0.16
Nodes (16): findNextAvailableSlot(), handleAddCustomReward(), handleDeleteReward(), handleRedeemReward(), handleScheduleLesson(), RewardsView, EMOJI_CHOICES, RewardsView() (+8 more)

### Community 15 - "UserAccount"
Cohesion: 0.14
Nodes (26): AuthScreenProps, FocusRoomHubViewProps, FreeSlotModalProps, GuestWizardModalProps, LibraryViewProps, OverviewViewProps, ProfileViewProps, RoadmapViewProps (+18 more)

### Community 16 - "getTodayKey"
Cohesion: 0.19
Nodes (21): handleTextFileUpload(), analyzeExternalInputWithAi(), detectTermDatesFromText(), EXTERNAL_AI_PROMPT_TEMPLATE, extractUrls(), extractYouTubeEmbedUrl(), ImportIntent, inferCategoryFromText() (+13 more)

### Community 17 - "v4.test.ts"
Cohesion: 0.06
Nodes (35): 1. Thông tin chung & URL Pháp lý (Bắt buộc trên mọi Store), 2. Chrome Web Store & Microsoft Edge Add-ons ($5 / $0), 3. Google Play Store — Android ($25 1 lần trọn đời), 4. Product Hunt & Web Directories ($0 Miễn phí), 5. 3 Kịch bản Video Ngắn 30s Viral (TikTok / Reels / Threads), Checklist vượt vòng Closed Testing 12 Tester / 14 Ngày (Tài khoản cá nhân mới), Cách xuất file `.aab` ký phát hành từ project Capacitor đã dựng sẵn, Gói tải lên trực tiếp (+27 more)

### Community 18 - "awardPoints"
Cohesion: 0.29
Nodes (8): handleFinishSrsSession(), handleFocusSessionCompleted(), handleQuizCompleted(), handleToggleBlockComplete(), handleToggleLessonComplete(), launchCelebrationConfetti(), awardPoints(), calculateBlockPoints()

### Community 19 - "package.json"
Cohesion: 0.15
Nodes (13): dependencies, @capacitor/core@^9.2.0, @capacitor/local-notifications@^9.0.0, @capacitor/status-bar@^9.0.2, @google/genai@^3.9.0, lucide-react@^1.91.0, pdfjs-dist@^6.5.438, react@^19.3.1 (+5 more)

### Community 20 - "OverviewView.tsx"
Cohesion: 0.17
Nodes (16): CATEGORY_DOT_COLORS, CHRONO_LABEL, EnergyWaveChart(), EnergyWaveChartProps, getEnergyLevelAtHour(), LiveNowBanner(), OverviewView(), PillarRingsCard() (+8 more)

### Community 21 - "devDependencies"
Cohesion: 0.11
Nodes (24): description, devDependencies, @capacitor/android@^9.2.0, tailwindcss@^4.3.5, @tailwindcss/vite@^4.3.5, @types/react@^19.3.3, @types/react-dom@^19.3.0, typescript@^7.0.2 (+16 more)

### Community 22 - "FocusSanctuaryModal.tsx"
Cohesion: 0.14
Nodes (14): CUSTOM_QUICK_PICKS, DURATION_PRESETS, FocusSanctuaryModalProps, SessionChecklistItem, TreeCustomizerStudioProps, AMBIENT_CHANNELS, AmbientChannelId, AmbientChannelMeta (+6 more)

### Community 23 - "AuthScreen.tsx"
Cohesion: 0.16
Nodes (17): AuthScreen(), handleForgotPassword(), handleGoogleLogin(), handleLogin(), handleQuickEnter(), handleRecheckGoogleStatus(), handleRegister(), GoogleLogoMark() (+9 more)

### Community 24 - "ai.ts"
Cohesion: 0.20
Nodes (15): AiRequestBody, ALLOWED_ACTIONS, ALLOWED_MODELS, CACHEABLE_ACTIONS, checkGuestIpQuota(), getHashedClientIp(), getLocalTodayKey(), getServiceSupabase() (+7 more)

### Community 25 - "UpgradeModal.tsx"
Cohesion: 0.15
Nodes (19): handleAiUsed(), UpgradeModal, DEMO_ORDERS_STORAGE_KEY, UpgradeModal(), UpgradeModalProps, DemoPaymentOrder, PlanTier, ProPlanCode (+11 more)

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
Cohesion: 0.23
Nodes (18): createCustomUserWorkspaceData(), createDefaultWorkShifts(), createDemoWorkspaceData(), adminDeleteLocalUser(), AVATAR_COLORS, ensureDefaultAccounts(), fetchLocalUsersForAdmin(), getActiveSessionAccount() (+10 more)

### Community 31 - "cloudService.ts"
Cohesion: 0.16
Nodes (15): loadUsers(), fetchAllCloudUsersForAdmin(), GoogleOAuthStatus, hydrateSyncedExtrasToLocal(), hydrateWorkspaceData(), mapCloudAccount(), normalizeAvatarColor(), VALID_COLORS (+7 more)

### Community 32 - "guestMode.ts"
Cohesion: 0.16
Nodes (16): GuestWizardModal(), handleGenerateAndEnter(), instantiateCommunityTemplate(), SyncStatus, useCloudWorkspaceSync(), collectLocalExtrasForCloud(), fetchActiveCloudSession(), saveCloudWorkspace() (+8 more)

### Community 33 - "createId"
Cohesion: 0.13
Nodes (26): handleAppendAiMessages(), handleBookCommonSlot(), handleDuplicateBlockTomorrow(), AiAdvisorView(), handleGenerateRoadmap(), handleSend(), renderFormattedLine(), handleRecommendResources() (+18 more)

### Community 34 - "FreeSlotModal.tsx"
Cohesion: 0.12
Nodes (18): RFC-5545, FreeSlotModal(), handleAddDemoFriend(), handleAddFriend(), escapeIcsText(), exportBlocksToIcs(), formatIcsLocalDateTime(), formatIcsUtcStamp() (+10 more)

### Community 35 - "GuestWizardModal.tsx"
Cohesion: 0.17
Nodes (10): LandingPage, BillingCycle, DEMO_SCENARIOS, DemoScenarioId, FAQ_ITEMS, LandingPage(), LandingPageProps, PRO_BILLING (+2 more)

### Community 36 - "batchCourseBuilder.ts"
Cohesion: 0.18
Nodes (14): BatchCourseModal(), handleBuild(), handleFilesSelected(), BatchCourseModalProps, handleUploadFile(), PracticeExerciseSet, buildRoadmapFromDocuments(), cleanFileTitle() (+6 more)

### Community 37 - "StudyNowModal"
Cohesion: 0.27
Nodes (13): finishFocusSession(), getAllResources(), StudyNowModal(), commitLessonUpdate(), handleAddResource(), handleAttachRecommended(), handleDeleteResource(), handleGeneratePractice() (+5 more)

### Community 38 - "CommandPaletteModal.tsx"
Cohesion: 0.36
Nodes (6): CommandPaletteModal(), CommandPaletteModalProps, NavTab, capitalizeFirst(), inferCategory(), parseNaturalQuickTask()

### Community 39 - "react"
Cohesion: 0.17
Nodes (15): lucide-react, react, QUICK_TEMPLATES, DURATION_OPTIONS, HANGOUT_PRESETS, HangoutModal(), HangoutModalProps, Modal() (+7 more)

### Community 41 - "manifest.json"
Cohesion: 0.18
Nodes (10): chrome_url_overrides, newtab, description, icons, 128, 16, 48, manifest_version (+2 more)

### Community 42 - "newtab.js"
Cohesion: 0.21
Nodes (11): loadTasks(), playChime(), renderTasks(), renderTimer(), savedTheme, saveTasks(), startPauseBtn, syncTimerTick() (+3 more)

### Community 43 - "react"
Cohesion: 0.18
Nodes (4): react-dom@^19.3.1, react-dom, ErrorBoundary, ErrorBoundaryState

### Community 45 - "SmartImportView"
Cohesion: 0.22
Nodes (4): SmartImportView(), handleAnalyze(), handleImageFile(), handlePasteImage()

### Community 46 - "referral.ts"
Cohesion: 0.15
Nodes (15): handleAuthenticated(), handleDeleteCurrentAccount(), handleLogout(), handleUpdateAccount(), deleteCurrentCloudAccount(), signOutCloudAccount(), getAccounts(), clearGuestSession() (+7 more)

### Community 47 - "PathFlow (`study-timeline-app`) — Agent Skill Routing Rules"
Cohesion: 0.33
Nodes (5): 1. Codebase Exploration & Architecture → `graphify`, 2. UI / UX, Styling, Layouts & Components → `ui-ux-pro-max`, 3. Non-Trivial Features, Refactors & Bug Fixes → `superpowers`, 4. Keep Code Minimal & Avoid Bloat → `ponytail`, PathFlow (`study-timeline-app`) — Agent Skill Routing Rules

### Community 48 - "LibraryView.tsx"
Cohesion: 0.29
Nodes (11): IndexedLibraryItem, LibraryFilter, LibraryView(), ActiveRecallCard, DueFlashcardItem, escapeHtml(), exportFlashcardsCsv(), exportFlashcardsDocument() (+3 more)

### Community 49 - "focusGarden.ts"
Cohesion: 0.15
Nodes (17): ISLAND_SLOTS, IslandPetSvg(), LivingGardenScene(), LivingGardenSceneProps, PET_SLOTS, VectorTree(), DEFAULT_FREE_SPECIES, FocusGardenTree (+9 more)

### Community 50 - "scheduler.ts"
Cohesion: 0.11
Nodes (27): handleConfirmHangout(), LiveNowBannerProps, PillarRingsCardProps, PositionedBlock, EXAMPLE_PROMPTS, SpeechRecognitionLike, VoiceReplannerModal(), runAnalysis() (+19 more)

### Community 51 - "seedData.ts"
Cohesion: 0.47
Nodes (6): NewUserOnboardingConfig, CloudRegisterPayload, FocusStyle, UserMode, RegisterPayload, GuestWizardInput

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

### Community 60 - "@capacitor/cli"
Cohesion: 0.50
Nodes (3): config, @capacitor/cli@^9.2.0, @capacitor/cli

## Knowledge Gaps
- **1 isolated node(s):** `RFC-5545`
  These have ≤1 connection - possible missing edges or undocumented components. (Counts symbols only; 301 node(s) total have ≤1 connection when file, concept and rationale nodes are included.)
- **13 thin communities (<3 nodes) omitted from report** — run `graphify query` to explore isolated nodes.

## Suggested Questions
_Questions this graph is uniquely positioned to answer:_

- **Why does `createId()` connect `createId` to `RoadmapView`, `studyStudioService.ts`, `App.tsx`, `ProfileView`, `date.ts`, `generateBalancedWeekSchedule`, `index.ts`, `AdminView.tsx`, `roadmapShare.ts`, `RewardsView.tsx`, `getTodayKey`, `awardPoints`, `UpgradeModal.tsx`, `accounts.ts`, `guestMode.ts`, `batchCourseBuilder.ts`, `StudyNowModal`, `CommandPaletteModal.tsx`, `LibraryView.tsx`, `scheduler.ts`, `handleUnlockGardenItem`?**
  _High betweenness centrality (0.045) - this node is a cross-community bridge._
- **What connects `RFC-5545` to the rest of the system?**
  _1 weakly-connected nodes found - possible documentation gaps or missing edges._
- **Should `RoadmapView` be split into smaller, more focused modules?**
  _Cohesion score 0.13071895424836602 - nodes in this community are weakly interconnected._
- **Why does `react` connect `react` to `studyStudioService.ts`, `App.tsx`, `FocusRoomHubView.tsx`, `themeEngine.ts`, `AiAdvisorView.tsx`, `date.ts`, `TreeCustomizerStudio.tsx`, `index.ts`, `AdminView.tsx`, `RewardsView.tsx`, `UserAccount`, `v4.test.ts`, `package.json`, `OverviewView.tsx`, `devDependencies`, `FocusSanctuaryModal.tsx`, `AuthScreen.tsx`, `UpgradeModal.tsx`, `guestMode.ts`, `createId`, `GuestWizardModal.tsx`, `batchCourseBuilder.ts`, `CommandPaletteModal.tsx`, `react`, `LibraryView.tsx`, `focusGarden.ts`, `scheduler.ts`?**
  _High betweenness centrality (0.042) - this node is a cross-community bridge._
- **Should `studyStudioService.ts` be split into smaller, more focused modules?**
  _Cohesion score 0.09608843537414966 - nodes in this community are weakly interconnected._
- **Why does `App()` connect `App.tsx` to `studyStudioService.ts`, `FocusRoomHubView.tsx`, `themeEngine.ts`, `ProfileView`, `date.ts`, `generateBalancedWeekSchedule`, `AdminView.tsx`, `roadmapShare.ts`, `RewardsView.tsx`, `awardPoints`, `OverviewView.tsx`, `AuthScreen.tsx`, `UpgradeModal.tsx`, `accounts.ts`, `guestMode.ts`, `createId`, `GuestWizardModal.tsx`, `react`, `react`, `referral.ts`, `scheduler.ts`, `handleUnlockGardenItem`?**
  _High betweenness centrality (0.041) - this node is a cross-community bridge._
- **Should `App.tsx` be split into smaller, more focused modules?**
  _Cohesion score 0.056866303690260134 - nodes in this community are weakly interconnected._