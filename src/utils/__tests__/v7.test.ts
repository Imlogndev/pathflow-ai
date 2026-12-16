import { describe, expect, it } from 'vitest';
import {
  SAMPLE_STUDY_SOURCES,
  buildExamCountdownBlocks,
  buildLocalStudyPack,
  getNearestExamCountdown,
} from '../../services/studyStudioService';
import {
  buildStudyPackShareUrl,
  decodeStudyPackFromParam,
} from '../studyPackShare';
import { TimelineBlock } from '../../types';

describe('V7 Study Studio (NotebookLM-style Engine) & Exam Countdown', () => {
  it('builds a structured Study Pack with summary, mindmap, SM-2 flashcards and 4-option MCQs', () => {
    const sample = SAMPLE_STUDY_SOURCES[0];
    const pack = buildLocalStudyPack({
      title: sample.title,
      subjectTag: sample.subjectTag,
      sourceName: sample.sourceName,
      sourceText: sample.text,
      examDate: '2027-04-20',
    });

    expect(pack.summaryBullets.length).toBeGreaterThanOrEqual(3);
    expect(pack.mindmap.length).toBe(3);
    expect(pack.flashcards.length).toBeGreaterThanOrEqual(4);
    expect(pack.flashcards[0].srs?.nextReviewDate).toBeTruthy();
    expect(pack.mcqs.length).toBeGreaterThanOrEqual(3);
    for (const q of pack.mcqs) {
      expect(q.options).toHaveLength(4);
      expect(q.correctIndex).toBeGreaterThanOrEqual(0);
      expect(q.correctIndex).toBeLessThanOrEqual(3);
      expect(q.explanation.length).toBeGreaterThan(10);
    }
  });

  it('round-trips Vietnamese Study Pack cleanly via 1-link classmate sharing (?study_pack=...)', () => {
    const sample = SAMPLE_STUDY_SOURCES[1];
    const pack = buildLocalStudyPack({
      title: sample.title,
      subjectTag: sample.subjectTag,
      sourceName: sample.sourceName,
      sourceText: sample.text,
      examDate: '2027-05-01',
    });

    const url = buildStudyPackShareUrl(pack, 'Minh Anh', 'https://pathflower.vercel.app');
    expect(url.startsWith('https://pathflower.vercel.app/?study_pack=')).toBe(true);

    const param = new URL(url).searchParams.get('study_pack')!;
    const decoded = decodeStudyPackFromParam(param);
    expect(decoded).not.toBeNull();
    expect(decoded?.sharedBy).toBe('Minh Anh');
    expect(decoded?.pack.title).toBe(sample.title);
    expect(decoded?.pack.examDate).toBe('2027-05-01');
    expect(decoded?.pack.mcqs.length).toBeGreaterThanOrEqual(3);
    expect(decoded?.pack.flashcards.length).toBeGreaterThanOrEqual(3);

    // Reject malformed payloads gracefully
    expect(decodeStudyPackFromParam('not-valid-base64!!!')).toBeNull();
  });

  it('picks the nearest upcoming exam and ignores past exam dates', () => {
    const pPast = buildLocalStudyPack({
      title: 'Môn đã thi xong',
      subjectTag: 'Test',
      sourceName: 'past.pdf',
      sourceText: SAMPLE_STUDY_SOURCES[0].text,
      examDate: '2027-03-01',
    });
    const pNear = buildLocalStudyPack({
      title: 'Mạng Máy Tính',
      subjectTag: 'CNTT',
      sourceName: 'net.pdf',
      sourceText: SAMPLE_STUDY_SOURCES[0].text,
      examDate: '2027-03-18',
    });
    const pFar = buildLocalStudyPack({
      title: 'Kinh Tế Vi Mô',
      subjectTag: 'Kinh tế',
      sourceName: 'econ.pdf',
      sourceText: SAMPLE_STUDY_SOURCES[1].text,
      examDate: '2027-03-28',
    });

    const nearest = getNearestExamCountdown([pPast, pFar, pNear], '2027-04-01', '2027-03-10');
    expect(nearest?.title).toBe('Mạng Máy Tính');
    expect(nearest?.daysLeft).toBe(8);
  });

  it('schedules exam countdown revision blocks without colliding with fixed work shifts', () => {
    const pack = buildLocalStudyPack({
      title: 'Mạng Máy Tính',
      subjectTag: 'CNTT',
      sourceName: 'net.pdf',
      sourceText: SAMPLE_STUDY_SOURCES[0].text,
      examDate: '2027-03-18',
    });

    const existingBlocks: TimelineBlock[] = [
      {
        id: 'work_morning',
        date: '2027-03-10',
        title: 'Ca làm sáng cố định',
        startMinute: 8 * 60,
        durationMinutes: 240, // 08:00 - 12:00
        category: 'work',
        priority: 'high',
        completed: false,
      },
      {
        id: 'work_afternoon',
        date: '2027-03-10',
        title: 'Ca làm chiều cố định',
        startMinute: 14 * 60,
        durationMinutes: 180, // 14:00 - 17:00
        category: 'work',
        priority: 'high',
        completed: false,
      },
    ];

    const scheduled = buildExamCountdownBlocks(pack, existingBlocks, '2027-03-10');
    expect(scheduled.length).toBeGreaterThanOrEqual(3);

    // Ensure zero overlaps with existing fixed blocks
    for (const nb of scheduled) {
      for (const eb of existingBlocks) {
        if (nb.date !== eb.date) continue;
        const overlap =
          nb.startMinute < eb.startMinute + eb.durationMinutes &&
          nb.startMinute + nb.durationMinutes > eb.startMinute;
        expect(overlap).toBe(false);
      }
    }
  });
});
