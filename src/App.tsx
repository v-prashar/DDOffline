/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import React, { useState, useEffect, useCallback, useRef } from 'react';
import { motion, AnimatePresence } from 'motion/react';
import { TransparentSprite } from './components/TransparentSprite';
import { 
  Shield, 
  Swords, 
  FlaskConical, 
  User, 
  ChevronRight, 
  RotateCcw, 
  Trophy, 
  Skull,
  Flame,
  Star,
  Info,
  Zap,
  Target
} from 'lucide-react';
import { GameState, Subject, Question } from './types';
import { generateQuestion } from './services/questionService';

const INITIAL_PLAYER_HEALTH = 100;
const INITIAL_DRAGON_HEALTH = 500;

const AVATARS = [
  { id: 'wizard', name: 'Wizard', icon: './WizardSprite.png', uiIcon: <Zap className="w-5 h-5 sm:w-6 sm:h-6" /> },
  { id: 'knight', name: 'Knight', icon: './Knight.png', uiIcon: <Shield className="w-5 h-5 sm:w-6 sm:h-6" /> },
  { id: 'archer', name: 'Archer', icon: './Archer.png', uiIcon: <Target className="w-5 h-5 sm:w-6 sm:h-6" /> },
];

export default function App() {
  const [gameState, setGameState] = useState<GameState>({
    playerName: '',
    playerAvatar: './WizardSprite.png',
    difficulty: 5,
    playerHealth: INITIAL_PLAYER_HEALTH,
    playerMaxHealth: INITIAL_PLAYER_HEALTH,
    dragonHealth: INITIAL_DRAGON_HEALTH,
    dragonMaxHealth: INITIAL_DRAGON_HEALTH,
    attackPower: 10,
    currentTurn: 1,
    phase: 'INIT',
    level: 1,
  });

  const [isLoading, setIsLoading] = useState(false);
  const [selectedOption, setSelectedOption] = useState<string | null>(null);
  const [showAnswer, setShowAnswer] = useState(false);
  const [isCorrect, setIsCorrect] = useState(false);

  useEffect(() => {
    if (gameState.lastActionResult) {
      const timer = setTimeout(() => {
        setGameState(prev => ({ ...prev, lastActionResult: undefined }));
      }, 5000);
      return () => clearTimeout(timer);
    }
  }, [gameState.lastActionResult]);

  // Sound effects would go here, using visual feedback instead

  const getInstructionText = () => {
    switch(gameState.phase) {
      case 'POWER_UP':
      case 'START':
        return "CHOOSE A SUBJECT TO EMPOWER YOUR AVATAR AND PREPARE AN ACTION!";
      case 'PLAYER_ATTACK':
        return "ARCANE ENERGY CONCENTRATED! READY YOUR STRIKE AGAINST THE BEAST!";
      case 'DRAGON_ATTACK':
        return "DANGER! THE DRAGON IS CHARGING ITS BREATH! WEAVE A GRAMMAR DEFENCE!";
      case 'QUESTION':
        return "WISDOM IS YOUR ONLY SHIELD. SELECT THE CORRECT ANSWER TO SUCCEED!";
      case 'VICTORY':
        return "DRAGON VANQUISHED! THE KINGDOM IS SAFE... FOR NOW.";
      case 'DEFEAT':
        return "THE HERO HAS FALLEN. THE KINGDOM IS IN PERIL.";
      default:
        return "THE BATTLE CONTINUES...";
    }
  };

  const handleStartGame = (name: string, difficulty: number, avatarUrl: string) => {
    setGameState(prev => ({
      ...prev,
      playerName: name,
      playerAvatar: avatarUrl,
      difficulty,
      phase: 'START'
    }));
  };

  const startPowerUp = async (subject: Subject) => {
    setIsLoading(true);
    const q = await generateQuestion(subject, gameState.difficulty);
    setGameState(prev => ({
      ...prev,
      activeQuestion: q,
      phase: 'QUESTION'
    }));
    setIsLoading(false);
  };

  const handleAnswer = (option: string) => {
    if (showAnswer) return;
    
    const correct = option === gameState.activeQuestion?.correctAnswer;
    setSelectedOption(option);
    setIsCorrect(correct);
    setShowAnswer(true);

    setTimeout(() => {
      applyQuestionResult(correct);
    }, 2000);
  };

  const applyQuestionResult = (correct: boolean) => {
    setGameState(prev => {
      const q = prev.activeQuestion!;
      let nextPhase: GameState['phase'] = 'PLAYER_ATTACK';
      let updates: Partial<GameState> = {};

      if (q.subject === Subject.MATH) {
        if (correct) {
          updates.attackPower = prev.attackPower + (prev.difficulty * 5);
          updates.lastActionResult = `Critical Knowledge! Attack increased to ${updates.attackPower}!`;
        } else {
          updates.lastActionResult = "Calculation error. Minimal power surge.";
        }
      } else if (q.subject === Subject.SCIENCE) {
        if (correct) {
          const heal = prev.difficulty * 10;
          updates.playerHealth = Math.min(prev.playerMaxHealth, prev.playerHealth + heal);
          updates.lastActionResult = `Alchemy Successful! Restored ${heal} health.`;
        } else {
          updates.lastActionResult = "The potion bubbled and vanished...";
        }
      } else if (q.subject === Subject.ENGLISH) {
        const baseDamage = 15 + (prev.level * 5);
        const damage = correct ? 0 : baseDamage;
        const newHealth = Math.max(0, prev.playerHealth - damage);
        
        updates.playerHealth = newHealth;
        updates.currentTurn = prev.currentTurn + 1;
        
        if (correct) {
          updates.lastActionResult = "Spell of Protection woven! The dragon's flames missed you entirely!";
        } else {
          updates.lastActionResult = `Grammar fail. The dragon strikes for ${damage} damage!`;
        }
        
        nextPhase = newHealth <= 0 ? 'DEFEAT' : 'POWER_UP';
      }

      return { ...prev, ...updates, phase: nextPhase, activeQuestion: undefined };
    });
    
    setShowAnswer(false);
    setSelectedOption(null);
  };

  const playerAttack = () => {
    setGameState(prev => {
      const damage = prev.attackPower;
      const newDragonHealth = Math.max(0, prev.dragonHealth - damage);
      
      if (newDragonHealth <= 0) {
        return { 
          ...prev, 
          dragonHealth: 0, 
          phase: 'VICTORY',
          lastActionResult: `VICTORY! The dragon was defeated with a ${damage} damage blow!`
        };
      }

      return {
        ...prev,
        dragonHealth: newDragonHealth,
        phase: 'DRAGON_ATTACK',
        lastActionResult: `You dealt ${damage} damage to the dragon!`
      };
    });
  };

  const startDefend = async () => {
    setIsLoading(true);
    const q = await generateQuestion(Subject.ENGLISH, gameState.difficulty);
    setGameState(prev => ({
      ...prev,
      activeQuestion: q,
      phase: 'QUESTION'
    }));
    setIsLoading(false);
  };

  const nextLevel = () => {
    setGameState(prev => ({
      ...prev,
      level: prev.level + 1,
      difficulty: Math.min(12, prev.difficulty + 1),
      dragonMaxHealth: prev.dragonMaxHealth + 200,
      dragonHealth: prev.dragonMaxHealth + 200,
      playerHealth: prev.playerMaxHealth,
      phase: 'START',
      lastActionResult: `Seasoned by battle, you face a mightier dragon!`
    }));
  };

  const restart = () => {
    setGameState({
      playerName: '',
      playerAvatar: './WizardSprite.png',
      difficulty: 5,
      playerHealth: INITIAL_PLAYER_HEALTH,
      playerMaxHealth: INITIAL_PLAYER_HEALTH,
      dragonHealth: INITIAL_DRAGON_HEALTH,
      dragonMaxHealth: INITIAL_DRAGON_HEALTH,
      attackPower: 10,
      currentTurn: 1,
      phase: 'INIT',
      level: 1,
    });
  };

  // Rendering logic
  return (
    <div className="min-h-[100dvh] h-[100dvh] bg-sky-pattern text-slate-900 font-sans selection:bg-cyan-500/30 overflow-hidden relative">
      {/* Cartoon Background Elements */}
      <div className="absolute inset-0 pointer-events-none overflow-hidden">
        {/* Clouds */}
        <motion.div 
          animate={{ x: [-200, 1400] }} 
          transition={{ duration: 70, repeat: Infinity, ease: "linear" }}
          className="absolute top-6 sm:top-10 left-0 opacity-40 text-4xl sm:text-7xl filter blur-[1px]"
        >☁️</motion.div>
        <motion.div 
          animate={{ x: [1400, -200] }} 
          transition={{ duration: 90, repeat: Infinity, ease: "linear" }}
          className="absolute top-24 sm:top-32 right-0 opacity-25 text-6xl sm:text-9xl filter blur-[2px]"
        >☁️</motion.div>
        <motion.div 
          animate={{ x: [-150, 1300] }} 
          transition={{ duration: 110, repeat: Infinity, ease: "linear", delay: 20 }}
          className="absolute top-48 sm:top-64 left-1/4 opacity-30 text-5xl sm:text-8xl"
        >☁️</motion.div>
        <motion.div 
          animate={{ x: [1500, -300] }} 
          transition={{ duration: 85, repeat: Infinity, ease: "linear", delay: 10 }}
          className="absolute top-12 sm:top-16 right-1/3 opacity-20 text-4xl sm:text-6xl filter blur-[1px]"
        >☁️</motion.div>
        <motion.div 
          animate={{ x: [-300, 1600] }} 
          transition={{ duration: 150, repeat: Infinity, ease: "linear" }}
          className="absolute top-64 sm:top-80 left-0 opacity-15 text-7xl sm:text-[180px] filter blur-[4px]"
        >☁️</motion.div>
        
        {/* Sun */}
        <div className="absolute top-4 right-4 sm:top-10 sm:right-10 w-14 h-14 sm:w-24 sm:h-24 bg-yellow-400 rounded-full shadow-[0_0_40px_rgba(250,204,21,0.5)] sm:shadow-[0_0_50px_rgba(250,204,21,0.5)] border-2 sm:border-4 border-yellow-500" />
      </div>

      <main className="container mx-auto h-full max-w-5xl flex flex-col px-2.5 pt-2.5 pb-[max(0.5rem,env(safe-area-inset-bottom))] sm:p-4 relative z-10 overflow-hidden">
        <AnimatePresence mode="wait">
          {gameState.phase === 'INIT' && (
            <SetupScreen onStart={handleStartGame} />
          )}

          {gameState.phase !== 'INIT' && (
            <div className="flex-1 min-h-0 flex flex-col gap-1.5 sm:gap-2">
              {/* Top HUD & Combat View Container */}
              <div className="flex-1 min-h-0 relative flex flex-col">
                {/* Top HUD Overlaid */}
                <div className="absolute top-1.5 sm:top-2 left-0 right-0 z-30 pointer-events-none px-1.5 sm:px-2">
                  <Header gameState={gameState} />
                </div>

                {/* Combat View - Expanded to fill entire area */}
                <div className="flex-1 min-h-0 relative cartoon-panel overflow-hidden bg-gradient-to-b from-sky-400 to-sky-200">
                  <CombatStage gameState={gameState} />
                  
                  {/* Action Feedback Overlay */}
                  {gameState.lastActionResult && gameState.phase !== 'QUESTION' && (
                    <motion.div 
                      initial={{ opacity: 0, scale: 0.85, y: 16 }}
                      animate={{ opacity: 1, scale: 1, y: 0 }}
                      exit={{ opacity: 0, scale: 1.1 }}
                      key={gameState.lastActionResult}
                      className="absolute top-[94px] inset-x-3 sm:top-auto sm:inset-x-auto sm:bottom-10 sm:left-1/2 sm:-translate-x-1/2 z-40 pointer-events-none flex justify-center"
                    >
                      <div className="bg-white border-[3px] sm:border-4 border-amber-900 px-3.5 py-2 sm:px-8 sm:py-3 rounded-xl sm:rounded-2xl text-amber-900 font-black text-xs sm:text-lg shadow-xl uppercase italic tracking-tighter text-center max-w-full sm:max-w-xl">
                        {gameState.lastActionResult}
                      </div>
                    </motion.div>
                  )}

                  {/* Introduction Overlay */}
                  {gameState.phase === 'START' && (
                    <div className="fixed inset-0 md:absolute z-50 bg-slate-900/40 backdrop-blur-sm flex flex-col items-center overflow-y-auto p-4 sm:p-6 text-center">
                      <motion.div 
                        initial={{ opacity: 0, scale: 0.9, y: 30 }}
                        animate={{ opacity: 1, scale: 1, y: 0 }}
                        className="cartoon-panel bg-white p-6 sm:p-10 w-full max-w-lg my-auto shadow-[6px_6px_0px_0px_rgba(120,66,18,1)] sm:shadow-[8px_8px_0px_0px_rgba(120,66,18,1)] border-[3px] sm:border-4 border-amber-900"
                      >
                        <h2 className="text-2xl sm:text-4xl font-black tracking-tight text-amber-900 mb-3 sm:mb-4 uppercase italic leading-none">The Terror of Bloodwing!</h2>
                        <div className="mb-6 sm:mb-8 space-y-3 sm:space-y-4">
                          <p className="text-amber-800 font-bold text-base sm:text-lg">Your kingdom is under siege by the great green beast!</p>
                          <p className="text-slate-600 font-medium text-sm sm:text-base">To survive, you must empower your guardian through ancient knowledge. Channel Maths to attack, Science to heal, and master English to weave shields of protection.</p>
                        </div>
                        <button 
                          onClick={() => setGameState(prev => ({ ...prev, phase: 'POWER_UP' }))}
                          className="cartoon-button cartoon-button-primary text-lg sm:text-2xl px-8 py-3.5 sm:px-12 sm:py-5 sm:scale-110 flex items-center justify-center gap-2 sm:gap-3 animate-pulse mx-auto w-full sm:w-auto"
                        >
                          TO ARMS! <ChevronRight className="w-6 h-6 sm:w-8 sm:h-8 stroke-[3]" />
                        </button>
                      </motion.div>
                    </div>
                  )}

                  {/* Question Overlay */}
                  {gameState.phase === 'QUESTION' && gameState.activeQuestion && (
                    <div className="fixed inset-0 md:absolute z-50 bg-slate-900/60 backdrop-blur-md flex flex-col items-center overflow-y-auto p-3 sm:p-6">
                      <div className="w-full max-w-2xl my-auto">
                        <QuestionPanel 
                          question={gameState.activeQuestion}
                          onAnswer={handleAnswer}
                          showAnswer={showAnswer}
                          selectedOption={selectedOption}
                          isCorrect={isCorrect}
                        />
                      </div>
                    </div>
                  )}

                  {/* Victory/Defeat Overlays */}
                  {(gameState.phase === 'VICTORY' || gameState.phase === 'DEFEAT') && (
                    <div className="fixed inset-0 md:absolute z-50 bg-slate-900/80 backdrop-blur-xl flex flex-col items-center overflow-y-auto p-4 sm:p-6 text-center">
                      <motion.div 
                        initial={{ opacity: 0, scale: 0.5 }}
                        animate={{ opacity: 1, scale: 1 }}
                        className="cartoon-panel bg-white p-6 sm:p-12 w-full max-w-md my-auto shadow-[6px_6px_0px_0px_rgba(30,41,59,1)] sm:shadow-[10px_10px_0px_0px_rgba(30,41,59,1)] border-[3px] sm:border-4 border-slate-900"
                      >
                        {gameState.phase === 'VICTORY' ? (
                          <>
                            <div className="w-20 h-20 sm:w-32 sm:h-32 bg-yellow-400 border-4 border-amber-900 rounded-full flex items-center justify-center mx-auto mb-4 sm:mb-6 shadow-[4px_4px_0px_0px_rgba(120,66,18,1)]">
                              <Trophy className="w-10 h-10 sm:w-16 sm:h-16 text-white drop-shadow-lg" />
                            </div>
                            <h2 className="text-3xl sm:text-5xl font-black italic text-amber-900 mb-1 sm:mb-2">VICTORY!</h2>
                            <p className="text-base sm:text-xl text-amber-800 font-bold mb-6 sm:mb-8 uppercase tracking-widest">Dragon Vanquished</p>
                            <button 
                              onClick={nextLevel}
                              className="cartoon-button cartoon-button-primary text-base sm:text-xl px-6 sm:px-12 py-3.5 sm:py-4 w-full"
                            >
                              FACE NEXT CHALLENGE
                            </button>
                          </>
                        ) : (
                          <>
                            <div className="w-20 h-20 sm:w-32 sm:h-32 bg-slate-200 border-4 border-slate-900 rounded-full flex items-center justify-center mx-auto mb-4 sm:mb-6 shadow-[4px_4px_0px_0px_rgba(30,41,59,1)]">
                              <Skull className="w-10 h-10 sm:w-16 sm:h-16 text-slate-900 drop-shadow-lg" />
                            </div>
                            <h2 className="text-3xl sm:text-5xl font-black italic text-slate-900 mb-1 sm:mb-2">FALLEN...</h2>
                            <p className="text-base sm:text-xl text-slate-600 font-bold mb-6 sm:mb-8 uppercase tracking-widest">The Kingdom Burns</p>
                            <button 
                              onClick={restart}
                              className="cartoon-button bg-slate-700 hover:bg-slate-600 text-white border-slate-900 text-base sm:text-xl px-6 sm:px-12 py-3.5 sm:py-4 w-full"
                            >
                              TRY ONCE MORE
                            </button>
                          </>
                        )}
                      </motion.div>
                    </div>
                  )}
                </div>
              </div>

              {/* Interaction Panel - Strictly for Action Buttons */}
              <div className="shrink-0 sm:h-[180px] cartoon-panel p-2.5 sm:p-5 flex flex-col gap-2 sm:gap-4 relative overflow-hidden mt-1 sm:mt-2">
                <div className="absolute top-0 left-0 w-full h-1.5 sm:h-2 bg-amber-900/10" />
                
                <div className="flex items-center justify-center gap-2 sm:gap-4 px-1 sm:px-2">
                  <div className="hidden sm:block h-px flex-1 bg-amber-900/10" />
                  <p className="text-[9px] sm:text-[10px] font-black uppercase tracking-[0.12em] sm:tracking-[0.2em] text-amber-900/70 italic text-center leading-tight sm:whitespace-nowrap">
                    {getInstructionText()}
                  </p>
                  <div className="hidden sm:block h-px flex-1 bg-amber-900/10" />
                </div>

                {isLoading ? (
                  <div className="flex-1 min-h-[76px] flex flex-col items-center justify-center gap-2 sm:gap-3">
                    <motion.div 
                      animate={{ rotate: 360 }}
                      transition={{ duration: 1, repeat: Infinity, ease: "linear" }}
                    >
                      <RotateCcw className="w-7 h-7 sm:w-8 sm:h-8 text-indigo-500" />
                    </motion.div>
                    <p className="text-[11px] sm:text-xs font-black text-indigo-600 uppercase tracking-widest animate-pulse">
                      Consulting Ancient Tomes...
                    </p>
                  </div>
                ) : (
                  <div className="flex-1">
                    {/* Player Turn Actions */}
                    {(gameState.phase === 'POWER_UP' || gameState.phase === 'START') && (
                      <div className="grid grid-cols-2 sm:h-full gap-2 sm:gap-4">
                        <ActionButton 
                          icon={<Swords className="w-6 h-6 sm:w-10 sm:h-10 text-red-600" />}
                          title="MATH MAGIC"
                          subject={Subject.MATH}
                          description="Sharpen your focus and weapon power!"
                          onClick={() => startPowerUp(Subject.MATH)}
                          colorClass="bg-red-50 border-red-900"
                        />
                        <ActionButton 
                          icon={<FlaskConical className="w-6 h-6 sm:w-10 sm:h-10 text-emerald-600" />}
                          title="SCIENCE LAB"
                          subject={Subject.SCIENCE}
                          description="Brew potions to restore your vitality!"
                          onClick={() => startPowerUp(Subject.SCIENCE)}
                          colorClass="bg-emerald-50 border-emerald-900"
                        />
                      </div>
                    )}

                    {/* Attack Confirm Actions */}
                    {gameState.phase === 'PLAYER_ATTACK' && (
                      <div className="flex items-center justify-center pt-2.5 pb-1 sm:py-0 sm:h-full">
                        <button 
                          onClick={playerAttack}
                          className="cartoon-button cartoon-button-danger text-base sm:text-2xl px-6 py-3.5 sm:px-16 sm:py-6 sm:scale-110 flex items-center justify-center gap-2.5 sm:gap-4 animate-bounce w-full sm:w-auto"
                        >
                          <Swords className="w-6 h-6 sm:w-10 sm:h-10 stroke-[3] shrink-0" /> STRIKE FOR {gameState.attackPower}!
                        </button>
                      </div>
                    )}

                    {/* Dragon Turn Actions (Defend) */}
                    {gameState.phase === 'DRAGON_ATTACK' && (
                      <div className="grid grid-cols-1 sm:h-full">
                        <ActionButton 
                          icon={<Shield className="w-6 h-6 sm:w-10 sm:h-10 text-blue-600" />}
                          title="ENGLISH DEFENCE"
                          subject={Subject.ENGLISH}
                          description="Master grammar to weave protective shields against the dragon's breath!"
                          onClick={startDefend}
                          colorClass="bg-blue-50 border-blue-900"
                        />
                      </div>
                    )}

                    {/* Shared waiting state between actions */}
                    {gameState.phase === 'QUESTION' && (
                      <div className="flex min-h-[76px] sm:h-full items-center justify-center gap-3 sm:gap-4 text-amber-900/40 font-black italic uppercase tracking-widest text-base sm:text-2xl">
                        <Star className="w-6 h-6 sm:w-8 sm:h-8 animate-spin" />
                        Awaiting Result...
                        <Star className="w-6 h-6 sm:w-8 sm:h-8 animate-spin-reverse" />
                      </div>
                    )}
                  </div>
                )}
              </div>
            </div>
          )}
        </AnimatePresence>

        <div className="shrink-0 pt-1 pb-0.5 sm:py-2 text-center">
          <p className="text-[9px] sm:text-[10px] font-black uppercase tracking-[0.25em] sm:tracking-[0.3em] text-amber-900/40 italic">
            Designed by Aanya Prashar
          </p>
        </div>
      </main>

      <style>{`
        .glass {
          background: rgba(15, 23, 42, 0.7);
          backdrop-filter: blur(12px);
        }
        .neon-border {
          box-shadow: 0 0 15px rgba(34, 211, 238, 0.1);
        }
        .custom-scrollbar::-webkit-scrollbar {
          width: 4px;
        }
        .custom-scrollbar::-webkit-scrollbar-track {
          background: transparent;
        }
        .custom-scrollbar::-webkit-scrollbar-thumb {
          background: rgba(71, 85, 105, 0.5);
          border-radius: 10px;
        }
      `}</style>
    </div>
  );
}

function SetupScreen({ onStart }: { onStart: (name: string, difficulty: number, avatarUrl: string) => void }) {
  const [name, setName] = useState('');
  const [diff, setDiff] = useState(5);
  const [avatarId, setAvatarId] = useState('wizard');
  const [customAvatar, setCustomAvatar] = useState<string | null>(null);
  const fileInputRef = useRef<HTMLInputElement>(null);

  const handleFileUpload = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (file) {
      const reader = new FileReader();
      reader.onloadend = () => {
        setCustomAvatar(reader.result as string);
        setAvatarId('custom');
      };
      reader.readAsDataURL(file);
    }
  };

  const currentAvatarUrl = avatarId === 'custom' 
    ? customAvatar! 
    : AVATARS.find(a => a.id === avatarId)?.icon || './WizardSprite.png';

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (name.trim()) {
      onStart(name.trim(), diff, currentAvatarUrl);
    }
  };

  return (
    <motion.div 
      initial={{ opacity: 0, y: 20 }}
      animate={{ opacity: 1, y: 0 }}
      className="flex-1 min-h-0 overflow-y-auto w-full flex flex-col items-center px-1.5 pt-11 pb-4 sm:p-4"
    >
      <form
        onSubmit={handleSubmit}
        className="cartoon-panel p-5 pt-10 sm:p-8 w-full max-w-lg flex flex-col gap-4 sm:gap-6 relative bg-white my-auto"
      >
        <div className="absolute -top-9 sm:-top-12 left-1/2 -translate-x-1/2 w-[72px] h-[72px] sm:w-24 sm:h-24 bg-cyan-400 border-[3px] sm:border-4 border-amber-900 rounded-full flex items-center justify-center shadow-[3px_3px_0px_0px_rgba(120,66,18,1)] sm:shadow-[4px_4px_0px_0px_rgba(120,66,18,1)] z-10 overflow-hidden">
          {avatarId === 'custom' && customAvatar ? (
            <img src={customAvatar} className="w-full h-full object-cover" alt="Custom Avatar" />
          ) : (
            <Shield className="w-9 h-9 sm:w-12 sm:h-12 text-amber-900 stroke-[3]" />
          )}
        </div>
        
        <div className="text-center mt-1 sm:mt-6">
          <h1 className="text-3xl sm:text-4xl font-black tracking-tight uppercase italic text-amber-900">Dragon Defence</h1>
          <p className="text-amber-800 font-bold tracking-widest text-xs sm:text-sm mt-1">HEROIC KINGDOM QUEST</p>
        </div>

        <div className="space-y-4 sm:space-y-6">
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4 sm:gap-6">
            <div className="space-y-3.5 sm:space-y-4">
              <div>
                <label htmlFor="guardian-name" className="block text-[10px] uppercase font-black text-amber-900 mb-1.5 sm:mb-2 opacity-60">Guardian Name</label>
                <input 
                  id="guardian-name"
                  type="text" 
                  value={name}
                  onChange={(e) => setName(e.target.value)}
                  placeholder="Your Legend..."
                  enterKeyHint="go"
                  className="w-full bg-amber-50 border-[3px] sm:border-4 border-amber-900 p-2.5 sm:p-3 rounded-xl sm:rounded-2xl focus:outline-none focus:ring-4 focus:ring-cyan-200 transition-all font-bold placeholder:text-amber-900/20 text-base sm:text-sm"
                />
              </div>

              <div>
                <div className="flex justify-between items-center mb-1.5 sm:mb-2">
                  <label htmlFor="challenge-level" className="text-[10px] uppercase font-black text-amber-900 opacity-60">Challenge Level</label>
                  <span className="bg-amber-900 text-white px-2 py-0.5 rounded-full text-[10px] font-bold">YEAR {diff}</span>
                </div>
                <input 
                  id="challenge-level"
                  type="range" 
                  min="1" 
                  max="12" 
                  value={diff}
                  onChange={(e) => setDiff(parseInt(e.target.value))}
                  className="w-full h-3 sm:h-2 bg-amber-200 rounded-full appearance-none cursor-pointer accent-cyan-500 border-2 border-amber-900"
                />
                <div className="flex justify-between mt-1.5 sm:mt-2 text-[10px] text-amber-900/60 font-black">
                  <span>INITIATE</span>
                  <span>VETERAN</span>
                  <span>HERO</span>
                </div>
              </div>
            </div>

            <div className="space-y-2 sm:space-y-4">
              <label className="block text-[10px] uppercase font-black text-amber-900 mb-1.5 sm:mb-2 opacity-60">Hero Avatar</label>
              <div className="grid grid-cols-4 md:grid-cols-2 gap-2">
                {AVATARS.map((av) => (
                  <button
                    type="button"
                    key={av.id}
                    onClick={() => setAvatarId(av.id)}
                    className={`
                      relative p-2 sm:p-3 rounded-xl sm:rounded-2xl border-[3px] sm:border-4 transition-all flex flex-col items-center gap-1 group cursor-pointer
                      ${avatarId === av.id 
                        ? 'bg-cyan-50 border-cyan-500 scale-[1.03] sm:scale-[1.05]' 
                        : 'bg-amber-50 border-amber-900/10 grayscale opacity-70 hover:opacity-100 hover:grayscale-0'
                      }
                    `}
                  >
                    <div className={`p-1.5 sm:p-2 rounded-lg sm:rounded-xl border-2 ${avatarId === av.id ? 'bg-cyan-500 text-white border-cyan-600' : 'bg-white text-amber-900 border-amber-900/20 group-hover:border-amber-900'}`}>
                      {av.uiIcon}
                    </div>
                    <span className="text-[9px] sm:text-[10px] font-black uppercase tracking-tighter">{av.name}</span>
                    {avatarId === av.id && (
                      <div className="absolute -top-1 -right-1 w-3.5 h-3.5 sm:w-4 sm:h-4 bg-cyan-600 rounded-full flex items-center justify-center">
                        <motion.div initial={{ scale: 0 }} animate={{ scale: 1 }} className="w-1.5 h-1.5 sm:w-2 sm:h-2 bg-white rounded-full" />
                      </div>
                    )}
                  </button>
                ))}
                
                {/* Custom Avatar Upload */}
                <button
                  type="button"
                  onClick={() => fileInputRef.current?.click()}
                  className={`
                    relative p-2 sm:p-3 rounded-xl sm:rounded-2xl border-[3px] sm:border-4 border-dashed transition-all flex flex-col items-center justify-center gap-1 group cursor-pointer
                    ${avatarId === 'custom' 
                      ? 'bg-cyan-50 border-cyan-500 scale-[1.03] sm:scale-[1.05]' 
                      : 'bg-amber-50 border-amber-900/10 opacity-70 hover:opacity-100'
                    }
                  `}
                >
                  <input 
                    type="file" 
                    ref={fileInputRef} 
                    className="hidden" 
                    accept="image/*"
                    onChange={handleFileUpload} 
                  />
                  <div className={`p-1.5 sm:p-2 rounded-lg sm:rounded-xl border-2 ${avatarId === 'custom' ? 'bg-cyan-500 text-white border-cyan-600' : 'bg-white text-amber-900 border-amber-900/20 group-hover:border-amber-900'}`}>
                    <User className="w-5 h-5 sm:w-6 sm:h-6" />
                  </div>
                  <span className="text-[9px] sm:text-[10px] font-black uppercase tracking-tighter">Upload</span>
                </button>
              </div>
            </div>
          </div>
        </div>

        <button 
          type="submit"
          disabled={!name.trim()}
          className="cartoon-button cartoon-button-primary text-lg sm:text-xl disabled:opacity-50 disabled:grayscale mt-1 sm:mt-2 py-3.5 sm:py-4 w-full"
        >
          START ADVENTURE!
        </button>
      </form>
    </motion.div>
  );
}

function Header({ gameState }: { gameState: GameState }) {
  return (
    <div className="flex justify-between items-start gap-2 pointer-events-none">
      <div className="cartoon-panel p-2 sm:p-3 bg-white flex items-center gap-2 sm:gap-4 min-w-0 flex-1 max-w-[58%] sm:flex-none sm:max-w-none sm:min-w-[240px] shadow-[3px_3px_0px_0px_rgba(120,66,18,1)] sm:shadow-[4px_4px_0px_0px_rgba(120,66,18,1)] border-2 pointer-events-auto">
        <div className="w-10 h-10 sm:w-16 sm:h-16 bg-cyan-100 border-2 sm:border-4 border-amber-900 rounded-xl sm:rounded-2xl flex items-center justify-center overflow-hidden shrink-0">
          {gameState.playerAvatar.startsWith('data:') ? (
            <img 
              src={gameState.playerAvatar} 
              className="w-full h-full object-cover" 
              alt="Hero Avatar" 
            />
          ) : (
            <TransparentSprite 
              src={gameState.playerAvatar} 
              className="w-full h-full object-contain" 
              alt="Hero Avatar" 
            />
          )}
        </div>
        <div className="flex flex-col sm:flex-row sm:items-center gap-1 sm:gap-4 min-w-0 flex-1">
          <div className="min-w-0">
            <div className="flex items-center gap-1.5 sm:block">
              <span className="text-sm sm:text-lg font-black uppercase text-amber-900 tracking-tight leading-none truncate block sm:mb-1">{gameState.playerName || 'Hero'}</span>
              <div className="flex items-center gap-1.5 flex-wrap shrink-0">
                <span className="bg-cyan-600 text-white text-[9px] sm:text-[10px] px-1.5 sm:px-2 py-0.5 rounded-full font-bold uppercase tracking-tighter">
                  <span className="sm:hidden">YR </span><span className="hidden sm:inline">YEAR </span>{gameState.difficulty}
                </span>
              </div>
            </div>
          </div>
          <div className="h-3.5 sm:h-4 w-full sm:w-44 bg-amber-100 sm:mt-2 rounded-full border-2 border-amber-900 overflow-hidden relative">
            <motion.div 
              initial={{ width: 0 }}
              animate={{ width: `${(gameState.playerHealth / gameState.playerMaxHealth) * 100}%` }}
              className="h-full bg-emerald-400"
            />
            <div className="absolute inset-0 flex items-center justify-center">
              <span className="text-[9px] sm:text-[10px] font-black text-amber-950 drop-shadow-[0_1px_0_rgba(255,255,255,0.85)]">{gameState.playerHealth} / {gameState.playerMaxHealth}</span>
            </div>
          </div>
        </div>
      </div>

      <div className="flex flex-col items-end gap-1.5 sm:gap-2 pointer-events-auto shrink-0">
        <div className="cartoon-panel p-2 sm:p-3 bg-white border-2 border-red-900 flex items-center gap-2 sm:gap-4 shadow-[3px_3px_0px_0px_rgba(127,29,29,1)] sm:shadow-[4px_4px_0px_0px_rgba(127,29,29,1)]">
          <div className="text-right">
            <span className="text-[8px] sm:text-[10px] uppercase text-red-900 font-black block leading-none mb-0.5 sm:mb-1">Dragon Threat</span>
            <span className="text-xs sm:text-lg font-black text-red-600 italic tracking-tighter leading-none block">BLOODWING</span>
            <span className="text-[9px] sm:text-[10px] font-black text-red-900/60 block mt-0.5 leading-none">
              {gameState.dragonHealth} / {gameState.dragonMaxHealth}
            </span>
          </div>
          <div className="h-9 w-2.5 sm:h-10 sm:w-3 bg-red-100 rounded-lg border-2 border-red-900 overflow-hidden flex flex-col justify-end">
            <motion.div 
              initial={{ height: 0 }}
              animate={{ height: `${(gameState.dragonHealth / gameState.dragonMaxHealth) * 100}%` }}
              className="w-full bg-red-500"
            />
          </div>
        </div>
        <div className="flex gap-1.5 sm:gap-2">
          <StatBadge icon={<Swords className="w-3 h-3 sm:w-4 sm:h-4" />} label="ATK" value={gameState.attackPower} color="text-red-700 font-black" />
        </div>
      </div>
    </div>
  );
}

function StatBadge({ icon, label, value, color }: { icon: React.ReactNode, label: string, value: number, color: string }) {
  return (
    <div className="bg-white border-2 border-amber-900 px-2 py-0.5 sm:px-3 sm:py-1 rounded-lg sm:rounded-xl shadow-[2px_2px_0px_0px_rgba(120,66,18,1)] flex items-center gap-1.5 sm:gap-2">
      <span className={color.split(' ')[0]}>{icon}</span>
      <span className={`text-[10px] sm:text-xs font-black uppercase tracking-tighter ${color}`}>{label}: {value}</span>
    </div>
  );
}

function CombatStage({ gameState }: { gameState: GameState }) {
  return (
    <div className="absolute inset-0 flex flex-col justify-end items-center pb-0 overflow-hidden">
      {/* Background Clouds within play area */}
      <div className="absolute inset-x-0 top-0 h-2/3 pointer-events-none opacity-40">
        <motion.div 
          animate={{ x: [-100, 1000] }} 
          transition={{ duration: 45, repeat: Infinity, ease: "linear" }}
          className="absolute top-[10%] left-0 text-4xl sm:text-7xl"
        >☁️</motion.div>
        <motion.div 
          animate={{ x: [1000, -100] }} 
          transition={{ duration: 55, repeat: Infinity, ease: "linear", delay: -20 }}
          className="absolute top-[25%] right-0 text-5xl sm:text-8xl scale-flip"
        >☁️</motion.div>
        <motion.div 
          animate={{ x: [-150, 1200] }} 
          transition={{ duration: 65, repeat: Infinity, ease: "linear", delay: -10 }}
          className="absolute top-[40%] left-[-50px] text-4xl sm:text-6xl opacity-50"
        >☁️</motion.div>
      </div>

      {/* Horizon / Ground */}
      <div className="absolute bottom-0 w-full h-[22%] sm:h-1/4 bg-ground-pattern border-t-4 sm:border-t-8 border-emerald-700 shadow-[inset_0_20px_40px_rgba(0,0,0,0.1)]">
        {/* Grass details */}
        <div className="absolute inset-0 opacity-20 pointer-events-none" style={{ backgroundImage: 'linear-gradient(45deg, #064e3b 25%, transparent 25%)', backgroundSize: '40px 40px' }} />
      </div>
      
      {/* Castle - Positioned on the left as the target of defence */}
      <div className="absolute bottom-[7%] md:bottom-[5%] left-0 w-[min(56vw,220px)] h-[min(42vw,165px)] sm:w-[340px] sm:h-[250px] md:w-[484px] md:h-[352px] flex flex-col items-center justify-end pointer-events-none z-10 -translate-x-5 sm:-translate-x-10 md:-translate-x-12">
        <TransparentSprite 
          src="./Castle.png" 
          alt="Castle" 
          className="w-full h-full object-contain drop-shadow-[0_20px_40px_rgba(0,0,0,0.3)] opacity-90"
        />
      </div>

      <div className="relative w-full h-full flex flex-col justify-between items-end px-2 pt-24 pb-16 sm:px-6 sm:pt-16 sm:pb-28 md:px-8 md:pt-10 md:pb-32">
        {/* Dragon Shadow on the ground */}
        <motion.div 
          animate={{ 
            y: [0, 0, 0],
            x: [0, -25, 0],
            scaleX: [0.5, 0.7, 0.5],
            opacity: [0.1, 0.2, 0.1]
          }}
          transition={{ duration: 6, repeat: Infinity, ease: "easeInOut" }}
          className="absolute bottom-5 right-3 w-36 h-8 sm:bottom-6 sm:right-8 sm:w-56 sm:h-12 md:bottom-8 md:right-12 md:w-80 md:h-16 bg-black/40 blur-xl sm:blur-2xl rounded-[100%] z-0 pointer-events-none"
        />

        {/* Dragon - Idle floating motion only */}
        <motion.div 
          initial={{ x: 0, y: 0, rotate: -10 }}
          animate={{ 
            y: [0, -24, 0],
            x: [0, -20, 0],
            rotate: [-10, -14, -10]
          }}
          transition={{ duration: 6, repeat: Infinity, ease: "easeInOut" }}
          className="relative z-20 flex flex-col items-center mr-0 sm:mr-6 md:mr-12"
        >
          <div className="relative">
            <div className="w-[min(46vw,190px)] h-[min(46vw,190px)] sm:w-[250px] sm:h-[250px] md:w-[320px] md:h-[320px] flex items-center justify-center">
               {gameState.dragonHealth > 0 ? (
                 <TransparentSprite 
                   src="./Dragon.png" 
                   alt="Dragon"
                   className="w-full h-full object-contain drop-shadow-[0_20px_50px_rgba(0,0,0,0.5)]"
                 />
               ) : (
                 <div className="text-7xl sm:text-9xl md:text-[150px]">💀</div>
               )}
            </div>
            
            {/* Health status is monitored by the game logic, not shown directly above dragon anymore */}
          </div>
        </motion.div>

        {/* Player Shadow */}
        <motion.div 
          animate={{ 
            scale: [0.6, 0.8, 0.6],
            opacity: [0.15, 0.25, 0.15]
          }}
          transition={{ duration: 3, repeat: Infinity, ease: "easeInOut" }}
          className="absolute bottom-2 left-6 w-20 h-4 sm:bottom-3 sm:left-16 sm:w-28 sm:h-5 md:bottom-4 md:left-32 md:w-32 md:h-6 bg-black/40 blur-lg sm:blur-xl rounded-[100%] z-0 pointer-events-none"
        />

        {/* Player - standing in front of the castle */}
        <div className="absolute bottom-3 left-5 sm:bottom-5 sm:left-16 md:bottom-6 md:left-32 z-20">
          <motion.div 
             animate={{
                y: [0, -6, 0],
             }}
             transition={{ duration: 3, repeat: Infinity, ease: "easeInOut" }}
             className="relative flex flex-col items-center"
          >
            {/* Legend says a true wizard needs a magical aura */}
            <motion.div 
              animate={{ 
                scale: [1, 1.2, 1], 
                opacity: [0.1, 0.3, 0.1]
              }}
              transition={{ repeat: Infinity, duration: 2 }}
              className="absolute inset-[-14px] sm:inset-[-24px] md:inset-[-32px] border-2 sm:border-4 rounded-full z-0 blur-md border-indigo-400 bg-indigo-400/10"
            />

            <div className="relative z-10 group">
              {gameState.playerHealth > 0 ? (
                <div className="w-24 h-24 sm:w-36 sm:h-36 md:w-44 md:h-44 relative flex items-center justify-center rounded-full overflow-hidden bg-neutral-100/10 border-[3px] sm:border-4 border-indigo-400/30 shadow-[0_0_24px_rgba(129,140,248,0.4)] sm:shadow-[0_0_40px_rgba(129,140,248,0.4)]">
                  {/* The circular container hides square edges of the checkerboard */}
                  {gameState.playerAvatar.startsWith('data:') ? (
                    <img 
                      src={gameState.playerAvatar} 
                      alt="Hero"
                      className="w-full h-full object-contain scale-[0.9] relative z-10" 
                    />
                  ) : (
                    <TransparentSprite 
                      src={gameState.playerAvatar} 
                      alt="Hero"
                      className="w-full h-full object-contain scale-[1.3] relative z-10" 
                    />
                  )}
                  {/* Magic pulse behind wizard inside the bubble */}
                  <div className="absolute inset-0 bg-gradient-to-t from-indigo-500/20 to-transparent" />
                </div>
              ) : (
                <div className="text-6xl sm:text-8xl md:text-9xl">⚰️</div>
              )}
            </div>
            
            {/* Player Base Info */}
            <div className="mt-1.5 sm:mt-2 bg-amber-900 text-white px-3 py-1 sm:px-6 sm:py-2 rounded-lg sm:rounded-xl font-black text-xs sm:text-sm border-2 border-white shadow-xl uppercase italic max-w-[130px] sm:max-w-none truncate">
              {gameState.playerName || 'Defender'}
            </div>
          </motion.div>
        </div>
      </div>
    </div>
  );
}

function ActionButton({ icon, title, subject, description, onClick, colorClass }: { 
  icon: React.ReactNode, 
  title: string, 
  subject: Subject, 
  description: string, 
  onClick: () => void,
  colorClass: string
}) {
  return (
    <button 
      onClick={onClick}
      className={`cartoon-button group flex flex-col sm:flex-row items-center sm:items-start justify-center sm:justify-start gap-1.5 sm:gap-3 text-center sm:text-left p-2.5 sm:p-3 min-h-[82px] sm:h-[70px] sm:min-h-0 ${colorClass}`}
    >
      <div className="flex items-center gap-1.5 sm:block">
        <div className="flex-shrink-0 sm:pt-0.5 transition-transform group-hover:scale-110 group-hover:rotate-6">
          {icon}
        </div>
        <h3 className="sm:hidden font-black text-xs italic leading-none uppercase tracking-tight">{title}</h3>
      </div>
      <div className="min-w-0">
        <h3 className="hidden sm:block font-black text-lg italic leading-none mb-1 uppercase tracking-tight">{title}</h3>
        <p className="text-[11px] sm:text-xs font-bold text-amber-900/60 leading-snug sm:leading-tight sm:pr-2">{description}</p>
      </div>
    </button>
  );
}

function QuestionPanel({ question, onAnswer, showAnswer, selectedOption, isCorrect }: { 
  question: Question, 
  onAnswer: (opt: string) => void,
  showAnswer: boolean,
  selectedOption: string | null,
  isCorrect: boolean
}) {
  const getSubjectColor = () => {
    switch(question.subject) {
      case Subject.MATH: return 'text-red-700';
      case Subject.SCIENCE: return 'text-emerald-700';
      case Subject.ENGLISH: return 'text-blue-700';
      default: return 'text-amber-900';
    }
  };

  const getSubjectBorder = () => {
    switch(question.subject) {
      case Subject.MATH: return 'border-red-900 shadow-[5px_5px_0px_0px_rgba(127,29,29,1)] sm:shadow-[6px_6px_0px_0px_rgba(127,29,29,1)]';
      case Subject.SCIENCE: return 'border-emerald-900 shadow-[5px_5px_0px_0px_rgba(6,78,59,1)] sm:shadow-[6px_6px_0px_0px_rgba(6,78,59,1)]';
      case Subject.ENGLISH: return 'border-blue-900 shadow-[5px_5px_0px_0px_rgba(30,58,138,1)] sm:shadow-[6px_6px_0px_0px_rgba(30,58,138,1)]';
      default: return 'border-amber-900 shadow-[5px_5px_0px_0px_rgba(120,66,18,1)] sm:shadow-[6px_6px_0px_0px_rgba(120,66,18,1)]';
    }
  };

  return (
    <motion.div 
      initial={{ opacity: 0, scale: 0.9, y: 20 }}
      animate={{ opacity: 1, scale: 1, y: 0 }}
      className={`cartoon-panel bg-white p-4 sm:p-7 md:p-10 flex flex-col gap-3.5 sm:gap-5 border-[3px] sm:border-4 ${getSubjectBorder()}`}
    >
      <div className="flex items-center justify-between gap-2">
        <div className="flex items-center gap-2 sm:gap-3 min-w-0">
          <div className={`w-2.5 h-2.5 sm:w-3 sm:h-3 rounded-full animate-pulse shrink-0 ${
            question.subject === Subject.MATH ? 'bg-red-500' : 
            question.subject === Subject.SCIENCE ? 'bg-emerald-500' : 'bg-blue-500'
          }`} />
          <span className={`text-xs sm:text-sm font-black uppercase tracking-[0.14em] sm:tracking-[0.2em] truncate ${getSubjectColor()}`}>
            {question.subject} MISSION
          </span>
        </div>
        <div className="text-[9px] sm:text-[10px] font-black text-amber-900/40 uppercase tracking-widest bg-amber-50 px-2 py-1 rounded border border-amber-900/10 shrink-0">
          Rank: Intermediate
        </div>
      </div>
      
      <div className="space-y-1.5 sm:space-y-2">
        <h3 className="text-xl sm:text-2xl md:text-3xl font-black text-amber-900 leading-snug sm:leading-[1.1] italic">
          {question.text}
        </h3>
        <div className="h-1 sm:h-1.5 w-16 sm:w-24 bg-amber-100 rounded-full" />
      </div>

      <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5 sm:gap-4 mt-1 sm:mt-2">
        {question.options.map((option, idx) => {
          const isSelected = selectedOption === option;
          const isRight = showAnswer && option === question.correctAnswer;
          const isWrong = showAnswer && isSelected && !isCorrect;

          return (
            <button
              key={idx}
              onClick={() => !showAnswer && onAnswer(option)}
              disabled={showAnswer}
              className={`
                cartoon-button py-3 px-3.5 sm:py-4 sm:px-5 text-sm font-black text-left flex items-center gap-3 sm:gap-4 min-h-[54px] sm:min-h-[70px]
                ${showAnswer ? 'cursor-default transition-none !shadow-[2px_2px_0px_0px_rgba(120,66,18,1)] !translate-x-[2px] !translate-y-[2px]' : ''}
                ${isRight ? 'cartoon-button-success scale-[1.02]' : ''}
                ${isWrong ? 'cartoon-button-danger scale-[0.98]' : ''}
                ${!isRight && !isWrong ? 'bg-white text-amber-900 hover:bg-amber-50' : ''}
                ${isSelected && !showAnswer ? 'ring-4 ring-amber-200' : ''}
              `}
            >
              <div className={`
                w-8 h-8 sm:w-10 sm:h-10 rounded-lg sm:rounded-xl flex-shrink-0 flex items-center justify-center text-sm sm:text-lg font-black border-[3px] sm:border-4 border-amber-900
                ${isRight ? 'bg-emerald-600 text-white' : isWrong ? 'bg-red-600 text-white' : 'bg-amber-100 text-amber-900 group-hover:bg-amber-200'}
              `}>
                {String.fromCharCode(65 + idx)}
              </div>
              <span className="leading-tight break-words">{option}</span>
            </button>
          );
        })}
      </div>

      {showAnswer && (
        <motion.div 
          initial={{ opacity: 0, height: 0 }}
          animate={{ opacity: 1, height: 'auto' }}
          className="overflow-hidden"
        >
          <div className="flex items-start gap-3 sm:gap-4 p-3.5 sm:p-5 bg-amber-50 rounded-xl sm:rounded-2xl border-[3px] sm:border-4 border-amber-900/10 mt-1 sm:mt-2">
            <div className="w-8 h-8 sm:w-10 sm:h-10 rounded-full bg-amber-200 flex items-center justify-center flex-shrink-0 border-2 border-amber-900/20">
              <Info className="w-4 h-4 sm:w-6 sm:h-6 text-amber-800" />
            </div>
            <div className="space-y-0.5 sm:space-y-1">
              <p className="text-[9px] sm:text-[10px] font-black text-amber-700 uppercase tracking-widest">Ancient Wisdom</p>
              <p className="text-xs sm:text-sm text-amber-900 font-bold leading-relaxed">
                {question.explanation}
              </p>
            </div>
          </div>
        </motion.div>
      )}
    </motion.div>
  );
}
