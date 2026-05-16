export type AppState = 'intro' | 'loading' | 'result';

export type CompletedLevels = number[];

export type ViewMode = 'hero' | 'dashboard' | 'profile';

export type ChatMode = 'text' | 'stt' | 'sts';

export interface ChatMessage {
  id: number;
  role: 'mirror' | 'user' | 'insight';
  content: string;
}

export interface ArchetypeResponse {
  archetype_id: string;
  archetype_name: string;
  emoji: string;
  superpower: string;
  weakness: string;
  core_block: string;
  user_pattern: string;
  match_reason: string;
}

export interface QuestBoss {
  name: string;
  title: string;
  hp: number;
  taunt: string;
  visual_description: string;
}

export interface QuestLevel {
  level: number;
  title: string;
  task: string;
  damage: number;
  proof: string;
}

export interface SessionState {
  version: 1;
  timestamp: number;
  userInput: string;
  archetype: ArchetypeResponse;
  quest: QuestResponse;
  completedLevels: CompletedLevels;
  journal: Record<number, string>;
}

export interface VictoryReport {
  summary: string;
  transformation: string;
  next_challenge: string;
}

export interface HistoryEntry {
  id: number;
  archetypeName: string;
  archetypeId: string;
  emoji: string;
  userPattern: string;
  questTitle: string;
  evolvedName: string;
  transformation: string;
  date: number;
}

export interface QuestResponse {
  boss: QuestBoss;
  quest_title: string;
  levels: QuestLevel[];
  evolved_archetype: {
    name: string;
    description: string;
  };
}
