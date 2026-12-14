import { AccentColor, AppData, FocusStyle, UserAccount, UserMode } from '../types';
import {
  createCustomUserWorkspaceData,
  createSE21A01WorkspaceData,
} from '../data/seedData';
import { supabase } from './supabaseClient';

export interface CloudRegisterPayload {
  email: string;
  password: string;
  displayName: string;
  roleTitle: string;
  userMode?: UserMode;
  focusStyle: FocusStyle;
  targetShiftsPerWeek: number;
  workStartMinute?: number;
  workEndMinute?: number;
  workingDays?: number[];
  initialGoalTitle: string;
  useSE21Template?: boolean;
}

interface WorkspaceRow {
  user_id: string;
  display_name: string;
  role_title: string;
  avatar_color: string;
  data: Partial<AppData>;
  created_at: string;
}

const VALID_COLORS: AccentColor[] = [
  'indigo',
  'emerald',
  'sky',
  'violet',
  'amber',
  'rose',
];

function normalizeAvatarColor(raw?: string): AccentColor {
  return VALID_COLORS.includes(raw as AccentColor) ? (raw as AccentColor) : 'indigo';
}

function mapCloudAccount(
  userId: string,
  email: string,
  displayName?: string,
  roleTitle?: string,
  avatarColor?: string,
  createdAt?: string
): UserAccount {
  const handle = email.split('@')[0] || 'user';
  return {
    id: userId,
    username: handle,
    displayName: displayName?.trim() || handle,
    roleTitle: roleTitle?.trim() || 'Thành viên PathFlow',
    passwordHash: 'cloud_auth',
    avatarColor: normalizeAvatarColor(avatarColor),
    createdAt: createdAt ?? new Date().toISOString(),
  };
}

function hydrateWorkspaceData(raw: Partial<AppData> | undefined, account: UserAccount): AppData {
  if (raw && raw.profile && Array.isArray(raw.roadmaps) && Array.isArray(raw.timelineBlocks)) {
    return {
      version: raw.version ?? 2,
      profile: raw.profile,
      roadmaps: raw.roadmaps,
      timelineBlocks: raw.timelineBlocks,
      aiSettings: raw.aiSettings ?? {
        geminiApiKey: '',
        model: 'gemini-3.8-flash',
      },
      aiMessages: Array.isArray(raw.aiMessages) ? raw.aiMessages : [],
      theme: raw.theme === 'dark' ? 'dark' : 'light',
    };
  }
  return createCustomUserWorkspaceData({
    displayName: account.displayName,
    roleTitle: account.roleTitle,
    focusStyle: 'balanced',
    targetShiftsPerWeek: 4,
    initialGoalTitle: 'Lộ trình học tập cá nhân',
    initialGoalCategory: 'Học tập',
  });
}

export async function fetchActiveCloudSession(): Promise<{
  account: UserAccount;
  data: AppData;
} | null> {
  if (!supabase) return null;
  const {
    data: { session },
  } = await supabase.auth.getSession();

  if (!session?.user) return null;
  const user = session.user;
  const meta = (user.user_metadata ?? {}) as Record<string, string | undefined>;

  const { data: row } = await supabase
    .from('user_workspaces')
    .select('*')
    .eq('user_id', user.id)
    .maybeSingle<WorkspaceRow>();

  const account = mapCloudAccount(
    user.id,
    user.email ?? 'user@pathflow.app',
    row?.display_name || meta.display_name,
    row?.role_title || meta.role_title,
    row?.avatar_color || meta.avatar_color,
    row?.created_at || user.created_at
  );

  if (row) {
    return {
      account,
      data: hydrateWorkspaceData(row.data, account),
    };
  }

  // First login after email confirmation: initialize workspace row
  const starterData =
    meta.use_se21_template === 'true'
      ? createSE21A01WorkspaceData()
      : createCustomUserWorkspaceData({
          displayName: account.displayName,
          roleTitle: account.roleTitle,
          userMode: (meta.user_mode as UserMode) || 'professional',
          focusStyle: (meta.focus_style as FocusStyle) || 'balanced',
          targetShiftsPerWeek: Number(meta.target_shifts) || 4,
          workStartMinute: Number(meta.work_start) || 8 * 60 + 30,
          workEndMinute: Number(meta.work_end) || 17 * 60 + 30,
          initialGoalTitle: meta.initial_goal || 'Kế hoạch Công việc & Phát triển cá nhân',
          initialGoalCategory: meta.user_mode === 'student' ? 'Học tập' : 'Công việc & Sự nghiệp',
        });

  await saveCloudWorkspace(account, starterData);
  return { account, data: starterData };
}

export async function signInCloudAccount(
  email: string,
  password: string
): Promise<
  | { ok: true; account: UserAccount; data: AppData }
  | { ok: false; error: string }
> {
  if (!supabase) {
    return { ok: false, error: 'Chưa cấu hình kết nối Supabase.' };
  }

  const { error } = await supabase.auth.signInWithPassword({
    email: email.trim(),
    password,
  });

  if (error) {
    return {
      ok: false,
      error:
        error.message === 'Invalid login credentials'
          ? 'Email hoặc mật khẩu chưa chính xác.'
          : error.message === 'Email not confirmed'
          ? 'Email chưa được xác nhận. Vui lòng kiểm tra hộp thư của bạn.'
          : error.message,
    };
  }

  const loaded = await fetchActiveCloudSession();
  if (!loaded) {
    return { ok: false, error: 'Không thể tải không gian làm việc từ Cloud.' };
  }
  return { ok: true, account: loaded.account, data: loaded.data };
}

export async function signUpCloudAccount(
  payload: CloudRegisterPayload
): Promise<
  | { ok: true; account: UserAccount; data: AppData; needsEmailConfirmation?: false }
  | { ok: true; needsEmailConfirmation: true; message: string }
  | { ok: false; error: string }
> {
  if (!supabase) {
    return { ok: false, error: 'Chưa cấu hình kết nối Supabase.' };
  }
  if (payload.password.length < 6) {
    return { ok: false, error: 'Mật khẩu tài khoản Cloud cần tối thiểu 6 ký tự.' };
  }

  const avatarColor = VALID_COLORS[Math.floor(Math.random() * VALID_COLORS.length)];
  const redirectOrigin =
    typeof window !== 'undefined' ? window.location.origin : 'https://pathflower.vercel.app';
  const { data: authData, error } = await supabase.auth.signUp({
    email: payload.email.trim(),
    password: payload.password,
    options: {
      emailRedirectTo: redirectOrigin,
      data: {
        display_name: payload.displayName.trim() || payload.email.split('@')[0],
        role_title: payload.roleTitle.trim() || 'Thành viên PathFlow',
        avatar_color: avatarColor,
        user_mode: payload.userMode ?? 'professional',
        focus_style: payload.focusStyle,
        target_shifts: String(payload.targetShiftsPerWeek),
        work_start: String(payload.workStartMinute ?? 8 * 60 + 30),
        work_end: String(payload.workEndMinute ?? 17 * 60 + 30),
        initial_goal: payload.initialGoalTitle.trim() || 'Kế hoạch Công việc & Phát triển cá nhân',
        use_se21_template: payload.useSE21Template ? 'true' : 'false',
      },
    },
  });

  if (error) {
    return { ok: false, error: error.message };
  }

  if (!authData.session || !authData.user) {
    return {
      ok: true,
      needsEmailConfirmation: true,
      message:
        'Đăng ký thành công! Vui lòng mở email của bạn để bấm xác nhận tài khoản rồi đăng nhập lại.',
    };
  }

  const account = mapCloudAccount(
    authData.user.id,
    authData.user.email ?? payload.email,
    payload.displayName,
    payload.roleTitle,
    avatarColor
  );

  const starterData = payload.useSE21Template
    ? createSE21A01WorkspaceData()
    : createCustomUserWorkspaceData({
        displayName: account.displayName,
        roleTitle: account.roleTitle,
        userMode: payload.userMode,
        focusStyle: payload.focusStyle,
        targetShiftsPerWeek: payload.targetShiftsPerWeek,
        workStartMinute: payload.workStartMinute,
        workEndMinute: payload.workEndMinute,
        workingDays: payload.workingDays,
        initialGoalTitle:
          payload.initialGoalTitle || 'Kế hoạch Công việc & Phát triển cá nhân',
        initialGoalCategory:
          payload.userMode === 'student' ? 'Học tập' : 'Công việc & Sự nghiệp',
      });

  await saveCloudWorkspace(account, starterData);
  return { ok: true, account, data: starterData };
}

export async function signOutCloudAccount(): Promise<void> {
  if (!supabase) return;
  await supabase.auth.signOut();
}

export async function saveCloudWorkspace(
  account: UserAccount,
  data: AppData
): Promise<boolean> {
  if (!supabase) return false;
  // Never persist personal browser API key in cloud database
  const sanitizedData: AppData = {
    ...data,
    aiSettings: {
      ...data.aiSettings,
      geminiApiKey: '',
    },
  };

  const { error } = await supabase.from('user_workspaces').upsert(
    {
      user_id: account.id,
      display_name: account.displayName,
      role_title: account.roleTitle,
      avatar_color: account.avatarColor,
      data: sanitizedData,
    },
    { onConflict: 'user_id' }
  );

  if (error) {
    console.error('Lỗi đồng bộ Cloud:', error.message);
    return false;
  }
  return true;
}

export async function uploadStudyFileToCloud(
  userId: string,
  file: File
): Promise<{ url: string; fileName: string } | null> {
  if (!supabase) return null;
  if (file.size > 15 * 1024 * 1024) {
    throw new Error('File vượt quá giới hạn 15MB.');
  }

  const safeName = file.name.replace(/[^a-zA-Z0-9._-]/g, '_');
  const path = `${userId}/${Date.now()}_${safeName}`;

  const { error } = await supabase.storage
    .from('study-resources')
    .upload(path, file, {
      upsert: false,
      contentType: file.type || undefined,
    });

  if (error) {
    throw new Error(`Lỗi upload file lên Cloud: ${error.message}`);
  }

  const { data } = supabase.storage.from('study-resources').getPublicUrl(path);
  return { url: data.publicUrl, fileName: file.name };
}
