import React, { useEffect, useRef, useState } from 'react';
import {
  Mic,
  MicOff,
  Sparkles,
  ArrowRight,
  PlusCircle,
  MoveRight,
  Clock,
  CheckCircle2,
  AlertCircle,
} from 'lucide-react';
import { TimelineBlock } from '../types';
import {
  planDayReorganization,
  VoiceReplanResult,
} from '../utils/voiceReplanner';
import { Modal } from './Modal';

interface SpeechRecognitionLike {
  lang: string;
  continuous: boolean;
  interimResults: boolean;
  onresult: ((ev: { results: ArrayLike<ArrayLike<{ transcript: string }>> }) => void) | null;
  onerror: (() => void) | null;
  onend: (() => void) | null;
  start: () => void;
  stop: () => void;
}

interface VoiceReplannerModalProps {
  open: boolean;
  onClose: () => void;
  selectedDate: string;
  allBlocks: TimelineBlock[];
  onApplyReplan: (nextBlocks: TimelineBlock[], summary: string) => void;
}

const EXAMPLE_PROMPTS = [
  'Tối nay 19h bạn rủ đi ăn nướng 2 tiếng, sắp lại lịch giúp tôi',
  'Hôm nay tôi hơi mệt và buồn ngủ, giảm tải giúp tôi và chèn giấc nghỉ trưa',
  'Tối nay 20h đi cà phê với bạn, sáng mai tôi muốn dậy muộn 9h',
];

export const VoiceReplannerModal: React.FC<VoiceReplannerModalProps> = ({
  open,
  onClose,
  selectedDate,
  allBlocks,
  onApplyReplan,
}) => {
  const [utterance, setUtterance] = useState('');
  const [listening, setListening] = useState(false);
  const [planResult, setPlanResult] = useState<VoiceReplanResult | null>(null);
  const recRef = useRef<SpeechRecognitionLike | null>(null);

  const speechSupported =
    typeof window !== 'undefined' &&
    Boolean(
      (window as unknown as { SpeechRecognition?: unknown; webkitSpeechRecognition?: unknown })
        .SpeechRecognition ||
        (window as unknown as { webkitSpeechRecognition?: unknown })
          .webkitSpeechRecognition
    );

  useEffect(() => {
    if (!open) {
      recRef.current?.stop();
      setListening(false);
      setPlanResult(null);
    }
  }, [open]);

  const runAnalysis = (text: string) => {
    setUtterance(text);
    const res = planDayReorganization(text, allBlocks, selectedDate);
    setPlanResult(res);
  };

  const toggleVoiceMic = () => {
    if (listening) {
      recRef.current?.stop();
      setListening(false);
      return;
    }
    const SpeechCtor = (
      window as unknown as {
        SpeechRecognition?: new () => SpeechRecognitionLike;
        webkitSpeechRecognition?: new () => SpeechRecognitionLike;
      }
    ).SpeechRecognition ||
      (
        window as unknown as {
          webkitSpeechRecognition?: new () => SpeechRecognitionLike;
        }
      ).webkitSpeechRecognition;

    if (!SpeechCtor) return;
    const rec = new SpeechCtor();
    rec.lang = 'vi-VN';
    rec.continuous = false;
    rec.interimResults = false;
    rec.onresult = (ev) => {
      const transcript = ev.results[0]?.[0]?.transcript || '';
      if (transcript) {
        runAnalysis(transcript);
      }
    };
    rec.onerror = () => setListening(false);
    rec.onend = () => setListening(false);
    recRef.current = rec;
    setListening(true);
    rec.start();
  };

  return (
    <Modal
      open={open}
      onClose={onClose}
      title="Trợ lý Giọng nói · Tái cấu trúc cả ngày trong 1 câu"
      subtitle="Nói hoặc gõ tình huống phát sinh — AI tự dời lịch linh hoạt, bảo vệ lịch cố định & hiện bảng Trước/Sau để bạn duyệt"
      maxWidthClass="max-w-2xl"
    >
      <div className="space-y-4">
        {/* Voice Mic + Text Input Bar */}
        <div className="flex flex-col sm:flex-row items-stretch sm:items-center gap-2.5">
          {speechSupported && (
            <button
              type="button"
              onClick={toggleVoiceMic}
              className={`px-4 py-2.5 rounded-xl text-xs font-semibold inline-flex items-center justify-center gap-2 transition-[transform,opacity,background-color,border-color] shrink-0 ${
                listening
                  ? 'bg-rose-600 text-white animate-pulse shadow-lg shadow-rose-500/30'
                  : 'bg-indigo-600 hover:bg-indigo-700 text-white'
              }`}
            >
              {listening ? <MicOff className="w-4 h-4" /> : <Mic className="w-4 h-4" />}
              {listening ? 'Đang nghe... (Bấm dừng)' : 'Nói tiếng Việt'}
            </button>
          )}
          <input
            type="text"
            value={utterance}
            onChange={(e) => setUtterance(e.target.value)}
            onKeyDown={(e) => {
              if (e.key === 'Enter') runAnalysis(utterance);
            }}
            placeholder='VD: "Tối nay 19h bạn rủ đi ăn nướng, hôm nay tôi hơi mệt..."'
            className="flex-1 px-3.5 py-2.5 rounded-xl text-xs border border-zinc-200 dark:border-zinc-700 bg-white dark:bg-zinc-950 focus:outline-none focus:ring-2 focus:ring-indigo-500/30"
          />
          <button
            type="button"
            onClick={() => runAnalysis(utterance)}
            className="px-4 py-2.5 rounded-xl text-xs font-semibold bg-zinc-900 dark:bg-white text-white dark:text-zinc-900 hover:opacity-90 shrink-0 inline-flex items-center justify-center gap-1.5"
          >
            <Sparkles className="w-3.5 h-3.5" />
            Phân tích
          </button>
        </div>

        {/* 1-Tap Quick Demo Prompts */}
        <div className="space-y-1.5">
          <p className="text-[11px] font-medium text-zinc-500 dark:text-zinc-400">
            Hoặc bấm thử 1 câu tình huống phổ biến:
          </p>
          <div className="flex flex-wrap gap-1.5">
            {EXAMPLE_PROMPTS.map((ex) => (
              <button
                key={ex}
                type="button"
                onClick={() => runAnalysis(ex)}
                className="px-3 py-1.5 rounded-xl text-[11px] bg-zinc-100 dark:bg-zinc-800 hover:bg-indigo-50 dark:hover:bg-indigo-500/20 text-zinc-700 dark:text-zinc-200 hover:text-indigo-700 dark:hover:text-indigo-300 transition-colors text-left"
              >
                “{ex}”
              </button>
            ))}
          </div>
        </div>

        {/* Before/After Visual Diff Preview */}
        {planResult && (
          <div
            className={`p-4 rounded-2xl border space-y-3 ${
              planResult.ok
                ? 'border-emerald-200 dark:border-emerald-500/30 bg-emerald-50/50 dark:bg-emerald-950/20'
                : 'border-amber-200 dark:border-amber-500/30 bg-amber-50/50 dark:bg-amber-950/20'
            }`}
          >
            <div className="flex items-start gap-2 text-xs font-semibold">
              {planResult.ok ? (
                <CheckCircle2 className="w-4 h-4 text-emerald-600 dark:text-emerald-400 shrink-0 mt-0.5" />
              ) : (
                <AlertCircle className="w-4 h-4 text-amber-600 dark:text-amber-400 shrink-0 mt-0.5" />
              )}
              <span>{planResult.summary}</span>
            </div>

            {planResult.changes.length > 0 && (
              <div className="space-y-1.5">
                {planResult.changes.map((ch, i) => (
                  <div
                    key={`${ch.title}-${i}`}
                    className="px-3 py-2 rounded-xl bg-white dark:bg-zinc-900 border border-zinc-200/70 dark:border-zinc-800 flex items-start gap-2.5 text-xs"
                  >
                    {ch.kind === 'added' ? (
                      <PlusCircle className="w-4 h-4 text-emerald-500 shrink-0 mt-0.5" />
                    ) : ch.kind === 'moved' ? (
                      <MoveRight className="w-4 h-4 text-indigo-500 shrink-0 mt-0.5" />
                    ) : (
                      <Clock className="w-4 h-4 text-amber-500 shrink-0 mt-0.5" />
                    )}
                    <div className="min-w-0">
                      <p className="font-semibold text-zinc-900 dark:text-zinc-100">
                        {ch.title}
                      </p>
                      <p className="text-[11px] text-zinc-500 dark:text-zinc-400">
                        {ch.detail}
                      </p>
                    </div>
                  </div>
                ))}
              </div>
            )}

            {planResult.ok && (
              <div className="flex justify-end pt-1">
                <button
                  type="button"
                  onClick={() => {
                    onApplyReplan(planResult.nextBlocks, planResult.summary);
                    onClose();
                  }}
                  className="px-5 py-2.5 rounded-xl text-xs font-semibold bg-emerald-600 hover:bg-emerald-700 text-white inline-flex items-center gap-1.5 shadow-sm"
                >
                  Áp dụng ngay (Có Hoàn tác 6s)
                  <ArrowRight className="w-3.5 h-3.5" />
                </button>
              </div>
            )}
          </div>
        )}
      </div>
    </Modal>
  );
};
