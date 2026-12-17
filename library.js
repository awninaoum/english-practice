// =============================================================
//  English Practice - data file
//  All the text, topics and settings live here, so they are
//  easy to change without touching app.js.
// =============================================================

window.EP_SETTINGS = {
  speechLang: 'en-US',      // language for the speech recognition
  targetSeconds: 60,        // suggested speaking time per day (seconds)
  storageKey: 'englishpractice.v1',
  // AI feedback (step 3). Only the topic and your words are sent here.
  feedbackUrl: 'https://english-feedback.awni-naoum.workers.dev/',
  maxChars: 1500,           // the feedback service accepts up to this many characters
  feedbackWaitSeconds: 40,  // give up waiting after this long
  readAloudRate: 0.9        // speed of the Read aloud voice (1 = normal)
};

// Words shown on screen
window.EP_TEXT = {
  appName: 'English Practice',
  todayTab: 'Today',
  historyTab: 'History',
  moreTab: 'More',
  topicLabel: "Today's topic",
  anotherTopic: 'Another topic',
  speak: 'Speak',
  stop: 'Stop',
  listening: 'Listening… speak naturally',
  retry: 'Start again',
  save: 'Save',
  saved: 'Saved',
  placeholder: 'Tap Speak and talk about the topic. Your words appear here. You can also fix them by typing.',
  noSpeech: "Speech input isn't supported in this browser. It works best in Chrome on Android. You can still type your answer below.",
  micBlocked: 'The microphone is blocked. Allow microphone access for this site in the browser settings, then try again.',
  noMicFound: 'No microphone was found.',
  networkError: "Speech recognition needs an internet connection. Check your connection and try again.",
  emptyAnswer: 'Say or type something first.',
  feedbackTitle: 'Feedback',
  feedbackSoon: 'Save your answer to get feedback: your mistakes, a better way to say it, and 3 new words.',
  feedbackLoading: 'Checking your English… this takes a few seconds.',
  mistakesTitle: 'Your mistakes',
  noMistakes: 'No mistakes found. Well done!',
  youSaid: 'You said',
  betterSaid: 'Better',
  betterTitle: 'A better way to say it',
  wordsTitle: '3 new words',
  tipTitle: 'Tip',
  readAloud: 'Read aloud',
  stopReading: 'Stop',
  practiseAgain: 'Practise again',
  newTopic: 'New topic',
  getFeedback: 'Get feedback',
  tryAgain: 'Try again',
  noFeedbackYet: 'No feedback for this practice yet.',
  errDailyLimit: "You've used today's free feedback. Practise again tomorrow.",
  errOffline: "No internet connection. Your answer is saved. Tap Try again when you're online.",
  errTooLong: 'Your answer is {n} characters. Feedback works up to {max} characters (about 250 words). Your answer is saved. Make it shorter and save again to get feedback.',
  errServer: "Feedback didn't work this time. Your answer is saved. Tap Try again.",
  errNotAllowed: "The feedback service didn't accept the request. Your answer is saved.",
  tooLongHint: 'Over {max} characters: too long for feedback.',
  historyEmpty: 'No practice saved yet. Your saved days will appear here.',
  deleteConfirm: 'Delete this practice?',
  backup: 'Save backup file',
  restore: 'Restore from backup file',
  restoreConfirm: 'This replaces everything in the app with the backup. Continue?',
  restoreDone: 'Backup restored.',
  restoreBad: "That file doesn't look like an English Practice backup.",
  backupHint: 'Your practice is saved only on this phone. Save a backup file now and then.',
  streak: 'day streak',
  sessions: 'practices',
  words: 'words',
  aboutText: 'Daily topic, speaking, text, history, and AI feedback on every saved answer. Only the topic and your words are sent for feedback.'
};

// Daily topics. Each has a title and a few questions to help you talk.
// Add, remove or edit freely. The app picks one per day.
window.EP_TOPICS = [
  { title: 'Your daily routine', hints: ['What do you do in the morning?', 'What is the busiest part of your day?', 'What would you like to change?'] },
  { title: 'Your job as an engineer', hints: ['What kind of engineering do you do?', 'What do you enjoy most about it?', 'What is hard about it?'] },
  { title: 'A machine you know well', hints: ['What does it do?', 'How does it work?', 'What usually goes wrong with it?'] },
  { title: 'A problem you solved at work', hints: ['What was the problem?', 'How did you find the cause?', 'What did you learn?'] },
  { title: 'Explaining maintenance to a new technician', hints: ['What is preventive maintenance?', 'Why does it matter?', 'Give one example.'] },
  { title: 'Safety on site', hints: ['What are the main risks in a plant?', 'What rules do you follow?', 'Tell a story about a near miss.'] },
  { title: 'A job interview', hints: ['Introduce yourself in one minute.', 'What are your strengths?', 'Why should they hire you?'] },
  { title: 'Your family', hints: ['Who is in your family?', 'What do you do together?', 'What makes you proud of them?'] },
  { title: 'Your city', hints: ['Where do you live?', 'What do you like about it?', 'What would you show a visitor?'] },
  { title: 'Food you like', hints: ['What is your favourite dish?', 'How is it made?', 'When do you usually eat it?'] },
  { title: 'A trip you remember', hints: ['Where did you go?', 'What did you see?', 'Would you go again? Why?'] },
  { title: 'Working in Saudi Arabia', hints: ['What projects did you work on?', 'How is work there different?', 'What did you learn from it?'] },
  { title: 'Technology in your life', hints: ['Which apps do you use every day?', 'How has technology changed your work?', 'Is it always good?'] },
  { title: 'A good manager', hints: ['What makes a good manager?', 'Describe one you worked with.', 'What would you do differently?'] },
  { title: 'Learning something new', hints: ['What are you learning now?', 'How do you learn best?', 'What is difficult?'] },
  { title: 'Your weekend', hints: ['What did you do last weekend?', 'What is your ideal weekend?', 'Do you rest or work?'] },
  { title: 'Energy and electricity', hints: ['How do people in your country get electricity?', 'Is it expensive?', 'What do you think of solar power?'] },
  { title: 'A meeting with a client', hints: ['How do you prepare?', 'How do you explain a technical problem simply?', 'How do you handle a difficult client?'] },
  { title: 'Teaching and training', hints: ['Have you trained other people?', 'What makes a good training course?', 'How do you keep people interested?'] },
  { title: 'Health and exercise', hints: ['What do you do to stay healthy?', 'How often do you exercise?', 'What is your goal?'] },
  { title: 'A book, film or series', hints: ['What is it about?', 'Why did you like it?', 'Who would you recommend it to?'] },
  { title: 'Money and saving', hints: ['How do you plan your spending?', 'Is it easy to save?', 'What advice would you give a young person?'] },
  { title: 'Your plans for next year', hints: ['What do you want to achieve?', 'What steps will you take?', 'What could stop you?'] },
  { title: 'Weather and seasons', hints: ['What is the weather like today?', 'Which season do you prefer?', 'How does weather affect your work?'] },
  { title: 'Explaining a technical drawing', hints: ['What does the drawing show?', 'Which parts are important?', 'What would you check first?'] },
  { title: 'Teamwork', hints: ['Describe a team you worked in.', 'What made it work well?', 'How do you handle disagreements?'] },
  { title: 'A mistake that taught you something', hints: ['What happened?', 'How did you fix it?', 'What do you do differently now?'] },
  { title: 'Your childhood', hints: ['Where did you grow up?', 'What did you like to do?', 'Who influenced you most?'] },
  { title: 'Cars and driving', hints: ['What car do you drive?', 'How do you look after it?', 'What do you think about traffic?'] },
  { title: 'Starting a small business', hints: ['What business would you start?', 'Who would your customers be?', 'What are the risks?'] },
  { title: 'The future of industry', hints: ['How will factories change in 10 years?', 'What will robots and AI do?', 'Which skills will engineers need?'] },
  { title: 'Giving directions', hints: ['Explain how to get from your home to the nearest shop.', 'Use words like turn, straight, opposite.', 'How long does it take?'] }
];
