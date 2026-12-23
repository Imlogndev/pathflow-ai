import React, { useEffect, useState } from 'react';
import {
  Check,
  Copy,
  Crown,
  Flame,
  HeartHandshake,
  LogIn,
  Plus,
  Sparkles,
  Users,
} from 'lucide-react';
import {
  buildDuoIslandInviteUrl,
  createDuoIslandLocal,
  DUO_ISLAND_DECOR_CATALOG,
  DuoIslandDecorId,
  DuoIslandState,
  evaluateIslandMistState,
  fetchUserDuoIslandsFromCloud,
  getDuoIslandLimits,
  joinDuoIslandCloud,
  loadUserDuoIslandsLocal,
  syncDuoIslandToCloud,
  toggleDuoIslandDecorLocal,
} from '../utils/duoIsland';
import { LivingGardenScene } from './LivingGardenScene';

interface DuoIslandPanelProps {
  userId: string;
  displayName: string;
  isPro: boolean;
  fullUnlock: boolean;
  onOpenSanctuary: () => void;
  onOpenUpgrade?: () => void;
  onNotify: (text: string, type?: 'success' | 'error') => void;
}

export const DuoIslandPanel: React.FC<DuoIslandPanelProps> = ({
  userId,
  displayName,
  isPro,
  fullUnlock,
  onOpenSanctuary,
  onOpenUpgrade,
  onNotify,
}) => {
  const [islands, setIslands] = useState<DuoIslandState[]>(() =>
    loadUserDuoIslandsLocal(userId)
  );
  const [selectedId, setSelectedId] = useState<string | null>(
    () => loadUserDuoIslandsLocal(userId)[0]?.id ?? null
  );
  const [newName, setNewName] = useState('');
  const [joinCodeInput, setJoinCodeInput] = useState('');
  const [copiedCode, setCopiedCode] = useState<string | null>(null);

  const limits = getDuoIslandLimits(isPro, fullUnlock);

  useEffect(() => {
    let active = true;
    const refresh = () => {
      const list = loadUserDuoIslandsLocal(userId);
      if (active) {
        setIslands(list);
        if (!selectedId && list[0]) setSelectedId(list[0].id);
      }
    };
    window.addEventListener('pathflow:duo-island-updated', refresh);
    void fetchUserDuoIslandsFromCloud(userId).then((list) => {
      if (active && list.length > 0) {
        setIslands(list);
        setSelectedId((prev) => prev ?? list[0].id);
      }
    });
    return () => {
      active = false;
      window.removeEventListener('pathflow:duo-island-updated', refresh);
    };
  }, [userId, selectedId]);

  const activeIsland = islands.find((i) => i.id === selectedId) ?? islands[0] ?? null;

  const handleCreateIsland = (e: React.FormEvent) => {
    e.preventDefault();
    const res = createDuoIslandLocal({
      ownerId: userId,
      ownerName: displayName,
      name: newName || `Đảo Đôi của ${displayName}`,
      isPro,
      fullUnlock,
    });
    if (!res.ok || !res.island) {
      onNotify(res.error || 'Không thể tạo Đảo Chung lúc này.', 'error');
      return;
    }
    void syncDuoIslandToCloud(res.island);
    const list = loadUserDuoIslandsLocal(userId);
    setIslands(list);
    setSelectedId(res.island.id);
    setNewName('');
    onNotify(`💞 Đã tạo Đảo Chung "${res.island.name}" — gửi mã ${res.island.code} cho bạn thân ngay!`);
  };

  const handleJoinIsland = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!joinCodeInput.trim()) return;
    const res = await joinDuoIslandCloud(joinCodeInput, { id: userId, name: displayName });
    if (!res.ok || !res.island) {
      onNotify(res.error || 'Không thể tham gia Đảo Chung.', 'error');
      return;
    }
    const list = loadUserDuoIslandsLocal(userId);
    setIslands(list);
    setSelectedId(res.island.id);
    setJoinCodeInput('');
    onNotify(`🎉 Đã ghép đôi thành công vào "${res.island.name}"!`);
  };

  const handleCopyInvite = async (code: string) => {
    const link = buildDuoIslandInviteUrl(code);
    try {
      await navigator.clipboard.writeText(link);
      setCopiedCode(code);
      setTimeout(() => setCopiedCode(null), 2000);
      onNotify(`Đã sao chép link mời Đảo Chung (${code})!`);
    } catch {
      onNotify(`Mã mời Đảo Chung: ${code}`);
    }
  };

  const handleToggleDecor = (decorId: DuoIslandDecorId) => {
    if (!activeIsland) return;
    if (!limits.canUseDecorations) {
      onNotify('Vật phẩm trang trí Đảo Chung dành riêng cho gói Pro!', 'error');
      onOpenUpgrade?.();
      return;
    }
    const updated = toggleDuoIslandDecorLocal(activeIsland.id, decorId);
    if (updated) {
      void syncDuoIslandToCloud(updated);
      setIslands(loadUserDuoIslandsLocal(userId));
    }
  };

  return (
    <div className="space-y-4">
      {/* Header & Plan Quota Strip */}
      <div className="flex flex-wrap items-center justify-between gap-2">
        <div>
          <h2 className="text-base sm:text-lg font-bold text-zinc-900 dark:text-zinc-100 flex items-center gap-2">
            <HeartHandshake className="w-5 h-5 text-rose-500" />
            <span>Đảo Chung (Co-op Duo Island)</span>
          </h2>
          <p className="text-xs text-zinc-500 dark:text-zinc-400 mt-0.5">
            Học cùng bạn thân / người yêu — mỗi phiên Focus của bất kỳ ai đều trồng cây lên chung hòn đảo và giữ chuỗi Duo Streak dịu dàng!
          </p>
        </div>
        <span className="px-2.5 py-1 rounded-full text-[11px] font-bold bg-indigo-50 dark:bg-indigo-500/15 text-indigo-700 dark:text-indigo-300 border border-indigo-200/70 dark:border-indigo-500/30 whitespace-nowrap">
          {isPro || fullUnlock
            ? `Pro · ${islands.length}/${limits.maxIslands} Đảo (tối đa 5 người)`
            : `Free · ${islands.length}/${limits.maxIslands} Đảo Đôi (tối đa 2 người)`}
        </span>
      </div>

      {/* Island Switcher Pills (if user has multiple Pro islands) */}
      {islands.length > 1 && (
        <div className="flex flex-wrap gap-1.5">
          {islands.map((isl) => (
            <button
              key={isl.id}
              type="button"
              onClick={() => setSelectedId(isl.id)}
              className={`px-3 py-1.5 rounded-xl text-xs font-bold border transition-colors ${
                activeIsland?.id === isl.id
                  ? 'bg-rose-500 border-rose-500 text-white'
                  : 'bg-zinc-50 dark:bg-zinc-950 border-zinc-200 dark:border-zinc-800 text-zinc-700 dark:text-zinc-300'
              }`}
            >
              💞 {isl.name} ({isl.members.length}/{isl.maxMembers})
            </button>
          ))}
        </div>
      )}

      {/* Active Duo Island Canvas */}
      {activeIsland && (() => {
        const mist = evaluateIslandMistState(activeIsland);
        return (
          <div className="space-y-3">
            <div className="p-3.5 rounded-2xl border border-rose-200/80 dark:border-rose-500/30 bg-rose-50/50 dark:bg-rose-950/20 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
              <div className="space-y-1 min-w-0">
                <div className="flex flex-wrap items-center gap-2">
                  <span className="text-sm font-extrabold text-zinc-900 dark:text-white">
                    {activeIsland.name}
                  </span>
                  <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full text-[10px] font-bold bg-amber-100 dark:bg-amber-500/20 text-amber-800 dark:text-amber-200">
                    <Flame className="w-3 h-3 text-amber-500" />
                    Duo Streak: {activeIsland.streakDays} ngày
                  </span>
                  <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full text-[10px] font-semibold bg-white/80 dark:bg-zinc-900 border border-zinc-200 dark:border-zinc-700 text-zinc-700 dark:text-zinc-200">
                    <Users className="w-3 h-3 text-emerald-500" />
                    {activeIsland.members.map((m) => m.name).join(' · ')} ({activeIsland.members.length}/{activeIsland.maxMembers})
                  </span>
                </div>
                <p className="text-[11px] text-zinc-600 dark:text-zinc-300">{mist.label}</p>
              </div>

              <button
                type="button"
                onClick={() => handleCopyInvite(activeIsland.code)}
                className="px-3.5 py-2 rounded-xl bg-zinc-900 dark:bg-white text-white dark:text-zinc-950 text-xs font-bold inline-flex items-center gap-1.5 shrink-0 whitespace-nowrap"
              >
                {copiedCode === activeIsland.code ? (
                  <>
                    <Check className="w-3.5 h-3.5 text-emerald-400" />
                    Đã chép link mời
                  </>
                ) : (
                  <>
                    <Copy className="w-3.5 h-3.5" />
                    Mời bạn ({activeIsland.code})
                  </>
                )}
              </button>
            </div>

            <LivingGardenScene
              userId={userId}
              fullUnlock={fullUnlock}
              onOpenSanctuary={onOpenSanctuary}
              overrideTrees={activeIsland.trees}
              hasMist={mist.hasMist}
              decorations={activeIsland.decorations}
              headerBadge={`💞 ĐẢO CHUNG · ${activeIsland.code}`}
              headerTitle={`${activeIsland.name} · ${activeIsland.trees.length} cây đã trồng chung`}
            />

            {/* Pro Duo Island Decorations Strip */}
            <div className="p-3 rounded-2xl border border-zinc-200/80 dark:border-zinc-800 bg-zinc-50/70 dark:bg-zinc-950/60 flex flex-wrap items-center justify-between gap-2">
              <span className="text-[11px] font-bold text-zinc-600 dark:text-zinc-300 flex items-center gap-1.5">
                <Crown className="w-3.5 h-3.5 text-amber-500" />
                Vật phẩm Đảo Chung {limits.canUseDecorations ? '(Đã mở)' : '(Pro)'}:
              </span>
              <div className="flex flex-wrap gap-1.5">
                {DUO_ISLAND_DECOR_CATALOG.map((d) => {
                  const active = activeIsland.decorations.includes(d.id);
                  return (
                    <button
                      key={d.id}
                      type="button"
                      onClick={() => handleToggleDecor(d.id)}
                      className={`px-2.5 py-1 rounded-lg text-[11px] font-semibold border transition-colors ${
                        active
                          ? 'bg-emerald-50 dark:bg-emerald-500/20 border-emerald-400 text-emerald-700 dark:text-emerald-200'
                          : 'bg-white dark:bg-zinc-900 border-zinc-200 dark:border-zinc-700 text-zinc-600 dark:text-zinc-300'
                      }`}
                    >
                      {d.emoji} {d.label}
                    </button>
                  );
                })}
              </div>
            </div>
          </div>
        );
      })()}

      {/* Create New Island / Join by Invite Code */}
      <div className="grid grid-cols-1 md:grid-cols-2 gap-3 pt-1">
        <form
          onSubmit={handleCreateIsland}
          className="p-4 rounded-2xl border border-zinc-200/80 dark:border-zinc-800 bg-zinc-50/60 dark:bg-zinc-950/60 space-y-2.5"
        >
          <p className="text-xs font-bold text-zinc-900 dark:text-zinc-100 flex items-center gap-1.5">
            <Sparkles className="w-3.5 h-3.5 text-indigo-500" />
            Tạo Đảo Chung mới
          </p>
          <div className="flex items-center gap-2">
            <input
              type="text"
              value={newName}
              onChange={(e) => setNewName(e.target.value)}
              placeholder="VD: Đảo Đôi Ôn Thi Cuối Kỳ..."
              className="flex-1 min-w-0 px-3 py-2 rounded-xl border border-zinc-200 dark:border-zinc-700 bg-white dark:bg-zinc-900 text-xs"
            />
            <button
              type="submit"
              className="px-3.5 py-2 rounded-xl bg-indigo-600 hover:bg-indigo-700 text-white text-xs font-bold inline-flex items-center gap-1 whitespace-nowrap shrink-0"
            >
              <Plus className="w-3.5 h-3.5" />
              Tạo đảo
            </button>
          </div>
        </form>

        <form
          onSubmit={handleJoinIsland}
          className="p-4 rounded-2xl border border-zinc-200/80 dark:border-zinc-800 bg-zinc-50/60 dark:bg-zinc-950/60 space-y-2.5"
        >
          <p className="text-xs font-bold text-zinc-900 dark:text-zinc-100 flex items-center gap-1.5">
            <LogIn className="w-3.5 h-3.5 text-emerald-500" />
            Ghép đôi bằng Mã / Link mời
          </p>
          <div className="flex items-center gap-2">
            <input
              type="text"
              value={joinCodeInput}
              onChange={(e) => setJoinCodeInput(e.target.value)}
              placeholder="Dán mã ISLAND-... hoặc link mời"
              className="flex-1 min-w-0 px-3 py-2 rounded-xl border border-zinc-200 dark:border-zinc-700 bg-white dark:bg-zinc-900 text-xs"
            />
            <button
              type="submit"
              className="px-3.5 py-2 rounded-xl bg-emerald-600 hover:bg-emerald-500 text-white text-xs font-bold whitespace-nowrap shrink-0"
            >
              Tham gia
            </button>
          </div>
        </form>
      </div>
    </div>
  );
};
