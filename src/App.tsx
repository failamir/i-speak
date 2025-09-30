import React, { useState, useEffect, useCallback } from 'react';
import { Mic, MicOff, Play, RotateCcw, Award, BookOpen, Volume2, Target } from 'lucide-react';

interface PracticeSession {
  id: string;
  word: string;
  userTranscript: string;
  score: number;
  timestamp: Date;
}

const WORD_CATEGORIES = {
  beginner: ['hello', 'world', 'water', 'family', 'friend', 'house', 'school', 'happy'],
  intermediate: ['pronunciation', 'beautiful', 'environment', 'responsibility', 'communication'],
  advanced: ['entrepreneurship', 'pharmaceutical', 'incomprehensible', 'onomatopoeia', 'worcestershire']
};

const PARAGRAPH_CATEGORIES = {
  beginner: [
    'Hello, my name is Sarah. I live in a small house with my family. We have a dog named Max.',
    'The weather is nice today. The sun is shining and birds are singing in the trees.',
    'I like to read books in my free time. My favorite book is about a magical world.'
  ],
  intermediate: [
    'Technology has revolutionized the way we communicate with each other. Social media platforms connect people from different countries and cultures.',
    'Environmental protection is becoming increasingly important in our modern society. We must take responsibility for preserving our planet.',
    'Education plays a crucial role in personal development and career advancement. Continuous learning helps us adapt to changing circumstances.'
  ],
  advanced: [
    'The pharmaceutical industry faces unprecedented challenges in developing innovative treatments while maintaining ethical standards and regulatory compliance.',
    'Entrepreneurship requires a combination of creativity, perseverance, and strategic thinking to navigate the complexities of modern business environments.',
    'The incomprehensible nature of quantum mechanics continues to perplex scientists, yet its practical applications in technology are becoming increasingly significant.'
  ]
};

function App() {
  const [currentWord, setCurrentWord] = useState('');
  const [currentParagraph, setCurrentParagraph] = useState('');
  const [practiceMode, setPracticeMode] = useState<'word' | 'paragraph'>('word');
  const [isListening, setIsListening] = useState(false);
  const [transcript, setTranscript] = useState('');
  const [score, setScore] = useState<number | null>(null);
  const [sessions, setSessions] = useState<PracticeSession[]>([]);
  const [selectedCategory, setSelectedCategory] = useState<keyof typeof WORD_CATEGORIES>('beginner');
  const [recognition, setRecognition] = useState<SpeechRecognition | null>(null);
  const [isSupported, setIsSupported] = useState(true);

  useEffect(() => {
    if ('webkitSpeechRecognition' in window || 'SpeechRecognition' in window) {
      const SpeechRecognition = window.SpeechRecognition || window.webkitSpeechRecognition;
      const recognitionInstance = new SpeechRecognition();
      recognitionInstance.continuous = false;
      recognitionInstance.interimResults = false;
      recognitionInstance.lang = 'en-US';
      
      recognitionInstance.onresult = (event) => {
        const result = event.results[0][0].transcript;
        setTranscript(result);
        calculateScore(practiceMode === 'word' ? currentWord : currentParagraph, result);
      };
      
      recognitionInstance.onend = () => {
        setIsListening(false);
      };
      
      recognitionInstance.onerror = (event) => {
        console.error('Speech recognition error:', event.error);
        setIsListening(false);
      };
      
      setRecognition(recognitionInstance);
    } else {
      setIsSupported(false);
    }
  }, [currentWord, currentParagraph, practiceMode]);

  const calculateScore = (original: string, spoken: string) => {
    const normalizedOriginal = original.toLowerCase().trim();
    const normalizedSpoken = spoken.toLowerCase().trim();
    
    if (normalizedOriginal === normalizedSpoken) {
      setScore(100);
    } else {
      // For paragraphs, use word-based similarity; for words, use character-based
      let similarity;
      if (practiceMode === 'paragraph') {
        const originalWords = normalizedOriginal.split(' ');
        const spokenWords = normalizedSpoken.split(' ');
        const commonWords = originalWords.filter(word => 
          spokenWords.some(spokenWord => 
            spokenWord.includes(word) || word.includes(spokenWord)
          )
        ).length;
        similarity = Math.round((commonWords / originalWords.length) * 100);
      } else {
        const commonChars = normalizedOriginal.split('').filter(char => 
          normalizedSpoken.includes(char)
        ).length;
        similarity = Math.round((commonChars / normalizedOriginal.length) * 100);
      }
      setScore(Math.max(0, similarity));
    }
  };

  const startListening = () => {
    if (recognition && !isListening) {
      setTranscript('');
      setScore(null);
      setIsListening(true);
      recognition.start();
    }
  };

  const stopListening = () => {
    if (recognition && isListening) {
      recognition.stop();
    }
  };

  const playReference = () => {
    if ('speechSynthesis' in window) {
      const text = practiceMode === 'word' ? currentWord : currentParagraph;
      const utterance = new SpeechSynthesisUtterance(text);
      utterance.rate = practiceMode === 'word' ? 0.7 : 0.8;
      utterance.pitch = 1;
      speechSynthesis.speak(utterance);
    }
  };

  const getRandomContent = useCallback(() => {
    if (practiceMode === 'word') {
      const words = WORD_CATEGORIES[selectedCategory];
      const randomWord = words[Math.floor(Math.random() * words.length)];
      setCurrentWord(randomWord);
      setCurrentParagraph('');
    } else {
      const paragraphs = PARAGRAPH_CATEGORIES[selectedCategory];
      const randomParagraph = paragraphs[Math.floor(Math.random() * paragraphs.length)];
      setCurrentParagraph(randomParagraph);
      setCurrentWord('');
    }
    setTranscript('');
    setScore(null);
  }, [selectedCategory, practiceMode]);

  const saveSession = () => {
    const content = practiceMode === 'word' ? currentWord : currentParagraph;
    if (content && transcript && score !== null) {
      const session: PracticeSession = {
        id: Date.now().toString(),
        word: content,
        userTranscript: transcript,
        score,
        timestamp: new Date()
      };
      setSessions(prev => [session, ...prev.slice(0, 4)]);
    }
  };

  useEffect(() => {
    getRandomContent();
  }, [getRandomContent]);

  useEffect(() => {
    if (score !== null && transcript) {
      saveSession();
    }
  }, [score, transcript, currentWord, currentParagraph]);

  const getScoreColor = (score: number | null) => {
    if (score === null) return 'text-gray-400';
    if (score >= 90) return 'text-green-500';
    if (score >= 70) return 'text-yellow-500';
    return 'text-red-500';
  };

  const getScoreDescription = (score: number | null) => {
    if (score === null) return 'Not assessed';
    if (score === 100) return 'Perfect!';
    if (score >= 90) return 'Excellent';
    if (score >= 70) return 'Good';
    if (score >= 50) return 'Fair';
    return 'Needs practice';
  };

  if (!isSupported) {
    return (
      <div className="min-h-screen bg-gradient-to-br from-blue-50 to-indigo-100 flex items-center justify-center">
        <div className="bg-white p-8 rounded-xl shadow-lg max-w-md text-center">
          <div className="text-red-500 mb-4">
            <MicOff size={48} className="mx-auto" />
          </div>
          <h2 className="text-xl font-bold text-gray-800 mb-2">Speech Recognition Not Supported</h2>
          <p className="text-gray-600">
            Your browser doesn't support speech recognition. Please try using Chrome or Edge.
          </p>
        </div>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-gradient-to-br from-blue-50 via-indigo-50 to-purple-50">
      {/* Header */}
      <header className="bg-white/80 backdrop-blur-sm border-b border-blue-100">
        <div className="max-w-4xl mx-auto px-6 py-4">
          <div className="flex items-center justify-between">
            <div className="flex items-center space-x-3">
              <div className="bg-gradient-to-r from-blue-500 to-indigo-600 p-2 rounded-lg">
                <Target className="text-white" size={24} />
              </div>
              <h1 className="text-2xl font-bold bg-gradient-to-r from-blue-600 to-indigo-600 bg-clip-text text-transparent">
                PronounceAI
              </h1>
            </div>
            <div className="flex items-center space-x-4">
              {/* Practice Mode Toggle */}
              <div className="flex items-center bg-gray-100 rounded-lg p-1">
                <button
                  onClick={() => setPracticeMode('word')}
                  className={`px-3 py-1 rounded-md text-sm font-medium transition-all ${
                    practiceMode === 'word'
                      ? 'bg-white text-blue-600 shadow-sm'
                      : 'text-gray-600 hover:text-gray-800'
                  }`}
                >
                  Kata
                </button>
                <button
                  onClick={() => setPracticeMode('paragraph')}
                  className={`px-3 py-1 rounded-md text-sm font-medium transition-all ${
                    practiceMode === 'paragraph'
                      ? 'bg-white text-blue-600 shadow-sm'
                      : 'text-gray-600 hover:text-gray-800'
                  }`}
                >
                  Paragraf
                </button>
              </div>
              <select
                value={selectedCategory}
                onChange={(e) => setSelectedCategory(e.target.value as keyof typeof WORD_CATEGORIES)}
                className="bg-white border border-gray-200 rounded-lg px-4 py-2 text-sm font-medium focus:outline-none focus:ring-2 focus:ring-blue-500 transition-all"
              >
                <option value="beginner">Beginner</option>
                <option value="intermediate">Intermediate</option>
                <option value="advanced">Advanced</option>
              </select>
            </div>
          </div>
        </div>
      </header>

      <main className="max-w-4xl mx-auto px-6 py-8">
        <div className="grid md:grid-cols-2 gap-8">
          {/* Practice Card */}
          <div className="bg-white rounded-2xl shadow-xl p-8 border border-blue-100">
            <div className="text-center mb-8">
              <div className="bg-gradient-to-r from-blue-100 to-indigo-100 rounded-full p-4 w-20 h-20 mx-auto mb-4 flex items-center justify-center">
                <BookOpen className="text-blue-600" size={32} />
              </div>
              <h2 className="text-xl font-semibold text-gray-800 mb-2">
                Practice {practiceMode === 'word' ? 'Word' : 'Paragraph'}
              </h2>
              <div className={`font-bold text-gray-900 mb-4 ${
                practiceMode === 'word' ? 'text-4xl font-mono' : 'text-lg leading-relaxed'
              }`}>
                {practiceMode === 'word' ? currentWord : currentParagraph}
              </div>
              <button
                onClick={playReference}
                className="inline-flex items-center space-x-2 bg-blue-100 hover:bg-blue-200 text-blue-700 px-4 py-2 rounded-lg transition-all duration-200 hover:scale-105"
              >
                <Volume2 size={18} />
                <span>Listen</span>
              </button>
            </div>

            {/* Microphone Control */}
            <div className="text-center mb-6">
              <button
                onClick={isListening ? stopListening : startListening}
                className={`w-20 h-20 rounded-full transition-all duration-300 shadow-lg hover:scale-110 ${
                  isListening
                    ? 'bg-red-500 hover:bg-red-600 animate-pulse'
                    : 'bg-gradient-to-r from-blue-500 to-indigo-600 hover:from-blue-600 hover:to-indigo-700'
                }`}
              >
                {isListening ? (
                  <MicOff className="text-white mx-auto" size={32} />
                ) : (
                  <Mic className="text-white mx-auto" size={32} />
                )}
              </button>
              <p className="text-sm text-gray-600 mt-3">
                {isListening ? 'Listening... Speak now!' : 'Click to start recording'}
              </p>
            </div>

            {/* Results */}
            {transcript && (
              <div className="bg-gray-50 rounded-xl p-6 mb-4">
                <div className="text-center">
                  <h3 className="text-lg font-semibold text-gray-800 mb-2">You said:</h3>
                  <p className={`text-gray-700 mb-4 ${
                    practiceMode === 'word' ? 'text-xl font-mono' : 'text-base leading-relaxed'
                  }`}>"{transcript}"</p>
                  
                  <div className="flex items-center justify-center space-x-4">
                    <div className={`text-3xl font-bold ${getScoreColor(score)}`}>
                      {score}%
                    </div>
                    <div className="text-right">
                      <div className={`text-lg font-semibold ${getScoreColor(score)}`}>
                        {getScoreDescription(score)}
                      </div>
                      <div className="w-24 h-2 bg-gray-200 rounded-full overflow-hidden">
                        <div
                          className={`h-full transition-all duration-1000 ease-out ${
                            score && score >= 90 ? 'bg-green-500' :
                            score && score >= 70 ? 'bg-yellow-500' : 'bg-red-500'
                          }`}
                          style={{ width: `${score || 0}%` }}
                        />
                      </div>
                    </div>
                  </div>
                </div>
              </div>
            )}

            <button
              onClick={getRandomContent}
              className="w-full bg-gradient-to-r from-indigo-500 to-purple-600 hover:from-indigo-600 hover:to-purple-700 text-white py-3 rounded-lg font-semibold transition-all duration-200 flex items-center justify-center space-x-2 hover:scale-105"
            >
              <RotateCcw size={18} />
              <span>Next {practiceMode === 'word' ? 'Word' : 'Paragraph'}</span>
            </button>
          </div>

          {/* History Card */}
          <div className="bg-white rounded-2xl shadow-xl p-8 border border-blue-100">
            <div className="flex items-center space-x-3 mb-6">
              <div className="bg-gradient-to-r from-green-100 to-emerald-100 rounded-full p-3 w-12 h-12 flex items-center justify-center">
                <Award className="text-green-600" size={20} />
              </div>
              <h2 className="text-xl font-semibold text-gray-800">Recent Practice</h2>
            </div>

            <div className="space-y-4">
              {sessions.length > 0 ? (
                sessions.map((session) => (
                  <div
                    key={session.id}
                    className="bg-gray-50 rounded-lg p-4 hover:bg-gray-100 transition-colors"
                  >
                    <div className="flex justify-between items-center">
                      <div>
                        <div className="font-semibold text-gray-800 truncate">
                          {session.word.length > 50 ? `${session.word.substring(0, 50)}...` : session.word}
                        </div>
                        <div className="text-sm text-gray-600 truncate">
                          "{session.userTranscript.length > 60 ? `${session.userTranscript.substring(0, 60)}...` : session.userTranscript}"
                        </div>
                      </div>
                      <div className={`text-2xl font-bold ${getScoreColor(session.score)}`}>
                        {session.score}%
                      </div>
                    </div>
                  </div>
                ))
              ) : (
                <div className="text-center py-8 text-gray-500">
                  <Award size={48} className="mx-auto mb-4 text-gray-300" />
                  <p>No practice sessions yet</p>
                  <p className="text-sm">Start practicing to see your progress!</p>
                </div>
              )}
            </div>

            {sessions.length > 0 && (
              <div className="mt-6 pt-6 border-t border-gray-200">
                <div className="text-center">
                  <div className="text-sm text-gray-600 mb-2">Average Score</div>
                  <div className="text-2xl font-bold text-blue-600">
                    {Math.round(sessions.reduce((acc, session) => acc + session.score, 0) / sessions.length)}%
                  </div>
                </div>
              </div>
            )}
          </div>
        </div>

        {/* Instructions */}
        <div className="mt-8 bg-white/60 backdrop-blur-sm rounded-xl p-6 border border-blue-100">
          <h3 className="text-lg font-semibold text-gray-800 mb-3">How to Use</h3>
          <div className="grid md:grid-cols-3 gap-4 text-sm text-gray-600">
            <div className="flex items-start space-x-3">
              <div className="bg-blue-100 rounded-full p-2 flex-shrink-0">
                <span className="text-blue-600 font-bold">1</span>
              </div>
              <div>
                <strong>Listen:</strong> Click the speaker icon to hear the correct pronunciation
              </div>
            </div>
            <div className="flex items-start space-x-3">
              <div className="bg-blue-100 rounded-full p-2 flex-shrink-0">
                <span className="text-blue-600 font-bold">2</span>
              </div>
              <div>
                <strong>Record:</strong> Click the microphone and speak clearly
              </div>
            </div>
            <div className="flex items-start space-x-3">
              <div className="bg-blue-100 rounded-full p-2 flex-shrink-0">
                <span className="text-blue-600 font-bold">3</span>
              </div>
              <div>
                <strong>Improve:</strong> See your score and practice until perfect!
              </div>
            </div>
          </div>
        </div>
      </main>
    </div>
  );
}

export default App;