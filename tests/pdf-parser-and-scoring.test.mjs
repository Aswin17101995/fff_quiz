import assert from 'node:assert/strict';
import {
  detectGarbledOrScannedText,
  mergeMultilingualQuestions,
  parseQuestionText,
} from '../src/lib/pdf-parser.ts';
import {
  calculateScore,
  formatResponseTime,
  sortQuestionStandings,
  sortStandings,
} from '../src/lib/scoring.ts';
import { checkNickname } from '../src/lib/profanity.ts';

// 1. Scoring formula tests
{
  const instant = calculateScore(true, 0, 15);
  assert.equal(instant.points, 1000, 'Instant correct answer must score 1000');

  const halfway = calculateScore(true, 7500, 15);
  assert.equal(halfway.points, 750, 'Halfway correct answer must score 750');

  const late = calculateScore(true, 15000, 15);
  assert.equal(late.points, 500, 'Correct at deadline must score 500 base');

  const wrong = calculateScore(false, 1200, 15);
  assert.equal(wrong.points, 0, 'Wrong answer must score 0');

  const sorted = sortStandings([
    { score: 1500, totalResponseMs: 6000, correctCount: 2, answeredCount: 2, nickname: 'Slow' },
    { score: 1500, totalResponseMs: 3200, correctCount: 2, answeredCount: 2, nickname: 'Fast' },
    { score: 1800, totalResponseMs: 8000, correctCount: 2, answeredCount: 2, nickname: 'Top' },
    { score: 1500, totalResponseMs: 1000, correctCount: 3, answeredCount: 3, nickname: 'MoreCorrect' },
  ]);
  assert.deepEqual(
    sorted.map((s) => s.nickname),
    ['Top', 'MoreCorrect', 'Fast', 'Slow'],
    'Overall tie-breaker must be score DESC, correctCount DESC, cumulative responseTime ASC'
  );

  // Equal 0 score: player who answered must rank ahead of 0-answer player
  const zeroSorted = sortStandings([
    { score: 0, totalResponseMs: 0, correctCount: 0, answeredCount: 0, nickname: 'Unanswered' },
    { score: 0, totalResponseMs: 2200, correctCount: 0, answeredCount: 1, nickname: 'Tried' },
  ]);
  assert.deepEqual(
    zeroSorted.map((s) => s.nickname),
    ['Tried', 'Unanswered']
  );

  // Current-question standings: correct fastest -> correct slower -> incorrect fastest -> incorrect slower -> unanswered
  const qSorted = sortQuestionStandings([
    { playerId: 'p5', nickname: 'NoAns', status: 'unanswered', isCorrect: false, responseTimeMs: null },
    { playerId: 'p4', nickname: 'WrongSlow', status: 'answered', isCorrect: false, responseTimeMs: 4200 },
    { playerId: 'p3', nickname: 'WrongFast', status: 'answered', isCorrect: false, responseTimeMs: 1100 },
    { playerId: 'p2', nickname: 'RightSlow', status: 'answered', isCorrect: true, responseTimeMs: 3100 },
    { playerId: 'p1', nickname: 'RightFast', status: 'answered', isCorrect: true, responseTimeMs: 1900 },
    { playerId: 'p6', nickname: 'RightTieA', status: 'answered', isCorrect: true, responseTimeMs: 1900 },
  ]);
  assert.deepEqual(
    qSorted.map((s) => s.nickname),
    ['RightFast', 'RightTieA', 'RightSlow', 'WrongFast', 'WrongSlow', 'NoAns'],
    'Question standings must rank correct above incorrect above unanswered, fastest first within each group'
  );

  assert.equal(formatResponseTime(1900), '1.90 sec');
  assert.equal(formatResponseTime(null), '—');
}

// 2. Multilingual PDF text parser tests (English, Tamil, Hindi)
const sampleEn = `Q1. What is the capital of Australia?
A) Sydney
B) Canberra
C) Melbourne
D) Perth
Answer: B
Time: 15
Category: Geography

Q2. What is 2 + 2?
A) 3
B) 4
C) 5
D) 6
Answer: B
Time: 10`;

const sampleTa = `Q1. ஆஸ்திரேலியாவின் தலைநகரம் எது?
A) சிட்னி
B) கான்பெர்ரா
C) மெல்போர்ன்
D) பெர்த்
Answer: B
Time: 15

Q2. 2 + 2 எவ்வளவு?
A) 3
B) 4
C) 5
D) 6
Answer: C
Time: 10`;

const sampleHi = `Q1. ऑस्ट्रेलिया की राजधानी क्या है?
A) सिडनी
B) कैनबरा
C) मेलबर्न
D) पर्थ
Answer: B
Time: 15`;

{
  const parsedEn = parseQuestionText(sampleEn, 'en');
  const parsedTa = parseQuestionText(sampleTa, 'ta');
  const parsedHi = parseQuestionText(sampleHi, 'hi');

  assert.equal(parsedEn.length, 2);
  assert.equal(parsedTa.length, 2);
  assert.equal(parsedHi.length, 1);

  assert.equal(parsedEn[0].options[1], 'Canberra');
  assert.equal(parsedTa[0].options[1], 'கான்பெர்ரா');
  assert.equal(parsedHi[0].options[1], 'कैनबरा');

  const merged = mergeMultilingualQuestions({ en: parsedEn, ta: parsedTa, hi: parsedHi }, []);
  assert.equal(merged.questions.length, 2);
  assert.ok(merged.globalWarnings.length > 0, 'Count mismatch warning expected');
  assert.ok(
    merged.questions[1].flags.some((f) => f.code === 'answer_mismatch'),
    'Q2 answer mismatch between EN (B) and TA (C) must be flagged'
  );
  assert.ok(
    merged.questions[1].flags.some((f) => f.code === 'missing_translation' && f.lang === 'hi'),
    'Missing Hindi translation for Q2 must be flagged'
  );
}

// 3. Garbled Indic script detection tests
{
  assert.equal(detectGarbledOrScannedText('', 'en').garbled, true);
  assert.equal(detectGarbledOrScannedText(sampleTa, 'ta').garbled, false);
  assert.equal(detectGarbledOrScannedText(sampleHi, 'hi').garbled, false);
  assert.equal(
    detectGarbledOrScannedText('Q1. asdf jklm qwerty zxcv A) foo B) bar C) baz D) qux Answer: A', 'ta').garbled,
    true,
    'Latin mojibake inside Tamil PDF must trigger OCR fallback'
  );
}

// 4. Multilingual nickname profanity filter tests
{
  assert.equal(checkNickname('Aarav').valid, true);
  assert.equal(checkNickname('கவிதா').valid, true);
  assert.equal(checkNickname('आरव').valid, true);
  assert.equal(checkNickname('fuck123').valid, false);
  assert.equal(checkNickname('லூசு').valid, false);
  assert.equal(checkNickname('कमीना').valid, false);
}

console.log('All scoring, multilingual PDF parser, OCR garble detection, and profanity tests passed.');
