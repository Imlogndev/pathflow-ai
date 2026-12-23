import { describe, expect, it } from 'vitest';
import { sanitizePublicAuthorName } from '../../services/studyStudioService';
import {
  buildRevocableShareUrl,
  buildStudyPackShareUrl,
  createRevocableStudyPackShare,
  decodeStudyPackFromParam,
} from '../studyPackShare';
import { buildLocalStudyPack, SAMPLE_STUDY_SOURCES } from '../../services/studyStudioService';

describe('Stage 1 — Revocable Study Pack Share Links', () => {
  it('never exposes email addresses as author_name', () => {
    expect(sanitizePublicAuthorName('student@gmail.com')).toBe('Sinh viên PathFlow');
    expect(sanitizePublicAuthorName('   ')).toBe('Sinh viên PathFlow');
    expect(sanitizePublicAuthorName('Minh Khôi')).toBe('Minh Khôi');
  });

  it('builds short revocable share URLs and keeps legacy base64 URLs readable', () => {
    const tok = 'AbCdEf1234567890_XyZwVu9876543210';
    const shortUrl = buildRevocableShareUrl(tok, 'https://pathflower.vercel.app');
    expect(shortUrl).toBe(`https://pathflower.vercel.app/?shared_pack=${tok}`);

    const sample = SAMPLE_STUDY_SOURCES[0];
    const pack = buildLocalStudyPack({
      title: sample.title,
      subjectTag: sample.subjectTag,
      sourceName: sample.sourceName,
      sourceText: sample.text,
    });
    const legacyUrl = buildStudyPackShareUrl(pack, 'Bạn An', 'https://pathflower.vercel.app');
    const param = new URL(legacyUrl).searchParams.get('study_pack') ?? '';
    const decoded = decodeStudyPackFromParam(param);
    expect(decoded).not.toBeNull();
    expect(decoded?.pack.title).toBe(sample.title);
    expect(decoded?.sharedBy).toBe('Bạn An');
  });

  it('blocks Guest accounts from creating revocable share links', async () => {
    const sample = SAMPLE_STUDY_SOURCES[0];
    const pack = buildLocalStudyPack({
      title: sample.title,
      subjectTag: sample.subjectTag,
      sourceName: sample.sourceName,
      sourceText: sample.text,
    });
    const res = await createRevocableStudyPackShare({
      userId: 'guest_local_sandbox',
      pack,
      authorName: 'Khách',
      includeQuotes: true,
      includeAuthorName: true,
    });
    expect(res.ok).toBe(false);
  });
});
