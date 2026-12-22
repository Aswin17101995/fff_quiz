import type { LanguageCode } from '@/src/db/schema.ts';

export const LANGUAGE_META: Record<
  LanguageCode,
  { code: LanguageCode; label: string; nativeLabel: string; short: string; fontClass: string }
> = {
  en: {
    code: 'en',
    label: 'English',
    nativeLabel: 'English',
    short: 'EN',
    fontClass: 'font-sans',
  },
  ta: {
    code: 'ta',
    label: 'Tamil',
    nativeLabel: 'தமிழ்',
    short: 'தமிழ்',
    fontClass: 'font-tamil',
  },
  hi: {
    code: 'hi',
    label: 'Hindi',
    nativeLabel: 'हिन्दी',
    short: 'हिन्दी',
    fontClass: 'font-devanagari',
  },
};

export interface Dictionary {
  brand: string;
  nav: {
    play: string;
    host: string;
    leaderboard: string;
    avatar: string;
    signIn: string;
    signOut: string;
  };
  hero: {
    title: string;
    subtitle: string;
    joinTitle: string;
    joinSubtitle: string;
    roomCodeLabel: string;
    roomCodePlaceholder: string;
    nicknameLabel: string;
    nicknamePlaceholder: string;
    languageLabel: string;
    joinButton: string;
    hostCta: string;
    browseQuizzes: string;
    latencyNote: string;
    featuredQuizzes: string;
    questionsCount: string;
    rankedLabel: string;
    casualLabel: string;
    hostThisQuiz: string;
    quickJoinNote: string;
  };
  theme: {
    light: string;
    dark: string;
  };
  errors: {
    invalidCode: string;
    roomNotFound: string;
    roomFull: string;
    nicknameEmpty: string;
    nicknameLong: string;
    nicknameChars: string;
    nicknameProfanity: string;
    nicknameExists: string;
    authRequired: string;
    hostOnly: string;
    alreadyAnswered: string;
    lateAnswer: string;
    generic: string;
    invalidPdf: string;
    pdfTooLarge: string;
  };
  room: {
    lobby: string;
    roomCode: string;
    shareLink: string;
    copied: string;
    scanToJoin: string;
    playersJoined: string;
    waitingForHost: string;
    changeLanguage: string;
    startGame: string;
    nextQuestion: string;
    lockAnswers: string;
    revealAnswer: string;
    showStandings: string;
    showPodium: string;
    endGame: string;
    questionOf: string;
    getReady: string;
    timeUp: string;
    answersIn: string;
    answerLocked: string;
    youAreRight: string;
    youAreWrong: string;
    noAnswer: string;
    basePoints: string;
    speedBonus: string;
    totalScore: string;
    yourRank: string;
    standings: string;
    podiumTitle: string;
    playAgain: string;
    backHome: string;
    muteSound: string;
    unmuteSound: string;
    reconnecting: string;
    connected: string;
    keyboardHint: string;
    rankedActive: string;
    rankedHostExcluded: string;
    rankedSignInNotice: string;
    missingTranslationWarning: string;
    fallbackShown: string;
    hostControls: string;
    bigScreenLink: string;
    removePlayer: string;
    latencyExplanation: string;
    noPlayersYet: string;
    streak: string;
    explanationLabel: string;
    viewLeaderboard: string;
    you: string;
    points: string;
  };
  host: {
    title: string;
    subtitle: string;
    signInPrompt: string;
    uploadTab: string;
    libraryTab: string;
    quizTitleEn: string;
    quizTitleTa: string;
    quizTitleHi: string;
    uploadLabel: string;
    uploadHint: string;
    parseButton: string;
    parsing: string;
    ocrBadge: string;
    needsReview: string;
    approved: string;
    approveQuiz: string;
    rankedToggle: string;
    createRoom: string;
    rankedMode: string;
    casualMode: string;
    samplesHeading: string;
    downloadSample: string;
    flagsHeading: string;
    categoryChart: string;
    timeLimitChart: string;
    languageChart: string;
    questionCardTitle: string;
    saveQuiz: string;
    saving: string;
    savedSuccess: string;
    noQuizzes: string;
    originalPdfPreview: string;
    addQuestion: string;
    deleteQuestion: string;
    timeSec: string;
    categoryLabel: string;
    correctAnswerLabel: string;
    explanationLabel: string;
    crossLangMismatch: string;
    missingInLang: string;
    approvedReady: string;
    draftLabel: string;
  };
  leaderboard: {
    title: string;
    subtitle: string;
    allTime: string;
    weekly: string;
    daily: string;
    rank: string;
    player: string;
    language: string;
    accuracy: string;
    avgSpeed: string;
    score: string;
    yourBest: string;
    noScores: string;
    rulesNote: string;
    liveRefresh: string;
  };
  avatar: {
    title: string;
    subtitle: string;
    galleryTab: string;
    builderTab: string;
    face: string;
    color: string;
    accessory: string;
    saveAvatar: string;
    saved: string;
    preview: string;
    faces: Record<string, string>;
    accessories: Record<string, string>;
  };
}

const en: Dictionary = {
  brand: 'Enna Speed Da!',
  nav: {
    play: 'Play',
    host: 'Host Studio',
    leaderboard: 'Leaderboard',
    avatar: 'Avatar',
    signIn: 'Sign in',
    signOut: 'Sign out',
  },
  hero: {
    title: 'Compete live at full speed — question by question',
    subtitle:
      'Independent timers per question, dual Top 10 standings after every round, and per-question English, Tamil, or Hindi content. Up to 100 players per room.',
    joinTitle: 'Join a live room',
    joinSubtitle: 'Enter a 6-character code or scan the host QR code.',
    roomCodeLabel: 'Room code',
    roomCodePlaceholder: 'e.g. K7M2P9',
    nicknameLabel: 'Nickname',
    nicknamePlaceholder: 'Your display name',
    languageLabel: 'Language',
    joinButton: 'Join room',
    hostCta: 'Host a quiz',
    browseQuizzes: 'Ready-to-play quizzes',
    latencyNote:
      'Answers are timed when they reach the server. Your timer ring syncs to the server clock to keep every player fair.',
    featuredQuizzes: 'Featured quizzes',
    questionsCount: 'questions',
    rankedLabel: 'Ranked',
    casualLabel: 'Casual',
    hostThisQuiz: 'Launch room',
    quickJoinNote: 'Guests can play casual rooms immediately. Each question displays in its own configured language.',
  },
  theme: {
    light: 'Light',
    dark: 'Dark',
  },
  errors: {
    invalidCode: 'Enter a valid 6-character room code.',
    roomNotFound: 'Room not found or already closed.',
    roomFull: 'This room has reached the 100-player limit.',
    nicknameEmpty: 'Nickname must be at least 2 characters.',
    nicknameLong: 'Nickname must be 24 characters or fewer.',
    nicknameChars: 'Use letters, numbers, spaces, dots, hyphens, or underscores only.',
    nicknameProfanity: 'Please pick a respectful nickname.',
    nicknameExists: 'User already existing',
    authRequired: 'Sign in to continue.',
    hostOnly: 'Only the room host can perform this action.',
    alreadyAnswered: 'Your answer for this question is already locked in.',
    lateAnswer: 'Time is up — late answers are ignored.',
    generic: 'Something went wrong. Please try again.',
    invalidPdf: 'Please upload a valid PDF file.',
    pdfTooLarge: 'PDF file exceeds the 10 MB limit.',
  },
  room: {
    lobby: 'Lobby',
    roomCode: 'Room code',
    shareLink: 'Copy invite link',
    copied: 'Link copied',
    scanToJoin: 'Scan to join',
    playersJoined: 'Players joined',
    waitingForHost: 'Waiting for the host to start the round…',
    changeLanguage: 'Switch language',
    startGame: 'Start game',
    nextQuestion: 'Next question',
    lockAnswers: 'Lock answers',
    revealAnswer: 'Reveal answer',
    showStandings: 'Show standings',
    showPodium: 'Show podium',
    endGame: 'End room',
    questionOf: 'Question',
    getReady: 'Get ready',
    timeUp: 'Time is up',
    answersIn: 'answers locked',
    answerLocked: 'Answer received — waiting for reveal',
    youAreRight: 'Correct',
    youAreWrong: 'Incorrect',
    noAnswer: 'No answer submitted',
    basePoints: 'Base',
    speedBonus: 'Speed bonus',
    totalScore: 'Total score',
    yourRank: 'Rank',
    standings: 'Standings',
    podiumTitle: 'Final podium',
    playAgain: 'Host another round',
    backHome: 'Back to home',
    muteSound: 'Mute',
    unmuteSound: 'Sound on',
    reconnecting: 'Reconnecting…',
    connected: 'Live',
    keyboardHint: 'Shortcuts: press 1–4 to answer',
    rankedActive: 'Ranked match — first attempt per quiz counts globally',
    rankedHostExcluded: 'Host scores are excluded from ranked standings.',
    rankedSignInNotice: 'Sign in to save your score to the global ranked leaderboard.',
    missingTranslationWarning: 'Some questions are missing translations and will show the original language:',
    fallbackShown: 'Shown in original language',
    hostControls: 'Host controls',
    bigScreenLink: 'Open big-screen host view',
    removePlayer: 'Remove',
    latencyExplanation:
      'Every question carries a server start timestamp. Clients estimate clock offset from SSE heartbeats so countdown rings match the server. Scoring uses the server receipt time minus the server start time.',
    noPlayersYet: 'Share the room code or QR so players can join.',
    streak: 'streak',
    explanationLabel: 'Explanation',
    viewLeaderboard: 'View global leaderboard',
    you: 'You',
    points: 'pts',
  },
  host: {
    title: 'Host Studio',
    subtitle: 'Import question PDFs in English, Tamil, and Hindi, verify OCR flags, and launch live rooms.',
    signInPrompt: 'Sign in to upload PDFs, approve quizzes, and host multiplayer rooms.',
    uploadTab: 'Import PDFs',
    libraryTab: 'Quiz Library',
    quizTitleEn: 'Quiz title (English)',
    quizTitleTa: 'Quiz title (Tamil)',
    quizTitleHi: 'Quiz title (Hindi)',
    uploadLabel: 'Upload one PDF per language (max 10 MB each)',
    uploadHint: 'Keep Q1., A) B) C) D), Answer:, and Time: labels in English. Content may be English, Tamil, or Hindi.',
    parseButton: 'Parse & match PDFs',
    parsing: 'Extracting & checking scripts…',
    ocrBadge: 'OCR fallback used',
    needsReview: 'Needs review',
    approved: 'Approved',
    approveQuiz: 'Approve quiz for live play',
    rankedToggle: 'Eligible for global ranked leaderboard',
    createRoom: 'Create live room',
    rankedMode: 'Ranked room',
    casualMode: 'Casual room',
    samplesHeading: 'Download sample PDFs',
    downloadSample: 'Download PDF',
    flagsHeading: 'Review flags',
    categoryChart: 'By category',
    timeLimitChart: 'By time limit',
    languageChart: 'By language',
    questionCardTitle: 'Question',
    saveQuiz: 'Save & approve quiz',
    saving: 'Saving…',
    savedSuccess: 'Quiz saved to PostgreSQL and ready to host.',
    noQuizzes: 'No quizzes created yet. Import PDFs to create your first quiz.',
    originalPdfPreview: 'Original PDF preview',
    addQuestion: 'Add question',
    deleteQuestion: 'Delete',
    timeSec: 'Time (sec)',
    categoryLabel: 'Category',
    correctAnswerLabel: 'Correct answer',
    explanationLabel: 'Explanation',
    crossLangMismatch: 'Cross-language mismatch',
    missingInLang: 'Missing translation',
    approvedReady: 'Approved',
    draftLabel: 'Draft',
  },
  leaderboard: {
    title: 'Global Leaderboard',
    subtitle: 'Verified scores from approved ranked quizzes. First attempt per quiz counts across all languages.',
    allTime: 'All-time',
    weekly: 'Weekly',
    daily: 'Daily',
    rank: 'Rank',
    player: 'Player',
    language: 'Language',
    accuracy: 'Accuracy',
    avgSpeed: 'Avg speed',
    score: 'Score',
    yourBest: 'Your global rank',
    noScores: 'No ranked scores recorded in this window yet. Finish a ranked match to claim #1.',
    rulesNote: 'Hosts cannot earn ranked points on their own quizzes. Only signed-in players qualify.',
    liveRefresh: 'Refresh',
  },
  avatar: {
    title: 'Avatar Studio',
    subtitle: 'Pick an original preset or customize your face, colour, and accessory for lobbies and podiums.',
    galleryTab: 'Gallery',
    builderTab: 'Builder',
    face: 'Expression',
    color: 'Palette',
    accessory: 'Accessory',
    saveAvatar: 'Save avatar',
    saved: 'Avatar saved',
    preview: 'Live preview',
    faces: {
      smile: 'Smile',
      cool: 'Cool',
      excited: 'Excited',
      calm: 'Calm',
      wink: 'Wink',
      smart: 'Focused',
      star: 'Starry',
      cheer: 'Cheer',
    },
    accessories: {
      none: 'None',
      crown: 'Crown',
      headphones: 'Headphones',
      glasses: 'Glasses',
      hat: 'Cap',
      visor: 'Visor',
      tilak: 'Tilak',
      bow: 'Bow',
    },
  },
};

const ta: Dictionary = {
  brand: 'Enna Speed Da!',
  nav: {
    play: 'விளையாடு',
    host: 'நடத்துநர்',
    leaderboard: 'தரவரிசை',
    avatar: 'அவதார்',
    signIn: 'உள்நுழை',
    signOut: 'வெளியேறு',
  },
  hero: {
    title: 'மூன்று மொழிகளில் நேரடியாகப் போட்டியிடுங்கள்',
    subtitle:
      'தமிழ், ஆங்கிலம் அல்லது இந்தியில் ஒரே நேரக் கணக்கில் பதிலளிக்கவும். ஒரு அறையில் 100 வீரர்கள் வரை; சேவையக நேரத்தின்படி மதிப்பெண்.',
    joinTitle: 'நேரடி அறையில் இணைய',
    joinSubtitle: '6 எழுத்து அறைக் குறியீட்டை உள்ளிடவும் அல்லது QR குறியீட்டை ஸ்கேன் செய்யவும்.',
    roomCodeLabel: 'அறைக் குறியீடு',
    roomCodePlaceholder: 'எ.கா. K7M2P9',
    nicknameLabel: 'புனைபெயர்',
    nicknamePlaceholder: 'உங்கள் பெயர்',
    languageLabel: 'மொழி',
    joinButton: 'இணையவும்',
    hostCta: 'வினாடி வினா நடத்த',
    browseQuizzes: 'தயார் வினாடி வினாக்கள்',
    latencyNote:
      'பதில்கள் சேவையகத்தை அடையும் நேரத்தின்படி கணக்கிடப்படுகின்றன. அனைவருக்கும் சமமான வாய்ப்பிற்காக நேரம் சேவையக கடிகாரத்துடன் ஒத்திசைக்கப்படுகிறது.',
    featuredQuizzes: 'மும்மொழி வினாடி வினாக்கள்',
    questionsCount: 'கேள்விகள்',
    rankedLabel: 'தரவரிசை',
    casualLabel: 'சாதாரணம்',
    hostThisQuiz: 'அறையைத் தொடங்கு',
    quickJoinNote: 'சாதாரண அறைகளில் விருந்தினராக விளையாடலாம். நடத்தவும் தரவரிசைப் புள்ளிகளுக்கும் Google உள்நுழைவு தேவை.',
  },
  theme: {
    light: 'ஒளி',
    dark: 'இருள்',
  },
  errors: {
    invalidCode: 'சரியான 6 எழுத்து அறைக் குறியீட்டை உள்ளிடவும்.',
    roomNotFound: 'அறை கிடைக்கவில்லை அல்லது முடிவடைந்தது.',
    roomFull: 'இந்த அறையில் 100 வீரர்கள் வரம்பு நிரம்பிவிட்டது.',
    nicknameEmpty: 'புனைபெயர் குறைந்தது 2 எழுத்துகளாக இருக்க வேண்டும்.',
    nicknameLong: 'புனைபெயர் 24 எழுத்துகளுக்கு மேல் இருக்கக் கூடாது.',
    nicknameChars: 'எழுத்துகள், எண்கள், இடைவெளி மட்டும் பயன்படுத்தவும்.',
    nicknameProfanity: 'நாகரிகமான புனைபெயரைத் தேர்ந்தெடுக்கவும்.',
    nicknameExists: 'User already existing',
    authRequired: 'தொடர Google மூலம் உள்நுழையவும்.',
    hostOnly: 'நடத்துநர் மட்டுமே இதைச் செய்ய முடியும்.',
    alreadyAnswered: 'இந்தக் கேள்விக்கு உங்கள் பதில் ஏற்கனவே பதிவானது.',
    lateAnswer: 'நேரம் முடிந்துவிட்டது — தாமதமான பதில்கள் ஏற்கப்படாது.',
    generic: 'ஏதோ தவறு நடந்தது. மீண்டும் முயற்சிக்கவும்.',
    invalidPdf: 'சரியான PDF கோப்பைப் பதிவேற்றவும்.',
    pdfTooLarge: 'PDF கோப்பு 10 MB வரம்பை மீறுகிறது.',
  },
  room: {
    lobby: 'காத்திருப்பு அறை',
    roomCode: 'அறைக் குறியீடு',
    shareLink: 'இணைப்பை நகலெடு',
    copied: 'நகலெடுக்கப்பட்டது',
    scanToJoin: 'இணைய ஸ்கேன் செய்க',
    playersJoined: 'இணைந்த வீரர்கள்',
    waitingForHost: 'நடத்துநர் தொடங்குவதற்காகக் காத்திருக்கிறது…',
    changeLanguage: 'மொழியை மாற்று',
    startGame: 'போட்டியைத் தொடங்கு',
    nextQuestion: 'அடுத்த கேள்வி',
    lockAnswers: 'பதில்களைப் பூட்டு',
    revealAnswer: 'பதிலைக் காட்டு',
    showStandings: 'நிலைகளைக் காட்டு',
    showPodium: 'வெற்றி மேடை',
    endGame: 'அறையை முடி',
    questionOf: 'கேள்வி',
    getReady: 'தயாராக இருங்கள்',
    timeUp: 'நேரம் முடிந்தது',
    answersIn: 'பதில்கள் பதிவானவை',
    answerLocked: 'பதில் பதிவானது — முடிவுக்காகக் காத்திருக்கவும்',
    youAreRight: 'சரியான பதில்',
    youAreWrong: 'தவறான பதில்',
    noAnswer: 'பதில் அளிக்கப்படவில்லை',
    basePoints: 'அடிப்படை',
    speedBonus: 'வேக போனஸ்',
    totalScore: 'மொத்த மதிப்பெண்',
    yourRank: 'தரம்',
    standings: 'தற்போதைய நிலை',
    podiumTitle: 'இறுதி வெற்றி மேடை',
    playAgain: 'மீண்டும் நடத்தவும்',
    backHome: 'முகப்புக்குச் செல்',
    muteSound: 'ஒலி நிறுத்து',
    unmuteSound: 'ஒலி இயக்கு',
    reconnecting: 'மீண்டும் இணைக்கிறது…',
    connected: 'நேரலை',
    keyboardHint: 'விசைப்பலகை: 1–4 அழுத்தி பதிலளிக்கவும்',
    rankedActive: 'தரவரிசைப் போட்டி — ஒவ்வொரு வினாடி வினாவிலும் முதல் முயற்சி மட்டுமே கணக்கில் கொள்ளப்படும்',
    rankedHostExcluded: 'நடத்துநரின் மதிப்பெண் தரவரிசையில் சேராது.',
    rankedSignInNotice: 'உலக தரவரிசையில் சேமிக்க உள்நுழையவும்.',
    missingTranslationWarning: 'சில கேள்விகளுக்கு மொழிபெயர்ப்பு இல்லை; மூல மொழி காட்டப்படும்:',
    fallbackShown: 'மூல மொழியில் காட்டப்படுகிறது',
    hostControls: 'நடத்துநர் கட்டுப்பாடுகள்',
    bigScreenLink: 'பெரிய திரை காட்சி',
    removePlayer: 'நீக்கு',
    latencyExplanation:
      'ஒவ்வொரு கேள்வியிலும் சேவையக தொடக்க நேரம் அனுப்பப்படுகிறது. SSE இணைப்பு மூலம் கடிகார வித்தியாசம் கணக்கிடப்பட்டு, சேவையகப் பெறுதல் நேரத்தின் அடிப்படையில் மதிப்பெண் வழங்கப்படுகிறது.',
    noPlayersYet: 'வீரர்கள் இணைய அறைக் குறியீடு அல்லது QR ஐப் பகிரவும்.',
    streak: 'தொடர் வெற்றி',
    explanationLabel: 'விளக்கம்',
    viewLeaderboard: 'உலக தரவரிசையைப் பார்',
    you: 'நீங்கள்',
    points: 'புள்ளிகள்',
  },
  host: {
    title: 'நடத்துநர் அரங்கம்',
    subtitle: 'ஆங்கிலம், தமிழ் மற்றும் இந்தியில் கேள்வி PDFகளைப் பதிவேற்றி, OCR சரிபார்த்து நேரடி அறையைத் தொடங்குங்கள்.',
    signInPrompt: 'PDF பதிவேற்றவும் அறைகளை நடத்தவும் Google மூலம் உள்நுழையவும்.',
    uploadTab: 'PDF இறக்குமதி',
    libraryTab: 'வினாடி வினா தொகுப்பு',
    quizTitleEn: 'தலைப்பு (ஆங்கிலம்)',
    quizTitleTa: 'தலைப்பு (தமிழ்)',
    quizTitleHi: 'தலைப்பு (இந்தி)',
    uploadLabel: 'ஒவ்வொரு மொழிக்கும் ஒரு PDF (அதிகபட்சம் 10 MB)',
    uploadHint: 'Q1., A) B) C) D), Answer:, Time: ஆகிய குறிப்புகள் ஆங்கிலத்தில் இருக்க வேண்டும்.',
    parseButton: 'PDFஐப் பிரித்துப் பொருத்து',
    parsing: 'எழுத்துகளைப் பிரித்தெடுக்கிறது…',
    ocrBadge: 'OCR பயன்படுத்தப்பட்டது',
    needsReview: 'சரிபார்ப்பு தேவை',
    approved: 'அனுமதிக்கப்பட்டது',
    approveQuiz: 'வினாடி வினாவை அனுமதி',
    rankedToggle: 'உலக தரவரிசைப் போட்டிக்குத் தகுதியானது',
    createRoom: 'நேரடி அறையை உருவாக்கு',
    rankedMode: 'தரவரிசை அறை',
    casualMode: 'சாதாரண அறை',
    samplesHeading: 'மாதிரி PDFகள்',
    downloadSample: 'PDF பதிவிறக்கு',
    flagsHeading: 'சரிபார்ப்பு எச்சரிக்கைகள்',
    categoryChart: 'பிரிவு வாரியாக',
    timeLimitChart: 'நேர வரம்பு வாரியாக',
    languageChart: 'மொழி வாரியாக',
    questionCardTitle: 'கேள்வி',
    saveQuiz: 'சேமித்து அனுமதி',
    saving: 'சேமிக்கிறது…',
    savedSuccess: 'வினாடி வினா PostgreSQL இல் சேமிக்கப்பட்டது.',
    noQuizzes: 'இன்னும் வினாடி வினாக்கள் இல்லை.',
    originalPdfPreview: 'மூல PDF முன்னோட்டம்',
    addQuestion: 'கேள்வி சேர்',
    deleteQuestion: 'நீக்கு',
    timeSec: 'நேரம் (வி)',
    categoryLabel: 'பிரிவு',
    correctAnswerLabel: 'சரியான பதில்',
    explanationLabel: 'விளக்கம்',
    crossLangMismatch: 'மொழி முரண்பாடு',
    missingInLang: 'மொழிபெயர்ப்பு இல்லை',
    approvedReady: 'தயார்',
    draftLabel: 'வரைவு',
  },
  leaderboard: {
    title: 'உலக தரவரிசை',
    subtitle: 'அனுமதிக்கப்பட்ட தரவரிசைப் போட்டிகளின் சரிபார்க்கப்பட்ட மதிப்பெண்கள். முதல் முயற்சி மட்டுமே கணக்கில் கொள்ளப்படும்.',
    allTime: 'எல்லா காலமும்',
    weekly: 'இந்த வாரம்',
    daily: 'இன்று',
    rank: 'தரம்',
    player: 'வீரர்',
    language: 'மொழி',
    accuracy: 'துல்லியம்',
    avgSpeed: 'சராசரி வேகம்',
    score: 'மதிப்பெண்',
    yourBest: 'உங்கள் தரம்',
    noScores: 'இந்தக் காலத்தில் இன்னும் மதிப்பெண்கள் இல்லை.',
    rulesNote: 'நடத்துநர்கள் தமது வினாடி வினாக்களில் தரவரிசைப் புள்ளி பெற முடியாது.',
    liveRefresh: 'புதுப்பி',
  },
  avatar: {
    title: 'அவதார் அரங்கம்',
    subtitle: 'காத்திருப்பு அறை மற்றும் வெற்றி மேடைக்கு உங்கள் அவதாரைத் தேர்ந்தெடுக்கவும் அல்லது உருவாக்கவும்.',
    galleryTab: 'தொகுப்பு',
    builderTab: 'உருவாக்கி',
    face: 'முகம்',
    color: 'நிறம்',
    accessory: 'அணிகலன்',
    saveAvatar: 'சேமி',
    saved: 'சேமிக்கப்பட்டது',
    preview: 'முன்னோட்டம்',
    faces: {
      smile: 'புன்னகை',
      cool: 'கெத்து',
      excited: 'உற்சாகம்',
      calm: 'அமைதி',
      wink: 'கண் சிமிட்டல்',
      smart: 'கவனம்',
      star: 'நட்சத்திரம்',
      cheer: 'மகிழ்ச்சி',
    },
    accessories: {
      none: 'எதுவுமில்லை',
      crown: 'கிரீடம்',
      headphones: 'ஹெட்போன்',
      glasses: 'கண்ணாடி',
      hat: 'தொப்பி',
      visor: 'வைசர்',
      tilak: 'திலகம்',
      bow: 'வண்ண ரிப்பன்',
    },
  },
};

const hi: Dictionary = {
  brand: 'Enna Speed Da!',
  nav: {
    play: 'खेलें',
    host: 'होस्ट स्टूडियो',
    leaderboard: 'लीडरबोर्ड',
    avatar: 'अवतार',
    signIn: 'साइन इन',
    signOut: 'साइन आउट',
  },
  hero: {
    title: 'तीन भाषाओं में सबसे तेज़ लाइव क्विज़ खेलें',
    subtitle:
      'अंग्रेज़ी, तमिल या हिन्दी में एक साथ सिंक टाइमर पर जवाब दें। प्रति रूम 100 खिलाड़ी, सर्वर समय के आधार पर स्कोरिंग।',
    joinTitle: 'लाइव रूम से जुड़ें',
    joinSubtitle: '6 अक्षरों का रूम कोड डालें या होस्ट का QR कोड स्कैन करें।',
    roomCodeLabel: 'रूम कोड',
    roomCodePlaceholder: 'जैसे K7M2P9',
    nicknameLabel: 'उपनाम',
    nicknamePlaceholder: 'आपका नाम',
    languageLabel: 'भाषा',
    joinButton: 'शामिल हों',
    hostCta: 'क्विज़ होस्ट करें',
    browseQuizzes: 'तैयार क्विज़',
    latencyNote:
      'जवाब का समय सर्वर पर प्राप्त होने के क्षण से मापा जाता है। निष्पक्ष मुकाबले के लिए टाइमर सर्वर घड़ी से सिंक रहता है।',
    featuredQuizzes: 'त्रिभाषी विशेष क्विज़',
    questionsCount: 'प्रश्न',
    rankedLabel: 'रैंक्ड',
    casualLabel: 'कैज़ुअल',
    hostThisQuiz: 'रूम शुरू करें',
    quickJoinNote: 'कैज़ुअल रूम में अतिथि के रूप में खेलें। होस्टिंग और ग्लोबल रैंक के लिए Google से साइन इन करें।',
  },
  theme: {
    light: 'लाइट',
    dark: 'डार्क',
  },
  errors: {
    invalidCode: 'सही 6 अक्षरों का रूम कोड दर्ज करें।',
    roomNotFound: 'रूम नहीं मिला या बंद हो चुका है।',
    roomFull: 'यह रूम 100 खिलाड़ियों की सीमा तक पहुँच चुका है।',
    nicknameEmpty: 'उपनाम कम से कम 2 अक्षरों का होना चाहिए।',
    nicknameLong: 'उपनाम 24 अक्षरों से अधिक नहीं हो सकता।',
    nicknameChars: 'केवल अक्षर, अंक, स्पेस, डॉट, हाइफ़न या अंडरस्कोर उपयोग करें।',
    nicknameProfanity: 'कृपया शालीन उपनाम चुनें।',
    nicknameExists: 'User already existing',
    authRequired: 'आगे बढ़ने के लिए Google से साइन इन करें।',
    hostOnly: 'केवल रूम होस्ट यह कार्रवाई कर सकता है।',
    alreadyAnswered: 'इस प्रश्न का आपका उत्तर पहले ही लॉक हो चुका है।',
    lateAnswer: 'समय समाप्त — देर से भेजे गए उत्तर मान्य नहीं हैं।',
    generic: 'कुछ गड़बड़ हो गई। कृपया पुनः प्रयास करें।',
    invalidPdf: 'कृपया एक मान्य PDF फ़ाइल अपलोड करें।',
    pdfTooLarge: 'PDF फ़ाइल 10 MB सीमा से बड़ी है।',
  },
  room: {
    lobby: 'लॉबी',
    roomCode: 'रूम कोड',
    shareLink: 'लिंक कॉपी करें',
    copied: 'लिंक कॉपी हुआ',
    scanToJoin: 'जुड़ने के लिए स्कैन करें',
    playersJoined: 'जुड़े खिलाड़ी',
    waitingForHost: 'होस्ट के शुरू करने की प्रतीक्षा है…',
    changeLanguage: 'भाषा बदलें',
    startGame: 'गेम शुरू करें',
    nextQuestion: 'अगला प्रश्न',
    lockAnswers: 'उत्तर लॉक करें',
    revealAnswer: 'उत्तर दिखाएँ',
    showStandings: 'रैंकिंग दिखाएँ',
    showPodium: 'पोडियम दिखाएँ',
    endGame: 'रूम समाप्त करें',
    questionOf: 'प्रश्न',
    getReady: 'तैयार हो जाएँ',
    timeUp: 'समय समाप्त',
    answersIn: 'उत्तर प्राप्त',
    answerLocked: 'उत्तर लॉक हुआ — परिणाम की प्रतीक्षा करें',
    youAreRight: 'सही उत्तर',
    youAreWrong: 'गलत उत्तर',
    noAnswer: 'कोई उत्तर नहीं दिया गया',
    basePoints: 'बेस',
    speedBonus: 'स्पीड बोनस',
    totalScore: 'कुल स्कोर',
    yourRank: 'रैंक',
    standings: 'ताज़ा रैंकिंग',
    podiumTitle: 'अंतिम पोडियम',
    playAgain: 'नया राउंड शुरू करें',
    backHome: 'होम पर वापस',
    muteSound: 'म्यूट',
    unmuteSound: 'आवाज़ चालू',
    reconnecting: 'पुनः जुड़ रहा है…',
    connected: 'लाइव',
    keyboardHint: 'शॉर्टकट: उत्तर के लिए 1–4 दबाएँ',
    rankedActive: 'रैंक्ड मैच — प्रति क्विज़ पहला प्रयास ही गिना जाएगा',
    rankedHostExcluded: 'होस्ट के स्कोर रैंक्ड सूची में नहीं जुड़ते।',
    rankedSignInNotice: 'ग्लोबल लीडरबोर्ड के लिए साइन इन करें।',
    missingTranslationWarning: 'कुछ प्रश्नों का अनुवाद उपलब्ध नहीं है; मूल भाषा दिखाई जाएगी:',
    fallbackShown: 'मूल भाषा में दिखाया गया',
    hostControls: 'होस्ट नियंत्रण',
    bigScreenLink: 'बड़ी स्क्रीन होस्ट व्यू',
    removePlayer: 'हटाएँ',
    latencyExplanation:
      'हर प्रश्न सर्वर के शुरुआती टाइमस्टैम्प के साथ भेजा जाता है। SSE हार्टबीट से घड़ी का अंतर सिंक होता है और स्कोरिंग सर्वर प्राप्ति समय पर आधारित है।',
    noPlayersYet: 'खिलाड़ियों को जोड़ने के लिए रूम कोड या QR साझा करें।',
    streak: 'स्ट्रीक',
    explanationLabel: 'व्याख्या',
    viewLeaderboard: 'ग्लोबल लीडरबोर्ड देखें',
    you: 'आप',
    points: 'अंक',
  },
  host: {
    title: 'होस्ट स्टूडियो',
    subtitle: 'अंग्रेज़ी, तमिल और हिन्दी में प्रश्न PDF अपलोड करें, OCR जाँचें और लाइव रूम चलाएँ।',
    signInPrompt: 'PDF अपलोड करने और रूम होस्ट करने के लिए Google से साइन इन करें।',
    uploadTab: 'PDF आयात',
    libraryTab: 'क्विज़ लाइब्रेरी',
    quizTitleEn: 'क्विज़ शीर्षक (अंग्रेज़ी)',
    quizTitleTa: 'क्विज़ शीर्षक (तमिल)',
    quizTitleHi: 'क्विज़ शीर्षक (हिन्दी)',
    uploadLabel: 'प्रति भाषा एक PDF (अधिकतम 10 MB)',
    uploadHint: 'Q1., A) B) C) D), Answer:, Time: लेबल अंग्रेज़ी में रखें।',
    parseButton: 'PDF पार्स और मिलान करें',
    parsing: 'टेक्स्ट निकाला जा रहा है…',
    ocrBadge: 'OCR उपयोग हुआ',
    needsReview: 'समीक्षा आवश्यक',
    approved: 'स्वीकृत',
    approveQuiz: 'लाइव खेल के लिए स्वीकार करें',
    rankedToggle: 'ग्लोबल रैंक्ड लीडरबोर्ड के लिए योग्य',
    createRoom: 'लाइव रूम बनाएँ',
    rankedMode: 'रैंक्ड रूम',
    casualMode: 'कैज़ुअल रूम',
    samplesHeading: 'नमूना PDF डाउनलोड',
    downloadSample: 'PDF डाउनलोड',
    flagsHeading: 'समीक्षा सूचनाएँ',
    categoryChart: 'श्रेणी के अनुसार',
    timeLimitChart: 'समय सीमा के अनुसार',
    languageChart: 'भाषा के अनुसार',
    questionCardTitle: 'प्रश्न',
    saveQuiz: 'सहेजें और स्वीकार करें',
    saving: 'सहेजा जा रहा है…',
    savedSuccess: 'क्विज़ PostgreSQL में सहेजा गया।',
    noQuizzes: 'अभी कोई क्विज़ नहीं बना है।',
    originalPdfPreview: 'मूल PDF पूर्वावलोकन',
    addQuestion: 'प्रश्न जोड़ें',
    deleteQuestion: 'हटाएँ',
    timeSec: 'समय (सेकंड)',
    categoryLabel: 'श्रेणी',
    correctAnswerLabel: 'सही उत्तर',
    explanationLabel: 'व्याख्या',
    crossLangMismatch: 'भाषा मिलान में अंतर',
    missingInLang: 'अनुवाद उपलब्ध नहीं',
    approvedReady: 'स्वीकृत',
    draftLabel: 'ड्राफ़्ट',
  },
  leaderboard: {
    title: 'ग्लोबल लीडरबोर्ड',
    subtitle: 'स्वीकृत रैंक्ड क्विज़ के सत्यापित स्कोर। प्रति क्विज़ पहला प्रयास गिना जाता है।',
    allTime: 'सर्वकालिक',
    weekly: 'साप्ताहिक',
    daily: 'दैनिक',
    rank: 'रैंक',
    player: 'खिलाड़ी',
    language: 'भाषा',
    accuracy: 'सटीकता',
    avgSpeed: 'औसत गति',
    score: 'स्कोर',
    yourBest: 'आपकी ग्लोबल रैंक',
    noScores: 'इस अवधि में अभी कोई रैंक्ड स्कोर नहीं है।',
    rulesNote: 'होस्ट अपनी खुद की क्विज़ पर रैंक्ड अंक नहीं कमा सकते।',
    liveRefresh: 'रीफ़्रेश',
  },
  avatar: {
    title: 'अवतार स्टूडियो',
    subtitle: 'लॉबी और पोडियम के लिए अपना पसंदीदा अवतार चुनें या बनाएँ।',
    galleryTab: 'गैलरी',
    builderTab: 'बिल्डर',
    face: 'चेहरा',
    color: 'रंग',
    accessory: 'एक्सेसरी',
    saveAvatar: 'अवतार सहेजें',
    saved: 'सहेजा गया',
    preview: 'लाइव पूर्वावलोकन',
    faces: {
      smile: 'मुस्कान',
      cool: 'कूल',
      excited: 'उत्साहित',
      calm: 'शांत',
      wink: 'विंक',
      smart: 'एकाग्र',
      star: 'स्टार',
      cheer: 'खुश',
    },
    accessories: {
      none: 'कोई नहीं',
      crown: 'ताज',
      headphones: 'हेडफ़ोन',
      glasses: 'चश्मा',
      hat: 'टोपी',
      visor: 'वाइज़र',
      tilak: 'तिलक',
      bow: 'बो',
    },
  },
};

export const DICTIONARIES: Record<LanguageCode, Dictionary> = { en, ta, hi };

export function getDictionary(lang: LanguageCode): Dictionary {
  return DICTIONARIES[lang] ?? DICTIONARIES.en;
}

export function pickLocalizedText(
  map: { en?: string; ta?: string; hi?: string } | undefined,
  lang: LanguageCode
): { text: string; isFallback: boolean; sourceLang: LanguageCode } {
  if (!map) return { text: '', isFallback: false, sourceLang: 'en' };
  const exact = map[lang];
  if (exact && exact.trim().length > 0) {
    return { text: exact, isFallback: false, sourceLang: lang };
  }
  const order: LanguageCode[] = ['en', 'ta', 'hi'];
  for (const fallback of order) {
    const val = map[fallback];
    if (val && val.trim().length > 0) {
      return { text: val, isFallback: true, sourceLang: fallback };
    }
  }
  return { text: '', isFallback: false, sourceLang: 'en' };
}

export function pickLocalizedOptions(
  map: {
    en?: [string, string, string, string];
    ta?: [string, string, string, string];
    hi?: [string, string, string, string];
  },
  lang: LanguageCode
): { options: [string, string, string, string]; isFallback: boolean; sourceLang: LanguageCode } {
  const exact = map[lang];
  if (exact && exact.every((o) => o && o.trim().length > 0)) {
    return { options: exact, isFallback: false, sourceLang: lang };
  }
  const order: LanguageCode[] = ['en', 'ta', 'hi'];
  for (const fallback of order) {
    const val = map[fallback];
    if (val && val.every((o) => o && o.trim().length > 0)) {
      return { options: val, isFallback: true, sourceLang: fallback };
    }
  }
  return { options: ['', '', '', ''], isFallback: true, sourceLang: 'en' };
}
