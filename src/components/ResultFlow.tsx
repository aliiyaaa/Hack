import { useState, useRef } from 'react';
import type { ArchetypeResponse, QuestResponse } from '../types';
import type { BadgeId } from '../hooks/useStreak';
import ArchetypeScene from './ArchetypeScene';
import BossScene from './BossScene';
import QuestDashboard from './QuestDashboard';
import styles from './ResultFlow.module.css';

type Scene = 'archetype' | 'boss' | 'quest';
type WaveState = 'idle' | 'expanding' | 'shrinking';

interface ResultFlowProps {
  archetype: ArchetypeResponse;
  quest: QuestResponse;
  completedLevels: number[];
  currentHP: number;
  isVictory: boolean;
  timestamp: number;
  journal: Record<number, string>;
  userInput: string;
  onCompleteLevel: (index: number, note?: string) => void;
  onNewAnalysis: () => void;
  onOpenChat: () => void;
  lastPrompt?: string;
  nickname: string;
  totalXP: number;
  earnedBadges: BadgeId[];
  streak: number;
}

export default function ResultFlow(props: ResultFlowProps) {
  const [scene, setScene] = useState<Scene>('archetype');
  const [waveState, setWaveState] = useState<WaveState>('idle');
  const pendingScene = useRef<Scene | null>(null);

  function goToScene(next: Scene) {
    if (waveState !== 'idle') return;
    pendingScene.current = next;
    setWaveState('expanding');
    setTimeout(() => {
      setScene(pendingScene.current!);
      setWaveState('shrinking');
    }, 480);
    setTimeout(() => setWaveState('idle'), 480 + 440);
  }

  return (
    <div className={styles.flow}>
      <div className={`${styles.wave} ${waveState === 'expanding' ? styles.waveExpanding : waveState === 'shrinking' ? styles.waveShrinking : ''}`} />

      {scene === 'archetype' && (
        <ArchetypeScene archetype={props.archetype} onNext={() => goToScene('boss')} />
      )}
      {scene === 'boss' && (
        <BossScene boss={props.quest.boss} onNext={() => goToScene('quest')} />
      )}
      {scene === 'quest' && (
        <QuestDashboard {...props} onOpenChat={props.onOpenChat} />
      )}
    </div>
  );
}
