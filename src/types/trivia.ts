export type VoiceName = 'Puck' | 'Charon' | 'Kore' | 'Fenrir' | 'Zephyr';

export type Difficulty = 'Easy' | 'Medium' | 'Hard';

export type GameState =
  | 'TITLE_MENU'
  | 'GENERATING'
  | 'PLAYING'
  | 'ROUND_REVEAL'
  | 'GAME_OVER';

export interface HostPersona {
  id: string;
  name: string;
  archetype: string;
  tagline: string;
  description: string;
  voiceName: VoiceName;
  ttsStyle: string;
  personalityPrompt: string;
  portraitUrl: string | null;
  isCustom?: boolean;
}

export interface GroundingSource {
  title: string;
  uri: string;
}

export interface TriviaQuestion {
  id: string;
  question: string;
  options: [string, string, string, string];
  correctIndex: number;
  category: string;
  explanation: string;
  hostIntro: string;
  hostCorrectQuip: string;
  hostWrongQuip: string;
  funFact: string;
  sources?: GroundingSource[];
}

export interface AnswerRecord {
  questionId: string;
  question: string;
  options: [string, string, string, string];
  selectedIndex: number | null;
  correctIndex: number;
  isCorrect: boolean;
  pointsEarned: number;
  rawPoints: number;
  multiplier: number;
  basePoints: number;
  speedBonus: number;
  streakBonus: number;
  timeRemaining: number;
  explanation: string;
}

export interface LiveTranscriptEntry {
  id: string;
  speaker: 'user' | 'host' | 'system';
  text: string;
  timestamp: number;
}

export interface CompletedGameSummary {
  id: string;
  topic: string;
  difficulty: Difficulty;
  hostName: string;
  score: number;
  correctCount: number;
  totalCount: number;
  bestStreak: number;
  playedAt: number;
}

export interface AgentMessage {
  id: string;
  role: 'user' | 'model';
  text: string;
  imageDataUrl?: string;
  imageBase64?: string;
  imageMimeType?: string;
  sources?: GroundingSource[];
  timestamp: number;
}

export type IdentifierType = 'email' | 'phone';

export interface AuthUser {
  id: string;
  name: string;
  identifierType: IdentifierType;
  identifier: string;
}

