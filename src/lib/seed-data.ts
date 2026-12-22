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
      hi: 'विश्व स्प्रिंट: राजधानियाँ, विज्ञान और संस्कृति',
    },
    description: {
      en: 'Fast 6-question trilingual showdown built for 100-player live arenas.',
      ta: '100 வீரர்கள் நேரடியாக விளையாடும் 6 கேள்விகள் கொண்ட மும்மொழிப் போட்டி.',
      hi: '100 खिलाड़ियों के लाइव मुकाबले के लिए 6 प्रश्नों की त्रिभाषी क्विज़।',
    },
    sourceLanguages: ['en', 'ta', 'hi'],
    isRanked: true,
    questions: [
      {
        questionNumber: 1,
        category: 'Geography',
        language: 'ta',
        timeLimitSec: 15,
        correctIndex: 1,
        prompt: {
          en: 'What is the capital of Australia?',
          ta: 'ஆஸ்திரேலியாவின் தலைநகரம் எது?',
          hi: 'ऑस्ट्रेलिया की राजधानी क्या है?',
        },
        options: {
          en: ['Sydney', 'Canberra', 'Melbourne', 'Perth'],
          ta: ['சிட்னி', 'கான்பெர்ரா', 'மெல்போர்ன்', 'பெர்த்'],
          hi: ['सिडनी', 'कैनबरा', 'मेलबर्न', 'पर्थ'],
        },
        explanation: {
          en: 'Canberra was chosen in 1908 as a compromise between rivals Sydney and Melbourne.',
          ta: 'சிட்னி மற்றும் மெல்போர்ன் நகரங்களுக்கிடையேயான சமரசமாக 1908 இல் கான்பெர்ரா தேர்ந்தெடுக்கப்பட்டது.',
          hi: 'सिडनी और मेलबर्न के बीच समझौते के तौर पर 1908 में कैनबरा को राजधानी चुना गया था।',
        },
      },
      {
        questionNumber: 2,
        category: 'Space',
        language: 'en',
        timeLimitSec: 15,
        correctIndex: 2,
        prompt: {
          en: 'Which planet in our solar system has the largest ring system?',
          ta: 'நமது சூரிய குடும்பத்தில் மிகப்பெரிய வளைய அமைப்பைக் கொண்ட கோள் எது?',
          hi: 'हमारे सौर मंडल में किस ग्रह के पास सबसे बड़ा वलय (रिंग) तंत्र है?',
        },
        options: {
          en: ['Jupiter', 'Uranus', 'Saturn', 'Neptune'],
          ta: ['வியாழன்', 'யுரேனஸ்', 'சனி', 'நெப்டியூன்'],
          hi: ['बृहस्पति', 'अरुण (यूरेनस)', 'शनि', 'वरुण (नेपच्यून)'],
        },
        explanation: {
          en: 'Saturn’s bright rings are made mainly of billions of ice and rock particles.',
          ta: 'சனியின் பிரகாசமான வளையங்கள் பனிக்கட்டி மற்றும் பாறைத் துகள்களால் ஆனவை.',
          hi: 'शनि के चमकदार वलय मुख्य रूप से अरबों बर्फ और चट्टानों के कणों से बने हैं।',
        },
      },
      {
        questionNumber: 3,
        category: 'Science',
        language: 'hi',
        timeLimitSec: 15,
        correctIndex: 0,
        prompt: {
          en: 'Which element has the chemical symbol Au?',
          ta: 'Au என்ற வேதியியல் குறியீட்டைக் கொண்ட தனிமம் எது?',
          hi: 'किस तत्व का रासायनिक प्रतीक Au है?',
        },
        options: {
          en: ['Gold', 'Silver', 'Copper', 'Argon'],
          ta: ['தங்கம்', 'வெள்ளி', 'செம்பு', 'ஆர்கான்'],
          hi: ['सोना', 'चाँदी', 'ताँबा', 'आर्गन'],
        },
        explanation: {
          en: 'Au comes from the Latin word aurum, meaning “shining dawn.”',
          ta: 'Au என்பது லத்தீன் மொழியின் aurum (ஒளிரும் விடியல்) என்ற சொல்லிலிருந்து வந்தது.',
          hi: 'Au लैटिन शब्द aurum से लिया गया है, जिसका अर्थ है “चमकता सवेरा”।',
        },
      },
      {
        questionNumber: 4,
        category: 'Heritage',
        language: 'ta',
        timeLimitSec: 15,
        correctIndex: 3,
        prompt: {
          en: 'Which ancient Tamil text is celebrated as the Universal Veda (Ulaga Podhumarai)?',
          ta: 'உலகப் பொதுமறை என்று போற்றப்படும் பண்டைய தமிழ் நூல் எது?',
          hi: 'किस प्राचीन तमिल ग्रंथ को “उलग पोधुमरै” (विश्व वेद) कहा जाता है?',
        },
        options: {
          en: ['Silappatikaram', 'Tolkappiyam', 'Manimekalai', 'Thirukkural'],
          ta: ['சிலப்பதிகாரம்', 'தொல்காப்பியம்', 'மணிமேகலை', 'திருக்குறள்'],
          hi: ['शिलप्पादिकारम', 'तोलकाप्पियम', 'मणिमेकलै', 'तिरुक्कुरल'],
        },
        explanation: {
          en: 'Written by Thiruvalluvar, Thirukkural contains 1,330 couplets on virtue, wealth, and love.',
          ta: 'திருவள்ளுவரால் இயற்றப்பட்ட திருக்குறளில் அறம், பொருள், இன்பம் குறித்த 1,330 குறட்பாக்கள் உள்ளன.',
          hi: 'तिरुवल्लुवर द्वारा रचित तिरुक्कुरल में धर्म, अर्थ और प्रेम पर 1,330 दोहे हैं।',
        },
      },
      {
        questionNumber: 5,
        category: 'Technology',
        language: 'en',
        timeLimitSec: 12,
        correctIndex: 1,
        prompt: {
          en: 'Which HTTP protocol mechanism streams one-way live updates over EventSource?',
          ta: 'EventSource மூலம் ஒருவழி நேரடி புதுப்பிப்புகளை அனுப்பும் HTTP தொழில்நுட்பம் எது?',
          hi: 'EventSource पर एकतरफ़ा लाइव अपडेट स्ट्रीम करने वाली HTTP तकनीक कौन सी है?',
        },
        options: {
          en: ['WebRTC', 'Server-Sent Events', 'GraphQL Batching', 'FTP Passive'],
          ta: ['WebRTC', 'Server-Sent Events (SSE)', 'GraphQL Batching', 'FTP Passive'],
          hi: ['WebRTC', 'Server-Sent Events (SSE)', 'GraphQL Batching', 'FTP Passive'],
        },
        explanation: {
          en: 'Server-Sent Events keep a standard HTTP connection open with automatic browser reconnect.',
          ta: 'SSE ஒரு சாதாரண HTTP இணைப்பைத் திறந்து வைத்து தானாகவே மீண்டும் இணைக்கும் வசதியைத் தருகிறது.',
          hi: 'Server-Sent Events एक सामान्य HTTP कनेक्शन खुला रखती हैं और स्वतः पुनः जुड़ जाती हैं।',
        },
      },
      {
        questionNumber: 6,
        category: 'Geography',
        language: 'hi',
        timeLimitSec: 15,
        correctIndex: 2,
        prompt: {
          en: 'Which river is known as the longest river in India?',
          ta: 'இந்தியாவின் மிக நீளமான நதி எது?',
          hi: 'भारत की सबसे लंबी नदी कौन सी है?',
        },
        options: {
          en: ['Yamuna', 'Godavari', 'Ganga', 'Kaveri'],
          ta: ['யமுனை', 'கோதாவரி', 'கங்கை', 'காவிரி'],
          hi: ['यमुना', 'गोदावरी', 'गंगा', 'कावेरी'],
        },
        explanation: {
          en: 'The Ganga flows over 2,500 km across northern India before emptying into the Bay of Bengal.',
          ta: 'கங்கை நதி 2,500 கி.மீ.க்கு மேல் பாய்ந்து வங்காள விரிகுடாவில் கலக்கிறது.',
          hi: 'गंगा नदी उत्तर भारत में 2,500 किमी से अधिक बहकर बंगाल की खाड़ी में मिलती है।',
        },
      },
    ],
  },
  {
    slug: 'science-blitz-trilingual',
    title: {
      en: 'Science & Speed Blitz',
      ta: 'அறிவியல் மற்றும் வேகப் போட்டி',
      hi: 'विज्ञान और गति ब्लिट्ज़',
    },
    description: {
      en: 'Rapid-fire physics, biology, and computing questions with 12-second timers.',
      ta: '12 விநாடி நேரத்துடன் இயற்பியல், உயிரியல் மற்றும் கணினி கேள்விகள்.',
      hi: '12 सेकंड के टाइमर के साथ भौतिकी, जीवविज्ञान और कंप्यूटर के तेज़ प्रश्न।',
    },
    sourceLanguages: ['en', 'ta', 'hi'],
    isRanked: true,
    questions: [
      {
        questionNumber: 1,
        category: 'Physics',
        language: 'en',
        timeLimitSec: 12,
        correctIndex: 0,
        prompt: {
          en: 'At approximately what speed does light travel in a vacuum?',
          ta: 'வெற்றிடத்தில் ஒளி தோராயமாக எந்த வேகத்தில் பயணிக்கிறது?',
          hi: 'निर्वात (वैक्यूम) में प्रकाश लगभग किस गति से यात्रा करता है?',
        },
        options: {
          en: ['300,000 km/s', '150,000 km/s', '30,000 km/s', '1,000,000 km/s'],
          ta: ['300,000 கி.மீ/வி', '150,000 கி.மீ/வி', '30,000 கி.மீ/வி', '1,000,000 கி.மீ/வி'],
          hi: ['300,000 किमी/सेकंड', '150,000 किमी/सेकंड', '30,000 किमी/सेकंड', '1,000,000 किमी/सेकंड'],
        },
        explanation: {
          en: 'The exact speed of light in vacuum is 299,792,458 meters per second.',
          ta: 'வெற்றிடத்தில் ஒளியின் துல்லியமான வேகம் விநாடிக்கு 299,792,458 மீட்டர்.',
          hi: 'निर्वात में प्रकाश की सटीक गति 299,792,458 मीटर प्रति सेकंड है।',
        },
      },
      {
        questionNumber: 2,
        category: 'Biology',
        language: 'ta',
        timeLimitSec: 12,
        correctIndex: 3,
        prompt: {
          en: 'Which organelle is commonly called the powerhouse of the cell?',
          ta: 'செல்லின் ஆற்றல் மையம் (powerhouse) என்று அழைக்கப்படும் உறுப்பு எது?',
          hi: 'कोशिका का पावरहाउस (ऊर्जा घर) किस अंगक को कहा जाता है?',
        },
        options: {
          en: ['Ribosome', 'Golgi body', 'Nucleus', 'Mitochondrion'],
          ta: ['ரைபோசோம்', 'கோல்கி உறுப்பு', 'உட்கரு', 'மைட்டோகாண்ட்ரியா'],
          hi: ['राइबोसोम', 'गॉल्जी बॉडी', 'केंद्रक', 'माइटोकॉन्ड्रिया'],
        },
        explanation: {
          en: 'Mitochondria generate most of the cell’s supply of ATP used as chemical energy.',
          ta: 'மைட்டோகாண்ட்ரியா செல்லுக்குத் தேவையான ATP ஆற்றலை உற்பத்தி செய்கிறது.',
          hi: 'माइटोकॉन्ड्रिया कोशिका के लिए रासायनिक ऊर्जा (ATP) का अधिकांश भाग उत्पन्न करता है।',
        },
      },
      {
        questionNumber: 3,
        category: 'Space',
        language: 'hi',
        timeLimitSec: 12,
        correctIndex: 1,
        prompt: {
          en: 'What was the name of India’s first lunar lander to touch down near the Moon’s south pole?',
          ta: 'நிலவின் தென் துருவத்தில் தரையிறங்கிய இந்தியாவின் முதல் லேண்டர் எது?',
          hi: 'चंद्रमा के दक्षिणी ध्रुव के पास उतरने वाले भारत के पहले लैंडर का नाम क्या है?',
        },
        options: {
          en: ['Pragyan', 'Vikram', 'Aditya', 'Gaganyaan'],
          ta: ['பிரக்யான்', 'விக்ரம்', 'ஆதித்யா', 'ககன்யான்'],
          hi: ['प्रज्ञान', 'विक्रम', 'आदित्य', 'गगनयान'],
        },
        explanation: {
          en: 'Chandrayaan-3’s Vikram lander achieved a soft landing on August 23, 2023.',
          ta: 'சந்திரயான்-3 இன் விக்ரம் லேண்டர் ஆகஸ்ட் 23, 2023 அன்று மென்மையாகத் தரையிறங்கியது.',
          hi: 'चंद्रयान-3 के विक्रम लैंडर ने 23 अगस्त 2023 को सफल सॉफ्ट लैंडिंग की थी।',
        },
      },
      {
        questionNumber: 4,
        category: 'Computing',
        language: 'en',
        timeLimitSec: 12,
        correctIndex: 2,
        prompt: {
          en: 'Which HTTP status code means "Too Many Requests" due to rate limiting?',
          ta: 'அதிக கோரிக்கைகளைத் தடுக்கும் (rate limit) HTTP நிலைக் குறியீடு எது?',
          hi: 'रेट लिमिटिंग के कारण “Too Many Requests” दर्शाने वाला HTTP स्टेटस कोड कौन सा है?',
        },
        options: {
          en: ['401', '403', '429', '503'],
          ta: ['401', '403', '429', '503'],
          hi: ['401', '403', '429', '503'],
        },
        explanation: {
          en: '429 tells clients to slow down and retry after the Retry-After window.',
          ta: '429 என்பது குறிப்பிட்ட நேரத்திற்குப் பிறகு மீண்டும் முயற்சிக்கச் சொல்லும் குறியீடு.',
          hi: '429 क्लाइंट को बताता है कि निर्धारित समय के बाद पुनः प्रयास करें।',
        },
      },
      {
        questionNumber: 5,
        category: 'Chemistry',
        language: 'ta',
        timeLimitSec: 15,
        correctIndex: 1,
        prompt: {
          en: 'What is the most abundant gas in Earth’s atmosphere?',
          ta: 'பூமியின் வளிமண்டலத்தில் அதிக அளவில் உள்ள வாயு எது?',
          hi: 'पृथ्वी के वायुमंडल में सबसे अधिक मात्रा में पाई जाने वाली गैस कौन सी है?',
        },
        options: {
          en: ['Oxygen', 'Nitrogen', 'Carbon Dioxide', 'Argon'],
          ta: ['ஆக்சிஜன்', 'நைட்ரஜன்', 'கார்பன் டை ஆக்சைடு', 'ஆர்கான்'],
          hi: ['ऑक्सीजन', 'नाइट्रोजन', 'कार्बन डाइऑक्साइड', 'आर्गन'],
        },
        explanation: {
          en: 'Nitrogen makes up about 78% of Earth’s dry atmosphere.',
          ta: 'பூமியின் வளிமண்டலத்தில் சுமார் 78% நைட்ரஜன் உள்ளது.',
          hi: 'पृथ्वी के शुष्क वायुमंडल का लगभग 78% भाग नाइट्रोजन है।',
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
