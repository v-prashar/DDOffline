/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

export enum Subject {
  MATH = 'Math',
  SCIENCE = 'Science',
  ENGLISH = 'English'
}

export interface Question {
  subject: Subject;
  text: string;
  options: string[];
  correctAnswer: string;
  explanation: string;
}

export type HeroClass = 'wizard' | 'knight' | 'archer' | 'custom';

export type CombatAnimationType = 'wizard' | 'knight' | 'archer' | 'dragon';

export interface CombatAnimation {
  id: number;
  type: CombatAnimationType;
  damage: number;
  blocked?: boolean;
}

export interface GameState {
  playerName: string;
  playerAvatar: string;
  playerAvatarId: HeroClass;
  difficulty: number; // 1 to 12
  playerHealth: number;
  playerMaxHealth: number;
  dragonHealth: number;
  dragonMaxHealth: number;
  attackPower: number;
  currentTurn: number;
  phase: 'INIT' | 'START' | 'POWER_UP' | 'QUESTION' | 'PLAYER_ATTACK' | 'DRAGON_ATTACK' | 'VICTORY' | 'DEFEAT';
  activeQuestion?: Question;
  lastActionResult?: string;
  level: number;
}
