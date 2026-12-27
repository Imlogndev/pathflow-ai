import React, { useState } from 'react';
import {
  Trophy,
  Flame,
  Gift,
  Plus,
  Trash2,
  Sparkles,
  CheckCircle2,
  CalendarPlus,
  History,
  Star,
  Copy,
  Check,
  Users,
  Crown,
  Trees,
  Lock,
} from 'lucide-react';
import { RewardItem, UserAccount, UserRewardsState } from '../types';
import { createId } from '../utils/date';
import { ensureRewardsState, getLevelInfo } from '../utils/rewards';
import {
  getEffectiveGardenUnlocks,
  ISLAND_PETS_CATALOG,
  IslandPetId,
  TREE_SPECIES_CATALOG,
  TreeSpeciesId,
} from '../utils/focusGarden';
import {
  getTotalShields,
  loadStreakFreezeState,
  STREAK_FREEZE_COST,
} from '../utils/streakFreeze';
import {
  buildReferralInviteUrl,
  generateReferralCode,
  hasUserClaimedReferral,
  REFERRAL_BONUS_POINTS,
  REFERRAL_PRO_TRIAL_DAYS,
} from '../utils/referral';

interface RewardsViewProps {
  account?: UserAccount;
  rewards?: UserRewardsState;
  onRedeemReward: (reward: RewardItem, addToTimelineToday: boolean) => void;
  onAddCustomReward: (reward: RewardItem) => void;
  onDeleteReward: (rewardId: string) => void;
  fullUnlock?: boolean;
  onClaimReferralCode?: (code: string) => void;
  onUnlockGardenItem?: (
    kind: 'species' | 'pet',
    itemId: TreeSpeciesId | IslandPetId,
    costPoints: number,
    label: string
  ) => void;
  onBuyStreakFreeze?: () => void;
  onNotify?: (text: string, type?: 'success' | 'error') => void;
}

const EMOJI_CHOICES = ['🎁', '🧋', '🎬', '🍜', '🎮', '🌿', '✈️', '📚', '🛍️', '🎧'];

export const RewardsView: React.FC<RewardsViewProps> = ({
  account,
  rewards,
  onRedeemReward,
  onAddCustomReward,
  onDeleteReward,
  fullUnlock = false,
  onClaimReferralCode,
  onUnlockGardenItem,
  onBuyStreakFreeze,
  onNotify,
}) => {
  const state = ensureRewardsState(rewards);
  const level = getLevelInfo(state.totalEarned);
  const [unlockTick, setUnlockTick] = useState(0);
  const [freezeBuyCooldown, setFreezeBuyCooldown] = useState(false);
  const gardenUnlocks = account
    ? getEffectiveGardenUnlocks(account.id, fullUnlock)
    : { unlockedSpecies: [], unlockedPets: [] };
  void unlockTick;

  const [adding, setAdding] = useState(false);
  const [title, setTitle] = useState('');
  const [description, setDescription] = useState('');
  const [costPoints, setCostPoints] = useState(200);
  const [durationMinutes, setDurationMinutes] = useState(90);
  const [emoji, setEmoji] = useState('🎁');
  const [scheduleOnRedeem, setScheduleOnRedeem] = useState(true);
  const [copiedRef, setCopiedRef] = useState(false);
  const [friendRefInput, setFriendRefInput] = useState('');

  const myRefCode = account ? generateReferralCode(account.username) : '';
  const myRefUrl = account ? buildReferralInviteUrl(account.username) : '';
  const alreadyClaimedRef = account ? hasUserClaimedReferral(account.id) : false;

  const handleCopyReferral = async () => {
    if (!myRefUrl) return;
    try {
      await navigator.clipboard.writeText(myRefUrl);
      setCopiedRef(true);
      onNotify?.(`Đã sao chép link mời bạn bè (${myRefCode})!`);
      setTimeout(() => setCopiedRef(false), 2400);
    } catch {
      onNotify?.('Hãy sao chép link mời thủ công.', 'error');
    }
  };

  const handleCreateReward = (e: React.FormEvent) => {
    e.preventDefault();
    if (!title.trim()) return;
    onAddCustomReward({
      id: createId('rw'),
      title: title.trim(),
      description: description.trim() || undefined,
      costPoints: Math.max(10, Math.min(10000, Number(costPoints) || 150)),
      category: 'custom',
      emoji,
      durationMinutes: durationMinutes > 0 ? durationMinutes : undefined,
    });
    setTitle('');
    setDescription('');
    setCostPoints(200);
    setAdding(false);
  };

  return (
    <div className="max-w-6xl mx-auto space-y-6">
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-3">
        <div>
          <div className="inline-flex items-center gap-1.5 text-xs font-medium text-amber-600 dark:text-amber-400">
            <Trophy className="w-3.5 h-3.5" />
            <span>Hệ thống động lực tích cực (Dopamine lành mạnh)</span>
          </div>
          <h1 className="text-2xl font-semibold tracking-tight text-zinc-900 dark:text-zinc-100 mt-0.5">
            Tích điểm &amp; Đổi thưởng
          </h1>
          <p className="text-sm text-zinc-500 dark:text-zinc-400 mt-0.5">
            Hoàn thành khung giờ Timeline, bài học và cột mốc để nhận điểm thưởng, nâng cấp độ và tự thưởng cho bản thân không áy náy.
          </p>
        </div>

        <button
          type="button"
          onClick={() => setAdding((v) => !v)}
          className="self-start sm:self-auto inline-flex items-center gap-1.5 px-3.5 py-2 rounded-lg text-xs font-medium whitespace-nowrap shrink-0 bg-zinc-900 dark:bg-zinc-100 text-white dark:text-zinc-900 hover:bg-zinc-800 dark:hover:bg-zinc-200 transition-colors"
        >
          <Plus className="w-4 h-4" />
          <span>Tự tạo phần thưởng mới</span>
        </button>
      </div>

      {/* Referral Viral Growth Card */}
      {account && (
        <div className="p-5 rounded-2xl border border-indigo-200/80 dark:border-indigo-500/30 bg-gradient-to-r from-indigo-50/80 via-white to-violet-50/70 dark:from-indigo-950/30 dark:via-zinc-900 dark:to-violet-950/20 flex flex-col lg:flex-row lg:items-center justify-between gap-4">
          <div className="space-y-1.5 max-w-xl">
            <div className="inline-flex items-center gap-1.5 text-[11px] font-semibold text-indigo-700 dark:text-indigo-300">
              <Users className="w-3.5 h-3.5" />
              <span>Mời bạn bè dùng PathFlow AI</span>
              <span className="px-2 py-0.5 rounded-full bg-amber-100 dark:bg-amber-500/20 text-amber-800 dark:text-amber-300 inline-flex items-center gap-1">
                <Crown className="w-3 h-3" />+{REFERRAL_PRO_TRIAL_DAYS} ngày Pro &amp; +{REFERRAL_BONUS_POINTS}đ
              </span>
            </div>
            <h2 className="text-sm font-semibold text-zinc-900 dark:text-zinc-100">
              Gửi mã <code className="px-1.5 py-0.5 rounded bg-white dark:bg-zinc-800 border border-indigo-200 dark:border-indigo-500/30 text-indigo-600 dark:text-indigo-300">{myRefCode}</code> cho bạn học hoặc đồng nghiệp
            </h2>
            <p className="text-xs text-zinc-600 dark:text-zinc-400">
              Người mới đăng ký qua link mời của bạn sẽ nhận ngay {REFERRAL_PRO_TRIAL_DAYS} ngày dùng thử PathFlow Pro và +{REFERRAL_BONUS_POINTS} điểm thưởng.
            </p>
          </div>

          <div className="flex flex-col sm:flex-row items-stretch sm:items-center gap-2 shrink-0">
            <button
              type="button"
              onClick={handleCopyReferral}
              className="px-3.5 py-2 rounded-xl text-xs font-semibold whitespace-nowrap shrink-0 bg-indigo-600 hover:bg-indigo-700 text-white transition-colors inline-flex items-center justify-center gap-1.5"
            >
              {copiedRef ? <Check className="w-3.5 h-3.5" /> : <Copy className="w-3.5 h-3.5" />}
              {copiedRef ? 'Đã chép link mời' : 'Sao chép Link mời'}
            </button>

            {onClaimReferralCode && !alreadyClaimedRef && (
              <div className="flex items-center gap-1.5">
                <input
                  type="text"
                  value={friendRefInput}
                  onChange={(e) => setFriendRefInput(e.target.value)}
                  placeholder="Nhập mã PF-..."
                  className="w-32 px-2.5 py-2 rounded-xl text-xs border border-zinc-200 dark:border-zinc-700 bg-white dark:bg-zinc-950 focus:outline-none focus:ring-2 focus:ring-indigo-500/30 uppercase"
                />
                <button
                  type="button"
                  onClick={() => {
                    if (!friendRefInput.trim()) return;
                    onClaimReferralCode(friendRefInput);
                    setFriendRefInput('');
                  }}
                  className="px-3 py-2 rounded-xl text-xs font-semibold border border-indigo-200 dark:border-indigo-500/40 bg-white dark:bg-zinc-900 text-indigo-700 dark:text-indigo-300 hover:bg-indigo-50 dark:hover:bg-indigo-500/15"
                >
                  Nhận quà
                </button>
              </div>
            )}
          </div>
        </div>
      )}

      {/* KPI Hero Cards */}
      <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
        <div className="rounded-xl border border-amber-200/80 dark:border-amber-500/30 bg-gradient-to-br from-amber-50/80 to-white dark:from-amber-950/30 dark:to-zinc-900/70 p-4 space-y-1">
          <p className="text-xs font-medium text-amber-700 dark:text-amber-300 flex items-center gap-1.5">
            <Sparkles className="w-3.5 h-3.5" />
            Điểm khả dụng để đổi thưởng
          </p>
          <p className="text-3xl font-bold tabular-nums text-zinc-900 dark:text-zinc-50">
            {state.points.toLocaleString('vi-VN')}
            <span className="text-xs font-medium text-amber-600 dark:text-amber-400 ml-1.5">
              điểm
            </span>
          </p>
          <p className="text-[11px] text-zinc-500 dark:text-zinc-400">
            Tổng đã tích lũy: {state.totalEarned.toLocaleString('vi-VN')} điểm
          </p>
        </div>

        <div className="rounded-xl border border-indigo-200/80 dark:border-indigo-500/30 bg-white dark:bg-zinc-900/70 p-4 space-y-2">
          <div className="flex items-center justify-between">
            <p className="text-xs font-medium text-indigo-600 dark:text-indigo-400 flex items-center gap-1.5">
              <Star className="w-3.5 h-3.5" />
              Cấp độ {level.level} · {level.title}
            </p>
            <span className="text-[11px] font-semibold tabular-nums text-zinc-500 whitespace-nowrap shrink-0">
              {level.currentXpInLevel}/{level.xpForNextLevel} XP
            </span>
          </div>
          <div className="h-2 w-full rounded-full bg-zinc-100 dark:bg-zinc-800 overflow-hidden">
            <div
              className="h-full rounded-full bg-indigo-500 transition-[width]"
              style={{ width: `${level.percent}%` }}
            />
          </div>
          <p className="text-[11px] text-zinc-500 dark:text-zinc-400">
            Còn {level.xpForNextLevel - level.currentXpInLevel} điểm để lên Cấp {level.level + 1}
          </p>
        </div>

        <div className="rounded-xl border border-rose-200/80 dark:border-rose-500/30 bg-white dark:bg-zinc-900/70 p-4 space-y-1">
          <p className="text-xs font-medium text-rose-600 dark:text-rose-400 flex items-center gap-1.5">
            <Flame className="w-3.5 h-3.5" />
            Chuỗi giữ nhịp (Streak)
          </p>
          <p className="text-3xl font-bold tabular-nums text-zinc-900 dark:text-zinc-50">
            {state.streakDays}
            <span className="text-xs font-medium text-rose-500 ml-1.5">ngày liên tiếp</span>
          </p>
          <p className="text-[11px] text-zinc-500 dark:text-zinc-400">
            Hoàn thành ≥1 việc/ngày nhận thưởng thêm +10 đến +50 điểm/ngày!
          </p>
        </div>
      </div>

      {/* Rules banner */}
      <div className="p-3.5 rounded-xl border border-zinc-200/80 dark:border-zinc-800 bg-zinc-50/70 dark:bg-zinc-900/50 flex flex-wrap items-center gap-x-5 gap-y-1.5 text-xs text-zinc-600 dark:text-zinc-300">
        <span className="font-semibold text-zinc-900 dark:text-zinc-100">Cách tích điểm tự động:</span>
        <span>• Hoàn thành khung giờ Timeline: <strong>+15–50đ</strong></span>
        <span>• Hoàn thành 1 bài học Lộ trình: <strong>+50đ</strong></span>
        <span>• Đạt mục tiêu 1 Giai đoạn: <strong>+150đ</strong></span>
        <span>• Chinh phục trọn 1 Lộ trình: <strong>+500đ</strong></span>
      </div>

      {/* Streak Freeze Shield Shop Card */}
      {account && onBuyStreakFreeze && (() => {
        const freezeState = loadStreakFreezeState(account.id);
        const shields = getTotalShields(freezeState);
        const canBuy = state.points >= STREAK_FREEZE_COST;
        return (
          <section className="p-4 sm:p-5 rounded-2xl border border-sky-200/80 dark:border-sky-500/30 bg-gradient-to-r from-sky-50/80 via-white to-indigo-50/60 dark:from-sky-950/25 dark:via-zinc-900 dark:to-indigo-950/20 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
            <div className="space-y-1">
              <p className="text-[11px] font-bold uppercase tracking-wider text-sky-700 dark:text-sky-300">
                🛡️ Khiên Giữ Chuỗi (Streak Freeze · Ngày nghỉ bù)
              </p>
              <h2 className="text-sm sm:text-base font-bold text-zinc-900 dark:text-zinc-100">
                Bạn đang có {shields} Khiên bảo vệ ({freezeState.freeShieldsAvailable} miễn phí/tuần + {freezeState.bonusShields} tích lũy)
              </h2>
              <p className="text-xs text-zinc-600 dark:text-zinc-400">
                Bận đột xuất 1 ngày sẽ tự động kích hoạt khiên giữ nguyên chuỗi Streak — không bao giờ trừ nhầm ngày bạn đã học!
              </p>
            </div>
            <button
              type="button"
              disabled={!canBuy || freezeBuyCooldown}
              onClick={() => {
                if (freezeBuyCooldown) return;
                setFreezeBuyCooldown(true);
                onBuyStreakFreeze();
                setUnlockTick((v) => v + 1);
                window.setTimeout(() => setFreezeBuyCooldown(false), 600);
              }}
              className="px-4 py-2.5 rounded-xl bg-sky-600 hover:bg-sky-700 disabled:opacity-45 text-white text-xs font-bold whitespace-nowrap shrink-0 transition-colors"
            >
              🛡️ Đổi thêm 1 Khiên (-{STREAK_FREEZE_COST}đ)
            </button>
          </section>
        );
      })()}

      {/* Forest-Style Unlock Shop: Rare Tree Species & Island Pets */}
      {account && onUnlockGardenItem && (
        <section className="p-5 rounded-2xl border border-emerald-200/80 dark:border-emerald-500/30 bg-gradient-to-br from-emerald-50/60 via-white to-amber-50/40 dark:from-emerald-950/25 dark:via-zinc-900 dark:to-amber-950/15 space-y-4">
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2">
            <div>
              <p className="text-[11px] font-bold uppercase tracking-wider text-emerald-700 dark:text-emerald-300 flex items-center gap-1.5">
                <Trees className="w-3.5 h-3.5" />
                Cửa hàng Đảo Năng Lượng · Mở khóa bằng Điểm thưởng
              </p>
              <h2 className="text-base font-bold text-zinc-900 dark:text-zinc-100 mt-0.5">
                Giống cây hiếm (45p–90p+) &amp; Thú cưng đi dạo trên đảo
              </h2>
            </div>
            <span className="px-3 py-1 rounded-full text-xs font-bold bg-amber-100 dark:bg-amber-500/20 text-amber-800 dark:text-amber-200 w-fit">
              Đang có: {state.points.toLocaleString('vi-VN')} điểm
            </span>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3">
            {TREE_SPECIES_CATALOG.filter((sp) => sp.unlockCost > 0).map((sp) => {
              const unlocked = gardenUnlocks.unlockedSpecies.includes(sp.id);
              const affordable = state.points >= sp.unlockCost;
              return (
                <div
                  key={sp.id}
                  className="p-3.5 rounded-xl border border-zinc-200/80 dark:border-zinc-800 bg-white dark:bg-zinc-900/90 flex flex-col justify-between gap-3"
                >
                  <div className="space-y-1">
                    <div className="flex items-center justify-between gap-2">
                      <span className="text-2xl">{sp.emoji}</span>
                      <span
                        className={`px-2 py-0.5 rounded-full text-[10px] font-bold ${
                          sp.tier === 'rare'
                            ? 'bg-pink-100 dark:bg-pink-500/20 text-pink-700 dark:text-pink-300'
                            : 'bg-amber-100 dark:bg-amber-500/20 text-amber-700 dark:text-amber-300'
                        }`}
                      >
                        {sp.tierLabel}
                      </span>
                    </div>
                    <p className="text-xs font-bold text-zinc-900 dark:text-zinc-100">{sp.label}</p>
                    <p className="text-[11px] text-zinc-500 dark:text-zinc-400 leading-snug">
                      {sp.description}
                    </p>
                  </div>

                  {unlocked ? (
                    <span className="w-full py-1.5 rounded-lg bg-emerald-50 dark:bg-emerald-500/15 text-emerald-700 dark:text-emerald-300 text-[11px] font-bold inline-flex items-center justify-center gap-1">
                      <CheckCircle2 className="w-3.5 h-3.5" />
                      Đã sở hữu
                    </span>
                  ) : (
                    <button
                      type="button"
                      disabled={!affordable}
                      onClick={() => {
                        onUnlockGardenItem('species', sp.id, sp.unlockCost, `${sp.emoji} ${sp.label}`);
                        setUnlockTick((v) => v + 1);
                      }}
                      className={`w-full py-1.5 rounded-lg text-[11px] font-bold inline-flex items-center justify-center gap-1 transition-colors ${
                        affordable
                          ? 'bg-indigo-600 hover:bg-indigo-700 text-white'
                          : 'bg-zinc-100 dark:bg-zinc-800 text-zinc-400 cursor-not-allowed'
                      }`}
                    >
                      <Lock className="w-3 h-3" />
                      <span>Mở khóa · {sp.unlockCost}đ</span>
                    </button>
                  )}
                </div>
              );
            })}

            {ISLAND_PETS_CATALOG.map((pet) => {
              const unlocked = gardenUnlocks.unlockedPets.includes(pet.id);
              const affordable = state.points >= pet.unlockCost;
              return (
                <div
                  key={pet.id}
                  className="p-3.5 rounded-xl border border-indigo-200/80 dark:border-indigo-500/25 bg-white dark:bg-zinc-900/90 flex flex-col justify-between gap-3"
                >
                  <div className="space-y-1">
                    <div className="flex items-center justify-between gap-2">
                      <span className="text-2xl">{pet.emoji}</span>
                      <span className="px-2 py-0.5 rounded-full text-[10px] font-bold bg-indigo-100 dark:bg-indigo-500/20 text-indigo-700 dark:text-indigo-300">
                        Thú cưng đảo
                      </span>
                    </div>
                    <p className="text-xs font-bold text-zinc-900 dark:text-zinc-100">{pet.label}</p>
                    <p className="text-[11px] text-zinc-500 dark:text-zinc-400 leading-snug">
                      {pet.description}
                    </p>
                  </div>

                  {unlocked ? (
                    <span className="w-full py-1.5 rounded-lg bg-emerald-50 dark:bg-emerald-500/15 text-emerald-700 dark:text-emerald-300 text-[11px] font-bold inline-flex items-center justify-center gap-1">
                      <CheckCircle2 className="w-3.5 h-3.5" />
                      Đang ở trên đảo
                    </span>
                  ) : (
                    <button
                      type="button"
                      disabled={!affordable}
                      onClick={() => {
                        onUnlockGardenItem('pet', pet.id, pet.unlockCost, `${pet.emoji} ${pet.label}`);
                        setUnlockTick((v) => v + 1);
                      }}
                      className={`w-full py-1.5 rounded-lg text-[11px] font-bold inline-flex items-center justify-center gap-1 transition-colors ${
                        affordable
                          ? 'bg-indigo-600 hover:bg-indigo-700 text-white'
                          : 'bg-zinc-100 dark:bg-zinc-800 text-zinc-400 cursor-not-allowed'
                      }`}
                    >
                      <Lock className="w-3 h-3" />
                      <span>Đón về đảo · {pet.unlockCost}đ</span>
                    </button>
                  )}
                </div>
              );
            })}
          </div>
        </section>
      )}

      {/* Add Custom Reward Form */}
      {adding && (
        <form
          onSubmit={handleCreateReward}
          className="rounded-xl border border-indigo-200/80 dark:border-indigo-500/30 bg-indigo-50/30 dark:bg-indigo-950/20 p-4 space-y-3"
        >
          <p className="text-xs font-semibold text-zinc-900 dark:text-zinc-100">
            Tạo phần thưởng tự chọn của riêng bạn
          </p>
          <div className="flex flex-wrap gap-1.5">
            {EMOJI_CHOICES.map((em) => (
              <button
                key={em}
                type="button"
                onClick={() => setEmoji(em)}
                className={`w-8 h-8 rounded-lg text-base flex items-center justify-center border ${
                  emoji === em
                    ? 'border-indigo-500 bg-white dark:bg-zinc-900 shadow-xs'
                    : 'border-zinc-200 dark:border-zinc-700 bg-white/50 dark:bg-zinc-950'
                }`}
              >
                {em}
              </button>
            ))}
          </div>
          <div className="grid grid-cols-1 sm:grid-cols-12 gap-3">
            <input
              type="text"
              required
              value={title}
              onChange={(e) => setTitle(e.target.value)}
              placeholder="VD: Mua cuốn sách mới, đi xem phim rạp, ngủ nướng cuối tuần..."
              className="sm:col-span-6 px-3 py-2 rounded-lg text-xs border border-zinc-200 dark:border-zinc-700 bg-white dark:bg-zinc-950"
            />
            <input
              type="number"
              min={10}
              max={10000}
              step={10}
              value={costPoints}
              onChange={(e) => setCostPoints(Number(e.target.value))}
              placeholder="Điểm cần đổi"
              className="sm:col-span-3 px-3 py-2 rounded-lg text-xs border border-zinc-200 dark:border-zinc-700 bg-white dark:bg-zinc-950"
            />
            <input
              type="number"
              min={0}
              max={480}
              step={15}
              value={durationMinutes}
              onChange={(e) => setDurationMinutes(Number(e.target.value))}
              placeholder="Thời lượng (phút, 0 nếu mua đồ)"
              className="sm:col-span-3 px-3 py-2 rounded-lg text-xs border border-zinc-200 dark:border-zinc-700 bg-white dark:bg-zinc-950"
            />
          </div>
          <input
            type="text"
            value={description}
            onChange={(e) => setDescription(e.target.value)}
            placeholder="Mô tả ngắn để tăng động lực (tuỳ chọn)..."
            className="w-full px-3 py-2 rounded-lg text-xs border border-zinc-200 dark:border-zinc-700 bg-white dark:bg-zinc-950"
          />
          <div className="flex justify-end gap-2">
            <button
              type="button"
              onClick={() => setAdding(false)}
              className="px-3 py-1.5 rounded-lg text-xs font-medium border border-zinc-200 dark:border-zinc-700 text-zinc-600 dark:text-zinc-300"
            >
              Huỷ
            </button>
            <button
              type="submit"
              className="px-4 py-1.5 rounded-lg text-xs font-semibold bg-indigo-600 text-white hover:bg-indigo-700"
            >
              Lưu phần thưởng
            </button>
          </div>
        </form>
      )}

      {/* Main 2-column: Reward Shop + History */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-5 items-start">
        <div className="lg:col-span-8 space-y-3">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <h2 className="text-sm font-semibold text-zinc-900 dark:text-zinc-100 flex items-center gap-1.5">
              <Gift className="w-4 h-4 text-pink-500" />
              Kho phần thưởng của bạn ({state.catalog.length})
            </h2>
            <label className="inline-flex items-center gap-1.5 text-xs text-zinc-600 dark:text-zinc-300 cursor-pointer">
              <input
                type="checkbox"
                checked={scheduleOnRedeem}
                onChange={(e) => setScheduleOnRedeem(e.target.checked)}
                className="rounded border-zinc-300 text-indigo-600"
              />
              <span>Khi đổi thưởng, tự xếp 1 khung giờ tận hưởng vào Timeline hôm nay</span>
            </label>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            {state.catalog.map((item) => {
              const canAfford = state.points >= item.costPoints;
              const progress = Math.min(100, Math.round((state.points / item.costPoints) * 100));
              return (
                <div
                  key={item.id}
                  className="rounded-xl border border-zinc-200/80 dark:border-zinc-800 bg-white dark:bg-zinc-900/70 p-4 flex flex-col justify-between gap-3"
                >
                  <div className="space-y-2">
                    <div className="flex items-start justify-between gap-2">
                      <div className="flex items-start gap-2.5 min-w-0">
                        <span className="text-2xl leading-none shrink-0">{item.emoji}</span>
                        <div className="min-w-0">
                          <h3 className="text-xs font-semibold text-zinc-900 dark:text-zinc-100 leading-snug">
                            {item.title}
                          </h3>
                          {item.description && (
                            <p className="text-[11px] text-zinc-500 dark:text-zinc-400 mt-0.5 leading-snug">
                              {item.description}
                            </p>
                          )}
                        </div>
                      </div>
                      <button
                        type="button"
                        onClick={() => onDeleteReward(item.id)}
                        className="p-1 text-zinc-400 hover:text-rose-500 shrink-0"
                        title="Xoá phần thưởng này"
                      >
                        <Trash2 className="w-3.5 h-3.5" />
                      </button>
                    </div>

                    {!canAfford && (
                      <div className="space-y-1">
                        <div className="flex justify-between text-[10px] text-zinc-400">
                          <span>Tiến độ đổi thưởng</span>
                          <span>
                            {state.points}/{item.costPoints} điểm ({progress}%)
                          </span>
                        </div>
                        <div className="h-1.5 rounded-full bg-zinc-100 dark:bg-zinc-800 overflow-hidden">
                          <div
                            className="h-full rounded-full bg-amber-400"
                            style={{ width: `${progress}%` }}
                          />
                        </div>
                      </div>
                    )}
                  </div>

                  <div className="flex items-center justify-between gap-2 pt-2 border-t border-zinc-100 dark:border-zinc-800">
                    <span className="text-xs font-bold tabular-nums text-amber-600 dark:text-amber-400">
                      {item.costPoints} điểm
                    </span>
                    <button
                      type="button"
                      disabled={!canAfford}
                      onClick={() =>
                        onRedeemReward(item, scheduleOnRedeem && Boolean(item.durationMinutes))
                      }
                      className={`inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-semibold transition-colors ${
                        canAfford
                          ? 'bg-indigo-600 text-white hover:bg-indigo-700'
                          : 'bg-zinc-100 dark:bg-zinc-800 text-zinc-400 cursor-not-allowed'
                      }`}
                    >
                      {canAfford && scheduleOnRedeem && item.durationMinutes ? (
                        <CalendarPlus className="w-3.5 h-3.5" />
                      ) : (
                        <CheckCircle2 className="w-3.5 h-3.5" />
                      )}
                      <span>{canAfford ? 'Đổi thưởng ngay' : 'Chưa đủ điểm'}</span>
                    </button>
                  </div>
                </div>
              );
            })}
          </div>
        </div>

        {/* Right: Points & Redemption History */}
        <aside className="lg:col-span-4 rounded-xl border border-zinc-200/80 dark:border-zinc-800 bg-white dark:bg-zinc-900/70 overflow-hidden">
          <div className="px-4 py-3 border-b border-zinc-100 dark:border-zinc-800 flex items-center gap-2">
            <History className="w-4 h-4 text-zinc-500" />
            <h2 className="text-sm font-semibold text-zinc-900 dark:text-zinc-100">
              Lịch sử điểm &amp; Phiếu thưởng
            </h2>
          </div>

          <div className="divide-y divide-zinc-100 dark:divide-zinc-800/80 max-h-[520px] overflow-y-auto">
            {state.history.length === 0 ? (
              <div className="p-6 text-center text-xs text-zinc-400">
                Chưa có giao dịch điểm nào. Hãy tick hoàn thành 1 việc trên Timeline hoặc 1 bài học để nhận điểm đầu tiên!
              </div>
            ) : (
              state.history.map((entry) => (
                <div
                  key={entry.id}
                  className="px-4 py-3 flex items-start justify-between gap-2 text-xs"
                >
                  <div className="min-w-0">
                    <p className="font-medium text-zinc-800 dark:text-zinc-100 leading-snug">
                      {entry.title}
                    </p>
                    <p className="text-[10px] text-zinc-400 mt-0.5">
                      {new Date(entry.createdAt).toLocaleString('vi-VN')}
                    </p>
                  </div>
                  <span
                    className={`shrink-0 font-bold tabular-nums ${
                      entry.points >= 0
                        ? 'text-emerald-600 dark:text-emerald-400'
                        : 'text-pink-600 dark:text-pink-400'
                    }`}
                  >
                    {entry.points >= 0 ? `+${entry.points}` : entry.points}đ
                  </span>
                </div>
              ))
            )}
          </div>
        </aside>
      </div>
    </div>
  );
};
