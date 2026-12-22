import type { LanguageCode, LocalizedOptions, LocalizedText } from '@/src/db/schema.ts';

export interface SeedQuestion {
  questionNumber: number;
  category: string;
  language: LanguageCode;
  timeLimitSec: number;
  correctIndex: number;
  prompt: LocalizedText;
  options: LocalizedOptions;
  explanation: LocalizedText;
}

export interface SeedQuiz {
  slug: string;
  title: LocalizedText;
  description: LocalizedText;
  sourceLanguages: LanguageCode[];
  isRanked: boolean;
  questions: SeedQuestion[];
}

export const SEED_QUIZZES: SeedQuiz[] = [
  {
    slug: 'world-sprint-trilingual',
    title: {
      en: 'World Sprint: Capitals, Science & Culture',
      ta: 'உலக வேகப் போட்டி: தலைநகரங்கள், அறிவியல் மற்றும் பண்பாடு',
    },
    description: {
      en: 'Fast 6-question bilingual showdown built for 100-player live arenas.',
      ta: '100 வீரர்கள் நேரடியாக விளையாடும் 6 கேள்விகள் கொண்ட இருமொழிப் போட்டி.',
    },
    sourceLanguages: ['en', 'ta'],
    isRanked: true,
    questions: [
      {
        questionNumber: 1,
        category: 'Geography',
        language: 'ta',
        timeLimitSec: 60,
        correctIndex: 1,
        prompt: {
          en: 'What is the capital of Australia?',
          ta: 'ஆஸ்திரேலியாவின் தலைநகரம் எது?',
        },
        options: {
          en: ['Sydney', 'Canberra', 'Melbourne', 'Perth'],
          ta: ['சிட்னி', 'கான்பெர்ரா', 'மெல்போர்ன்', 'பெர்த்'],
        },
        explanation: {
          en: 'Canberra was chosen in 1908 as a compromise between rivals Sydney and Melbourne.',
          ta: 'சிட்னி மற்றும் மெல்போர்ன் நகரங்களுக்கிடையேயான சமரசமாக 1908 இல் கான்பெர்ரா தேர்ந்தெடுக்கப்பட்டது.',
        },
      },
      {
        questionNumber: 2,
        category: 'Space',
        language: 'en',
        timeLimitSec: 60,
        correctIndex: 2,
        prompt: {
          en: 'Which planet in our solar system has the largest ring system?',
          ta: 'நமது சூரிய குடும்பத்தில் மிகப்பெரிய வளைய அமைப்பைக் கொண்ட கோள் எது?',
        },
        options: {
          en: ['Jupiter', 'Uranus', 'Saturn', 'Neptune'],
          ta: ['வியாழன்', 'யுரேனஸ்', 'சனி', 'நெப்டியூன்'],
        },
        explanation: {
          en: 'Saturn’s bright rings are made mainly of billions of ice and rock particles.',
          ta: 'சனியின் பிரகாசமான வளையங்கள் பனிக்கட்டி மற்றும் பாறைத் துகள்களால் ஆனவை.',
        },
      },
      {
        questionNumber: 3,
        category: 'Science',
        language: 'en',
        timeLimitSec: 60,
        correctIndex: 0,
        prompt: {
          en: 'Which element has the chemical symbol Au?',
          ta: 'Au என்ற வேதியியல் குறியீட்டைக் கொண்ட தனிமம் எது?',
        },
        options: {
          en: ['Gold', 'Silver', 'Copper', 'Argon'],
          ta: ['தங்கம்', 'வெள்ளி', 'செம்பு', 'ஆர்கான்'],
        },
        explanation: {
          en: 'Au comes from the Latin word aurum, meaning “shining dawn.”',
          ta: 'Au என்பது லத்தீன் மொழியின் aurum (ஒளிரும் விடியல்) என்ற சொல்லிலிருந்து வந்தது.',
        },
      },
      {
        questionNumber: 4,
        category: 'Heritage',
        language: 'ta',
        timeLimitSec: 60,
        correctIndex: 3,
        prompt: {
          en: 'Which ancient Tamil text is celebrated as the Universal Veda (Ulaga Podhumarai)?',
          ta: 'உலகப் பொதுமறை என்று போற்றப்படும் பண்டைய தமிழ் நூல் எது?',
        },
        options: {
          en: ['Silappatikaram', 'Tolkappiyam', 'Manimekalai', 'Thirukkural'],
          ta: ['சிலப்பதிகாரம்', 'தொல்காப்பியம்', 'மணிமேகலை', 'திருக்குறள்'],
        },
        explanation: {
          en: 'Written by Thiruvalluvar, Thirukkural contains 1,330 couplets on virtue, wealth, and love.',
          ta: 'திருவள்ளுவரால் இயற்றப்பட்ட திருக்குறளில் அறம், பொருள், இன்பம் குறித்த 1,330 குறட்பாக்கள் உள்ளன.',
        },
      },
      {
        questionNumber: 5,
        category: 'Technology',
        language: 'en',
        timeLimitSec: 60,
        correctIndex: 1,
        prompt: {
          en: 'Which HTTP protocol mechanism streams one-way live updates over EventSource?',
          ta: 'EventSource மூலம் ஒருவழி நேரடி புதுப்பிப்புகளை அனுப்பும் HTTP தொழில்நுட்பம் எது?',
        },
        options: {
          en: ['WebRTC', 'Server-Sent Events', 'GraphQL Batching', 'FTP Passive'],
          ta: ['WebRTC', 'Server-Sent Events (SSE)', 'GraphQL Batching', 'FTP Passive'],
        },
        explanation: {
          en: 'Server-Sent Events keep a standard HTTP connection open with automatic browser reconnect.',
          ta: 'SSE ஒரு சாதாரண HTTP இணைப்பைத் திறந்து வைத்து தானாகவே மீண்டும் இணைக்கும் வசதியைத் தருகிறது.',
        },
      },
      {
        questionNumber: 6,
        category: 'Geography',
        language: 'ta',
        timeLimitSec: 60,
        correctIndex: 2,
        prompt: {
          en: 'Which river is known as the longest river in India?',
          ta: 'இந்தியாவின் மிக நீளமான நதி எது?',
        },
        options: {
          en: ['Yamuna', 'Godavari', 'Ganga', 'Kaveri'],
          ta: ['யமுனை', 'கோதாவரி', 'கங்கை', 'காவிரி'],
        },
        explanation: {
          en: 'The Ganga flows over 2,500 km across northern India before emptying into the Bay of Bengal.',
          ta: 'கங்கை நதி 2,500 கி.மீ.க்கு மேல் பாய்ந்து வங்காள விரிகுடாவில் கலக்கிறது.',
        },
      },
    ],
  },
  {
    slug: 'science-blitz-trilingual',
    title: {
      en: 'Science & Speed Blitz',
      ta: 'அறிவியல் மற்றும் வேகப் போட்டி',
    },
    description: {
      en: 'Rapid-fire physics, biology, and computing questions with 60-second timers.',
      ta: '60 விநாடி நேரத்துடன் இயற்பியல், உயிரியல் மற்றும் கணினி கேள்விகள்.',
    },
    sourceLanguages: ['en', 'ta'],
    isRanked: true,
    questions: [
      {
        questionNumber: 1,
        category: 'Physics',
        language: 'en',
        timeLimitSec: 60,
        correctIndex: 0,
        prompt: {
          en: 'At approximately what speed does light travel in a vacuum?',
          ta: 'வெற்றிடத்தில் ஒளி தோராயமாக எந்த வேகத்தில் பயணிக்கிறது?',
        },
        options: {
          en: ['300,000 km/s', '150,000 km/s', '30,000 km/s', '1,000,000 km/s'],
          ta: ['300,000 கி.மீ/வி', '150,000 கி.மீ/வி', '30,000 கி.மீ/வி', '1,000,000 கி.மீ/வி'],
        },
        explanation: {
          en: 'The exact speed of light in vacuum is 299,792,458 meters per second.',
          ta: 'வெற்றிடத்தில் ஒளியின் துல்லியமான வேகம் விநாடிக்கு 299,792,458 மீட்டர்.',
        },
      },
      {
        questionNumber: 2,
        category: 'Biology',
        language: 'ta',
        timeLimitSec: 60,
        correctIndex: 3,
        prompt: {
          en: 'Which organelle is commonly called the powerhouse of the cell?',
          ta: 'செல்லின் ஆற்றல் மையம் (powerhouse) என்று அழைக்கப்படும் உறுப்பு எது?',
        },
        options: {
          en: ['Ribosome', 'Golgi body', 'Nucleus', 'Mitochondrion'],
          ta: ['ரைபோசோம்', 'கோல்கி உறுப்பு', 'உட்கரு', 'மைட்டோகாண்ட்ரியா'],
        },
        explanation: {
          en: 'Mitochondria generate most of the cell’s supply of ATP used as chemical energy.',
          ta: 'மைட்டோகாண்ட்ரியா செல்லுக்குத் தேவையான ATP ஆற்றலை உற்பத்தி செய்கிறது.',
        },
      },
      {
        questionNumber: 3,
        category: 'Space',
        language: 'en',
        timeLimitSec: 60,
        correctIndex: 1,
        prompt: {
          en: 'What was the name of India’s first lunar lander to touch down near the Moon’s south pole?',
          ta: 'நிலவின் தென் துருவத்தில் தரையிறங்கிய இந்தியாவின் முதல் லேண்டர் எது?',
        },
        options: {
          en: ['Pragyan', 'Vikram', 'Aditya', 'Gaganyaan'],
          ta: ['பிரக்யான்', 'விக்ரம்', 'ஆதித்யா', 'ககன்யான்'],
        },
        explanation: {
          en: 'Chandrayaan-3’s Vikram lander achieved a soft landing on August 23, 2023.',
          ta: 'சந்திரயான்-3 இன் விக்ரம் லேண்டர் ஆகஸ்ட் 23, 2023 அன்று மென்மையாகத் தரையிறங்கியது.',
        },
      },
      {
        questionNumber: 4,
        category: 'Computing',
        language: 'en',
        timeLimitSec: 60,
        correctIndex: 2,
        prompt: {
          en: 'Which HTTP status code means "Too Many Requests" due to rate limiting?',
          ta: 'அதிக கோரிக்கைகளைத் தடுக்கும் (rate limit) HTTP நிலைக் குறியீடு எது?',
        },
        options: {
          en: ['401', '403', '429', '503'],
          ta: ['401', '403', '429', '503'],
        },
        explanation: {
          en: '429 tells clients to slow down and retry after the Retry-After window.',
          ta: '429 என்பது குறிப்பிட்ட நேரத்திற்குப் பிறகு மீண்டும் முயற்சிக்கச் சொல்லும் குறியீடு.',
        },
      },
      {
        questionNumber: 5,
        category: 'Chemistry',
        language: 'ta',
        timeLimitSec: 60,
        correctIndex: 1,
        prompt: {
          en: 'What is the most abundant gas in Earth’s atmosphere?',
          ta: 'பூமியின் வளிமண்டலத்தில் அதிக அளவில் உள்ள வாயு எது?',
        },
        options: {
          en: ['Oxygen', 'Nitrogen', 'Carbon Dioxide', 'Argon'],
          ta: ['ஆக்சிஜன்', 'நைட்ரஜன்', 'கார்பன் டை ஆக்சைடு', 'ஆர்கான்'],
        },
        explanation: {
          en: 'Nitrogen makes up about 78% of Earth’s dry atmosphere.',
          ta: 'பூமியின் வளிமண்டலத்தில் சுமார் 78% நைட்ரஜன் உள்ளது.',
        },
      },
    ],
  },
];

export function getSamplePdfText(lang: LanguageCode): string {
  const quiz = SEED_QUIZZES[0]!;
  return quiz.questions
    .slice(0, 4)
    .map((q) => {
      const prompt = q.prompt[lang] || q.prompt.en || '';
      const opts = q.options[lang] || q.options.en || ['', '', '', ''];
      const letter = ['A', 'B', 'C', 'D'][q.correctIndex] || 'A';
      const exp = q.explanation[lang] || q.explanation.en || '';
      return [
        `Q${q.questionNumber}. ${prompt}`,
        `A) ${opts[0]}`,
        `B) ${opts[1]}`,
        `C) ${opts[2]}`,
        `D) ${opts[3]}`,
        `Answer: ${letter}`,
        `Time: ${q.timeLimitSec}`,
        `Category: ${q.category}`,
        `Explanation: ${exp}`,
      ].join('\n');
    })
    .join('\n\n');
}
