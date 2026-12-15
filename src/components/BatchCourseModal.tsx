import React, { useState } from 'react';
import {
  FileText,
  FolderUp,
  Loader2,
  Sparkles,
  CheckCircle2,
  Trash2,
  CalendarPlus,
  Layers,
} from 'lucide-react';
import { DifficultyLevel, Roadmap } from '../types';
import { extractTextFromPdfFile } from '../utils/pdfExtractor';
import {
  buildRoadmapFromDocuments,
  UploadedCourseDocument,
} from '../utils/batchCourseBuilder';
import { Modal } from './Modal';

interface BatchCourseModalProps {
  open: boolean;
  onClose: () => void;
  onCreateRoadmapFromBatch: (roadmap: Roadmap, autoScheduleWeek: boolean) => void;
  onNotify: (text: string, type?: 'success' | 'error') => void;
}

export const BatchCourseModal: React.FC<BatchCourseModalProps> = ({
  open,
  onClose,
  onCreateRoadmapFromBatch,
  onNotify,
}) => {
  const [courseTitle, setCourseTitle] = useState('');
  const [category, setCategory] = useState('Học tập');
  const [difficulty, setDifficulty] = useState<DifficultyLevel>('medium');
  const [docs, setDocs] = useState<UploadedCourseDocument[]>([]);
  const [extracting, setExtracting] = useState(false);
  const [extractProgress, setExtractProgress] = useState('');

  const handleFilesSelected = async (fileList: FileList | null) => {
    if (!fileList || fileList.length === 0) return;
    setExtracting(true);
    const files = Array.from(fileList).slice(0, 12);
    const extracted: UploadedCourseDocument[] = [];

    try {
      for (let i = 0; i < files.length; i++) {
        const f = files[i];
        setExtractProgress(`Đang đọc file ${i + 1}/${files.length}: ${f.name}...`);
        if (f.name.toLowerCase().endsWith('.pdf')) {
          try {
            const pdfRes = await extractTextFromPdfFile(f, 20);
            extracted.push({
              fileName: f.name,
              text: pdfRes.text,
              pageCount: pdfRes.pageCount,
            });
          } catch {
            extracted.push({
              fileName: f.name,
              text: `Tài liệu PDF: ${f.name}`,
            });
          }
        } else {
          const text = await f.text();
          extracted.push({
            fileName: f.name,
            text: text.slice(0, 20000),
          });
        }
      }

      setDocs((prev) => [...prev, ...extracted]);
      if (!courseTitle && files.length > 0) {
        const firstClean = files[0].name
          .replace(/\.(pdf|txt|md)$/i, '')
          .replace(/[_-]+/g, ' ')
          .trim();
        setCourseTitle(`Lộ trình: ${firstClean}`);
      }
      onNotify(`Đã trích xuất thành công ${extracted.length} tài liệu!`);
    } finally {
      setExtracting(false);
      setExtractProgress('');
    }
  };

  const handleBuild = (autoScheduleWeek: boolean) => {
    if (docs.length === 0) {
      onNotify('Hãy tải lên ít nhất 1 file PDF, TXT hoặc Markdown trước.', 'error');
      return;
    }
    const { roadmap, stats } = buildRoadmapFromDocuments(docs, {
      courseTitle: courseTitle || `Lộ trình từ ${docs.length} tài liệu`,
      category,
      difficulty,
    });
    onCreateRoadmapFromBatch(roadmap, autoScheduleWeek);
    onNotify(
      `Đã biến ${stats.filesProcessed} tài liệu thành ${stats.milestonesCount} chặng, ${stats.lessonsCount} bài học, ${stats.flashcardsCount} Flashcard SM-2 & ${stats.questionsCount} câu bài tập!`
    );
    setDocs([]);
    setCourseTitle('');
    onClose();
  };

  return (
    <Modal
      open={open}
      onClose={onClose}
      title="1 chạm: Thư mục PDF/Slide → Lộ trình + Flashcard + Đề thi"
      subtitle="Tải lên cùng lúc nhiều file PDF, TXT hoặc Markdown của 1 môn học / dự án để tự sinh trọn bộ lộ trình chuẩn khoa học"
      maxWidthClass="max-w-2xl"
    >
      <div className="space-y-4">
        <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
          <div className="sm:col-span-2">
            <label className="block text-xs font-medium text-zinc-700 dark:text-zinc-300 mb-1">
              Tên môn học / Lộ trình tổng hợp
            </label>
            <input
              type="text"
              value={courseTitle}
              onChange={(e) => setCourseTitle(e.target.value)}
              placeholder="VD: Lộ trình Kinh tế lượng / Dự án sản phẩm mới..."
              className="w-full px-3 py-2 rounded-xl text-xs border border-zinc-200 dark:border-zinc-700 bg-white dark:bg-zinc-950"
            />
          </div>
          <div>
            <label className="block text-xs font-medium text-zinc-700 dark:text-zinc-300 mb-1">
              Độ khó (Xếp giờ năng lượng)
            </label>
            <select
              value={difficulty}
              onChange={(e) => setDifficulty(e.target.value as DifficultyLevel)}
              className="w-full px-3 py-2 rounded-xl text-xs border border-zinc-200 dark:border-zinc-700 bg-white dark:bg-zinc-950"
            >
              <option value="hard">Khó · Đỉnh năng lượng 90p</option>
              <option value="medium">Trung bình · Ổn định 60p</option>
              <option value="easy">Nhẹ · Khung phụ 45p</option>
            </select>
          </div>
        </div>

        {/* Multi-file Drop Zone */}
        <label className="block cursor-pointer rounded-2xl border-2 border-dashed border-indigo-300 dark:border-indigo-500/40 bg-indigo-50/40 dark:bg-indigo-950/20 hover:bg-indigo-50/70 dark:hover:bg-indigo-950/30 p-6 text-center transition-colors">
          <input
            type="file"
            multiple
            accept=".pdf,.txt,.md"
            disabled={extracting}
            onChange={(e) => {
              handleFilesSelected(e.target.files);
              e.target.value = '';
            }}
            className="hidden"
          />
          {extracting ? (
            <div className="flex flex-col items-center gap-2 text-indigo-600 dark:text-indigo-300">
              <Loader2 className="w-7 h-7 animate-spin" />
              <p className="text-xs font-semibold">{extractProgress}</p>
            </div>
          ) : (
            <div className="flex flex-col items-center gap-2">
              <FolderUp className="w-7 h-7 text-indigo-500" />
              <p className="text-xs font-semibold text-zinc-800 dark:text-zinc-100">
                Bấm chọn nhiều file PDF / Slide / Ghi chú (.pdf, .txt, .md)
              </p>
              <p className="text-[11px] text-zinc-500 dark:text-zinc-400">
                Hỗ trợ tối đa 12 file/lần · Trích xuất hoàn toàn trên máy bạn, bảo mật tuyệt đối
              </p>
            </div>
          )}
        </label>

        {/* Extracted Files List */}
        {docs.length > 0 && (
          <div className="space-y-2">
            <div className="flex items-center justify-between text-xs font-semibold">
              <span className="flex items-center gap-1.5 text-emerald-700 dark:text-emerald-300">
                <CheckCircle2 className="w-4 h-4" />
                Đã sẵn sàng {docs.length} tài liệu
              </span>
              <input
                type="text"
                value={category}
                onChange={(e) => setCategory(e.target.value)}
                placeholder="Danh mục..."
                className="w-36 px-2.5 py-1 rounded-lg text-[11px] border border-zinc-200 dark:border-zinc-700 bg-white dark:bg-zinc-950 font-normal"
              />
            </div>
            <div className="max-h-40 overflow-y-auto space-y-1.5 pr-1">
              {docs.map((d, idx) => (
                <div
                  key={`${d.fileName}-${idx}`}
                  className="flex items-center justify-between gap-2 px-3 py-2 rounded-xl border border-zinc-200 dark:border-zinc-800 bg-zinc-50/70 dark:bg-zinc-900/60 text-xs"
                >
                  <div className="flex items-center gap-2 min-w-0">
                    <FileText className="w-3.5 h-3.5 text-indigo-500 shrink-0" />
                    <span className="font-medium truncate">{d.fileName}</span>
                    <span className="text-[10px] text-zinc-400 shrink-0">
                      {d.pageCount ? `${d.pageCount} trang` : `${d.text.length} ký tự`}
                    </span>
                  </div>
                  <button
                    type="button"
                    onClick={() => setDocs((prev) => prev.filter((_, i) => i !== idx))}
                    className="p-1 rounded text-zinc-400 hover:text-rose-500"
                    aria-label="Xóa file"
                  >
                    <Trash2 className="w-3.5 h-3.5" />
                  </button>
                </div>
              ))}
            </div>
          </div>
        )}

        <div className="flex flex-wrap items-center justify-end gap-2 pt-2 border-t border-zinc-100 dark:border-zinc-800">
          <button
            type="button"
            onClick={onClose}
            className="px-3.5 py-2 rounded-xl text-xs font-medium border border-zinc-200 dark:border-zinc-700 text-zinc-600 dark:text-zinc-300"
          >
            Hủy
          </button>
          <button
            type="button"
            disabled={docs.length === 0 || extracting}
            onClick={() => handleBuild(false)}
            className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl text-xs font-semibold border border-indigo-200 dark:border-indigo-500/40 text-indigo-700 dark:text-indigo-300 hover:bg-indigo-50 dark:hover:bg-indigo-500/15 disabled:opacity-50"
          >
            <Layers className="w-3.5 h-3.5" />
            Tạo Lộ trình + Flashcard + Quiz
          </button>
          <button
            type="button"
            disabled={docs.length === 0 || extracting}
            onClick={() => handleBuild(true)}
            className="inline-flex items-center gap-1.5 px-4 py-2 rounded-xl text-xs font-semibold bg-indigo-600 hover:bg-indigo-700 text-white disabled:opacity-50"
          >
            <CalendarPlus className="w-3.5 h-3.5" />
            <Sparkles className="w-3.5 h-3.5" />
            Tạo &amp; Tự rải vào Timeline tuần
          </button>
        </div>
      </div>
    </Modal>
  );
};
