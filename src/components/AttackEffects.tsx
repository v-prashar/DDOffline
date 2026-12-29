import React from 'react';
import { motion } from 'motion/react';
import { CombatAnimation } from '../types';

export interface Point {
  x: number;
  y: number;
}

interface AttackEffectsProps {
  animation: CombatAnimation;
  start: Point;
  end: Point;
  stageWidth: number;
  stageHeight: number;
}

function buildLightningPath(start: Point, end: Point, seed: number, segments = 8, jitter = 26): string {
  const dx = end.x - start.x;
  const dy = end.y - start.y;
  const len = Math.hypot(dx, dy) || 1;
  // Perpendicular unit vector
  const px = -dy / len;
  const py = dx / len;

  const pts: Point[] = [start];
  for (let i = 1; i < segments; i++) {
    const t = i / segments;
    const wave = Math.sin(i * 2.7 + seed) * 0.65 + Math.cos(i * 4.3 + seed * 1.7) * 0.35;
    const offset = wave * jitter * (1 - Math.abs(t - 0.5) * 0.5);
    pts.push({
      x: start.x + dx * t + px * offset,
      y: start.y + dy * t + py * offset,
    });
  }
  pts.push(end);
  return pts.map((p, idx) => `${idx === 0 ? 'M' : 'L'} ${p.x.toFixed(1)} ${p.y.toFixed(1)}`).join(' ');
}

function buildLightningBranch(start: Point, end: Point, frac: number, dir: number, branchLen = 46): string {
  const dx = end.x - start.x;
  const dy = end.y - start.y;
  const len = Math.hypot(dx, dy) || 1;
  const ux = dx / len;
  const uy = dy / len;
  const px = -uy * dir;
  const py = ux * dir;

  const bx = start.x + dx * frac;
  const by = start.y + dy * frac;
  const mx = bx + (ux * 0.55 + px * 0.75) * (branchLen * 0.55);
  const my = by + (uy * 0.55 + py * 0.75) * (branchLen * 0.55);
  const ex = bx + (ux * 0.7 + px * 0.9) * branchLen;
  const ey = by + (uy * 0.7 + py * 0.9) * branchLen;

  return `M ${bx.toFixed(1)} ${by.toFixed(1)} L ${mx.toFixed(1)} ${my.toFixed(1)} L ${ex.toFixed(1)} ${ey.toFixed(1)}`;
}

export function AttackEffects({ animation, start, end, stageWidth, stageHeight }: AttackEffectsProps) {
  const dx = end.x - start.x;
  const dy = end.y - start.y;
  const angleDeg = (Math.atan2(dy, dx) * 180) / Math.PI;
  const isCompact = stageWidth < 540;

  // For blocked dragon fireballs, impact slightly in front of the hero at the arcane shield edge
  const effectiveEnd: Point =
    animation.type === 'dragon' && animation.blocked
      ? {
          x: start.x + dx * 0.84,
          y: start.y + dy * 0.84,
        }
      : end;

  return (
    <div className="absolute inset-0 pointer-events-none z-30 overflow-hidden" aria-hidden="true">
      {animation.type === 'wizard' && (
        <WizardLightningVFX
          start={start}
          end={end}
          stageWidth={stageWidth}
          stageHeight={stageHeight}
          damage={animation.damage}
          isCompact={isCompact}
        />
      )}

      {animation.type === 'archer' && (
        <ArcherArrowVFX
          start={start}
          end={end}
          angleDeg={angleDeg}
          damage={animation.damage}
          isCompact={isCompact}
        />
      )}

      {animation.type === 'knight' && (
        <KnightSlashVFX
          start={start}
          end={end}
          angleDeg={angleDeg}
          damage={animation.damage}
          isCompact={isCompact}
        />
      )}

      {animation.type === 'dragon' && (
        <DragonFireballVFX
          start={start}
          end={effectiveEnd}
          heroCenter={end}
          angleDeg={angleDeg}
          damage={animation.damage}
          blocked={!!animation.blocked}
          isCompact={isCompact}
        />
      )}
    </div>
  );
}

function FloatingCombatText({
  x,
  y,
  label,
  delay,
  colorClass,
}: {
  x: number;
  y: number;
  label: string;
  delay: number;
  colorClass: string;
}) {
  return (
    <motion.div
      initial={{ opacity: 0, scale: 0.4, x, y }}
      animate={{
        opacity: [0, 1, 1, 0],
        scale: [0.4, 1.25, 1.05, 0.95],
        y: [y, y - 34, y - 50, y - 68],
      }}
      transition={{ duration: 0.78, delay, times: [0, 0.2, 0.75, 1], ease: 'easeOut' }}
      className="absolute top-0 left-0 -translate-x-1/2 -translate-y-1/2 pointer-events-none"
    >
      <span
        className={`inline-block font-black italic uppercase tracking-tight text-2xl sm:text-4xl drop-shadow-[0_3px_0_rgba(15,23,42,0.95)] whitespace-nowrap ${colorClass}`}
        style={{ WebkitTextStroke: '1.5px rgba(15, 23, 42, 0.9)' }}
      >
        {label}
      </span>
    </motion.div>
  );
}

function WizardLightningVFX({
  start,
  end,
  stageWidth,
  stageHeight,
  damage,
  isCompact,
}: {
  start: Point;
  end: Point;
  stageWidth: number;
  stageHeight: number;
  damage: number;
  isCompact: boolean;
}) {
  const jitter = isCompact ? 18 : 28;
  const mainBolt1 = buildLightningPath(start, end, 1.1, 9, jitter);
  const mainBolt2 = buildLightningPath(start, end, 3.8, 9, jitter * 0.85);
  const branch1 = buildLightningBranch(start, end, 0.36, 1, isCompact ? 34 : 54);
  const branch2 = buildLightningBranch(start, end, 0.66, -1, isCompact ? 30 : 48);

  return (
    <>
      {/* Staff charge orb flash */}
      <motion.div
        initial={{ opacity: 0, scale: 0.2 }}
        animate={{ opacity: [0, 1, 0.9, 0], scale: [0.2, 1.5, 1.1, 0.3] }}
        transition={{ duration: 0.55, times: [0, 0.3, 0.7, 1] }}
        style={{ left: start.x, top: start.y }}
        className="absolute -translate-x-1/2 -translate-y-1/2 w-16 h-16 sm:w-24 sm:h-24 rounded-full bg-cyan-300/80 blur-md"
      />

      {/* Electric Bolt SVG overlay */}
      <svg
        width={stageWidth}
        height={stageHeight}
        viewBox={`0 0 ${stageWidth} ${stageHeight}`}
        className="absolute inset-0 w-full h-full overflow-visible"
      >
        <defs>
          <filter id="lightning-glow" x="-30%" y="-30%" width="160%" height="160%">
            <feGaussianBlur stdDeviation="5" result="blur" />
            <feMerge>
              <feMergeNode in="blur" />
              <feMergeNode in="SourceGraphic" />
            </feMerge>
          </filter>
        </defs>

        {/* Outer cyan glow bolt */}
        <motion.path
          d={mainBolt1}
          fill="none"
          stroke="#22d3ee"
          strokeWidth={isCompact ? 11 : 15}
          strokeLinecap="round"
          strokeLinejoin="round"
          filter="url(#lightning-glow)"
          initial={{ pathLength: 0, opacity: 0 }}
          animate={{ pathLength: [0, 1, 1], opacity: [0, 1, 0.4, 1, 0] }}
          transition={{ duration: 0.68, delay: 0.18, times: [0, 0.22, 0.48, 0.72, 1] }}
        />

        {/* Secondary crackling bolt */}
        <motion.path
          d={mainBolt2}
          fill="none"
          stroke="#fde047"
          strokeWidth={isCompact ? 4 : 6}
          strokeLinecap="round"
          strokeLinejoin="round"
          initial={{ pathLength: 0, opacity: 0 }}
          animate={{ pathLength: [0, 1, 1], opacity: [0, 0.95, 0.2, 0.9, 0] }}
          transition={{ duration: 0.62, delay: 0.22, times: [0, 0.25, 0.5, 0.75, 1] }}
        />

        {/* Bright white-hot core */}
        <motion.path
          d={mainBolt1}
          fill="none"
          stroke="#ffffff"
          strokeWidth={isCompact ? 3.5 : 5}
          strokeLinecap="round"
          strokeLinejoin="round"
          initial={{ pathLength: 0, opacity: 0 }}
          animate={{ pathLength: [0, 1, 1], opacity: [0, 1, 0.5, 1, 0] }}
          transition={{ duration: 0.65, delay: 0.18, times: [0, 0.22, 0.5, 0.74, 1] }}
        />

        {/* Electric fork branches */}
        <motion.path
          d={branch1}
          fill="none"
          stroke="#67e8f9"
          strokeWidth={isCompact ? 2.5 : 3.5}
          strokeLinecap="round"
          strokeLinejoin="round"
          initial={{ pathLength: 0, opacity: 0 }}
          animate={{ pathLength: [0, 1], opacity: [0, 1, 0] }}
          transition={{ duration: 0.42, delay: 0.28 }}
        />
        <motion.path
          d={branch2}
          fill="none"
          stroke="#fef08a"
          strokeWidth={isCompact ? 2.5 : 3.5}
          strokeLinecap="round"
          strokeLinejoin="round"
          initial={{ pathLength: 0, opacity: 0 }}
          animate={{ pathLength: [0, 1], opacity: [0, 1, 0] }}
          transition={{ duration: 0.42, delay: 0.34 }}
        />
      </svg>

      {/* Electric impact shockwave on dragon */}
      <motion.div
        initial={{ opacity: 0, scale: 0.2 }}
        animate={{ opacity: [0, 1, 0], scale: [0.2, 1.5, 2.2] }}
        transition={{ duration: 0.52, delay: 0.32 }}
        style={{ left: end.x, top: end.y }}
        className="absolute -translate-x-1/2 -translate-y-1/2 w-24 h-24 sm:w-36 sm:h-36 rounded-full border-4 border-cyan-300 bg-yellow-200/40 shadow-[0_0_40px_rgba(34,211,238,0.9)]"
      />

      {/* Electric spark particles */}
      {[0, 45, 90, 135, 180, 225, 270, 315].map((deg) => {
        const rad = (deg * Math.PI) / 180;
        const dist = isCompact ? 54 : 84;
        return (
          <motion.div
            key={deg}
            initial={{ opacity: 0, x: end.x, y: end.y, scale: 0.5 }}
            animate={{
              opacity: [0, 1, 0],
              x: end.x + Math.cos(rad) * dist,
              y: end.y + Math.sin(rad) * dist,
              scale: [0.6, 1.2, 0.2],
            }}
            transition={{ duration: 0.48, delay: 0.34, ease: 'easeOut' }}
            className="absolute top-0 left-0 -translate-x-1/2 -translate-y-1/2 w-3 h-3 sm:w-4 sm:h-4 rotate-45 bg-yellow-300 border border-cyan-500 shadow-[0_0_12px_#22d3ee]"
          />
        );
      })}

      <FloatingCombatText
        x={end.x}
        y={end.y - (isCompact ? 24 : 38)}
        label={`-${damage}!`}
        delay={0.36}
        colorClass="text-yellow-300"
      />
    </>
  );
}

function ArcherArrowVFX({
  start,
  end,
  angleDeg,
  damage,
  isCompact,
}: {
  start: Point;
  end: Point;
  angleDeg: number;
  damage: number;
  isCompact: boolean;
}) {
  const midX = (start.x + end.x) / 2;
  const midY = (start.y + end.y) / 2 - (isCompact ? 28 : 44);

  return (
    <>
      {/* Bow release wind ring */}
      <motion.div
        initial={{ opacity: 0, scale: 0.3 }}
        animate={{ opacity: [0, 0.9, 0], scale: [0.3, 1.25, 1.6] }}
        transition={{ duration: 0.32, delay: 0.29 }}
        style={{ left: start.x, top: start.y }}
        className="absolute -translate-x-1/2 -translate-y-1/2 w-12 h-12 sm:w-16 sm:h-16 rounded-full border-4 border-emerald-300/90"
      />

      {/* Flying Arrow Projectile */}
      <motion.div
        initial={{ x: start.x, y: start.y, opacity: 0, scale: 0.85 }}
        animate={{
          x: [start.x, midX, end.x],
          y: [start.y, midY, end.y],
          opacity: [0, 1, 1, 0],
          scale: [0.85, 1.1, 1.05, 0.7],
        }}
        transition={{ duration: 0.38, delay: 0.3, times: [0, 0.45, 0.9, 1], ease: 'easeIn' }}
        className="absolute top-0 left-0 -translate-x-1/2 -translate-y-1/2"
      >
        <div style={{ transform: `rotate(${angleDeg}deg)` }} className="relative flex items-center">
          {/* Speedline slipstream */}
          <div className="absolute -left-16 sm:-left-24 top-1/2 -translate-y-1/2 w-16 sm:w-24 h-2.5 bg-gradient-to-r from-transparent via-emerald-300/70 to-amber-200/90 rounded-full blur-[2px]" />
          <svg
            width={isCompact ? 76 : 108}
            height={isCompact ? 26 : 36}
            viewBox="0 0 108 36"
            className="drop-shadow-[0_4px_10px_rgba(16,185,129,0.75)]"
          >
            {/* Feathered Fletching */}
            <path d="M6 18 L22 7 L31 14 L18 18 Z" fill="#10b981" stroke="#064e3b" strokeWidth="2.5" strokeLinejoin="round" />
            <path d="M6 18 L22 29 L31 22 L18 18 Z" fill="#34d399" stroke="#064e3b" strokeWidth="2.5" strokeLinejoin="round" />
            {/* Wooden Shaft */}
            <rect x="16" y="15" width="66" height="6" rx="3" fill="#d97706" stroke="#78350f" strokeWidth="2.5" />
            {/* Golden Tip Collar */}
            <rect x="74" y="14" width="8" height="8" rx="1.5" fill="#fbbf24" stroke="#78350f" strokeWidth="2" />
            {/* Steel Arrowhead */}
            <path d="M80 8 L105 18 L80 28 L86 18 Z" fill="#f8fafc" stroke="#1e293b" strokeWidth="2.8" strokeLinejoin="round" />
            <path d="M85 13 L100 18 L86 19 Z" fill="#e2e8f0" />
          </svg>
        </div>
      </motion.div>

      {/* Impact Starburst on Dragon */}
      <motion.div
        initial={{ opacity: 0, scale: 0.2, rotate: 0 }}
        animate={{ opacity: [0, 1, 0], scale: [0.2, 1.35, 1.9], rotate: 35 }}
        transition={{ duration: 0.45, delay: 0.62 }}
        style={{ left: end.x, top: end.y }}
        className="absolute -translate-x-1/2 -translate-y-1/2"
      >
        <svg width={isCompact ? 90 : 130} height={isCompact ? 90 : 130} viewBox="0 0 120 120">
          <path
            d="M60 6 L72 42 L110 34 L82 60 L110 86 L72 78 L60 114 L48 78 L10 86 L38 60 L10 34 L48 42 Z"
            fill="#fef08a"
            stroke="#059669"
            strokeWidth="4"
            strokeLinejoin="round"
          />
          <circle cx="60" cy="60" r="16" fill="#ffffff" />
        </svg>
      </motion.div>

      {/* Spark particles */}
      {[20, 80, 140, 200, 260, 320].map((deg) => {
        const rad = (deg * Math.PI) / 180;
        const dist = isCompact ? 48 : 74;
        return (
          <motion.div
            key={deg}
            initial={{ opacity: 0, x: end.x, y: end.y, scale: 0.4 }}
            animate={{
              opacity: [0, 1, 0],
              x: end.x + Math.cos(rad) * dist,
              y: end.y + Math.sin(rad) * dist,
              scale: [0.6, 1.1, 0.2],
            }}
            transition={{ duration: 0.42, delay: 0.62, ease: 'easeOut' }}
            className="absolute top-0 left-0 -translate-x-1/2 -translate-y-1/2 w-2.5 h-2.5 sm:w-3.5 sm:h-3.5 rounded-full bg-emerald-300 border-2 border-amber-400"
          />
        );
      })}

      <FloatingCombatText
        x={end.x}
        y={end.y - (isCompact ? 24 : 38)}
        label={`-${damage}!`}
        delay={0.64}
        colorClass="text-emerald-300"
      />
    </>
  );
}

function KnightSlashVFX({
  start,
  end,
  angleDeg,
  damage,
  isCompact,
}: {
  start: Point;
  end: Point;
  angleDeg: number;
  damage: number;
  isCompact: boolean;
}) {
  return (
    <>
      {/* Flying Crescent Sword Slash Wave - fires right when Knight returns to 0deg (0.48s) */}
      <motion.div
        initial={{ x: start.x, y: start.y, opacity: 0, scale: 0.45 }}
        animate={{
          x: [start.x, end.x],
          y: [start.y, end.y],
          opacity: [0, 1, 1, 0],
          scale: [0.45, 1.15, 1.35, 1.5],
        }}
        transition={{ duration: 0.4, delay: 0.48, times: [0, 0.2, 0.85, 1], ease: [0.22, 1, 0.36, 1] }}
        className="absolute top-0 left-0 -translate-x-1/2 -translate-y-1/2"
      >
        <div style={{ transform: `rotate(${angleDeg}deg)` }} className="relative">
          <svg
            width={isCompact ? 86 : 126}
            height={isCompact ? 116 : 168}
            viewBox="0 0 120 160"
            className="drop-shadow-[0_0_22px_rgba(56,189,248,0.95)]"
          >
            {/* Outer golden-blue energy crescent */}
            <path
              d="M28 8 C96 28, 114 68, 114 80 C114 92, 96 132, 28 152 C68 122, 78 96, 78 80 C78 64, 68 38, 28 8 Z"
              fill="#38bdf8"
              stroke="#1e3a8a"
              strokeWidth="4"
              strokeLinejoin="round"
            />
            {/* Bright steel-white cutting edge */}
            <path
              d="M46 18 C96 36, 108 68, 108 80 C108 92, 96 124, 46 142 C78 116, 86 95, 86 80 C86 65, 78 44, 46 18 Z"
              fill="#f8fafc"
            />
            {/* Trailing motion arcs */}
            <path d="M12 42 C30 56, 36 68, 36 80 C36 92, 30 104, 12 118" fill="none" stroke="#fde047" strokeWidth="5" strokeLinecap="round" opacity="0.9" />
          </svg>
        </div>
      </motion.div>

      {/* Cross-Slash Impact Cut on Dragon */}
      <motion.div
        initial={{ opacity: 0, scale: 0.3 }}
        animate={{ opacity: [0, 1, 1, 0], scale: [0.3, 1.25, 1.4, 1.6] }}
        transition={{ duration: 0.48, delay: 0.82, times: [0, 0.25, 0.7, 1] }}
        style={{ left: end.x, top: end.y }}
        className="absolute -translate-x-1/2 -translate-y-1/2"
      >
        <svg width={isCompact ? 110 : 160} height={isCompact ? 110 : 160} viewBox="0 0 140 140" className="drop-shadow-[0_0_18px_rgba(250,204,21,0.95)]">
          <path d="M18 118 L70 62 L122 22 L78 74 Z" fill="#ffffff" stroke="#f59e0b" strokeWidth="3.5" strokeLinejoin="round" />
          <path d="M26 24 L74 68 L116 116 L66 76 Z" fill="#e0f2fe" stroke="#0284c7" strokeWidth="3" strokeLinejoin="round" />
        </svg>
      </motion.div>

      {/* Steel-gold sparks */}
      {[15, 75, 135, 195, 255, 315].map((deg) => {
        const rad = (deg * Math.PI) / 180;
        const dist = isCompact ? 56 : 86;
        return (
          <motion.div
            key={deg}
            initial={{ opacity: 0, x: end.x, y: end.y, scale: 0.5 }}
            animate={{
              opacity: [0, 1, 0],
              x: end.x + Math.cos(rad) * dist,
              y: end.y + Math.sin(rad) * dist,
              scale: [0.7, 1.2, 0.2],
            }}
            transition={{ duration: 0.44, delay: 0.84, ease: 'easeOut' }}
            className="absolute top-0 left-0 -translate-x-1/2 -translate-y-1/2 w-3 h-3 sm:w-4 sm:h-4 rotate-45 bg-amber-300 border-2 border-sky-400"
          />
        );
      })}

      <FloatingCombatText
        x={end.x}
        y={end.y - (isCompact ? 26 : 42)}
        label={`-${damage}!`}
        delay={0.85}
        colorClass="text-sky-200"
      />
    </>
  );
}

function DragonFireballVFX({
  start,
  end,
  heroCenter,
  angleDeg,
  damage,
  blocked,
  isCompact,
}: {
  start: Point;
  end: Point;
  heroCenter: Point;
  angleDeg: number;
  damage: number;
  blocked: boolean;
  isCompact: boolean;
}) {
  return (
    <>
      {/* Dragon Mouth Flame Charge */}
      <motion.div
        initial={{ opacity: 0, scale: 0.2 }}
        animate={{ opacity: [0, 1, 0.85, 0], scale: [0.2, 1.4, 1.2, 0.3] }}
        transition={{ duration: 0.45, times: [0, 0.45, 0.75, 1] }}
        style={{ left: start.x, top: start.y }}
        className="absolute -translate-x-1/2 -translate-y-1/2 w-16 h-16 sm:w-24 sm:h-24 rounded-full bg-orange-400/90 blur-md"
      />

      {/* Blazing Fireball Projectile */}
      <motion.div
        initial={{ x: start.x, y: start.y, opacity: 0, scale: 0.5 }}
        animate={{
          x: [start.x, end.x],
          y: [start.y, end.y],
          opacity: [0, 1, 1, 0],
          scale: [0.55, 1.1, 1.25, 0.7],
        }}
        transition={{ duration: 0.46, delay: 0.28, times: [0, 0.18, 0.88, 1], ease: 'easeIn' }}
        className="absolute top-0 left-0 -translate-x-1/2 -translate-y-1/2"
      >
        <div style={{ transform: `rotate(${angleDeg}deg)` }} className="relative flex items-center">
          {/* Flame tail glow */}
          <div className="absolute -left-16 sm:-left-24 top-1/2 -translate-y-1/2 w-20 sm:w-28 h-8 sm:h-11 bg-gradient-to-r from-transparent via-red-500/75 to-orange-400/90 rounded-full blur-sm" />
          <svg
            width={isCompact ? 88 : 124}
            height={isCompact ? 56 : 78}
            viewBox="0 0 124 78"
            className="drop-shadow-[0_0_24px_rgba(249,115,22,0.95)]"
          >
            {/* Outer Red-Orange Flame Envelope */}
            <path
              d="M6 39 C26 24, 42 12, 74 11 C98 10, 118 22, 118 39 C118 56, 98 68, 74 67 C42 66, 26 54, 6 39 Z"
              fill="#ef4444"
              stroke="#7f1d1d"
              strokeWidth="3.5"
              strokeLinejoin="round"
            />
            {/* Mid Orange Flame */}
            <path
              d="M26 39 C44 26, 58 19, 82 19 C100 19, 112 28, 112 39 C112 50, 100 59, 82 59 C58 59, 44 52, 26 39 Z"
              fill="#f97316"
            />
            {/* Hot Yellow Core */}
            <ellipse cx="88" cy="39" rx="20" ry="14" fill="#fde047" />
            <ellipse cx="94" cy="39" rx="10" ry="7" fill="#ffffff" />
          </svg>
        </div>
      </motion.div>

      {blocked ? (
        <>
          {/* Arcane Protection Shield Dome around Hero */}
          <motion.div
            initial={{ opacity: 0, scale: 0.5 }}
            animate={{ opacity: [0, 1, 1, 0], scale: [0.5, 1.08, 1.02, 1.18] }}
            transition={{ duration: 0.72, delay: 0.45, times: [0, 0.25, 0.75, 1] }}
            style={{ left: heroCenter.x, top: heroCenter.y }}
            className="absolute -translate-x-1/2 -translate-y-1/2 w-36 h-36 sm:w-52 sm:h-52 md:w-60 md:h-60 rounded-full border-4 border-cyan-300 bg-cyan-400/20 shadow-[0_0_45px_rgba(34,211,238,0.85),inset_0_0_30px_rgba(255,255,255,0.5)]"
          />

          {/* Deflection Sparks */}
          {[-70, -35, 0, 35, 70].map((deg) => {
            const rad = ((angleDeg + 180 + deg) * Math.PI) / 180;
            const dist = isCompact ? 50 : 76;
            return (
              <motion.div
                key={deg}
                initial={{ opacity: 0, x: end.x, y: end.y, scale: 0.5 }}
                animate={{
                  opacity: [0, 1, 0],
                  x: end.x + Math.cos(rad) * dist,
                  y: end.y + Math.sin(rad) * dist,
                  scale: [0.7, 1.2, 0.2],
                }}
                transition={{ duration: 0.45, delay: 0.68, ease: 'easeOut' }}
                className="absolute top-0 left-0 -translate-x-1/2 -translate-y-1/2 w-3 h-3 sm:w-4 sm:h-4 rounded-full bg-cyan-200 border-2 border-amber-300 shadow-[0_0_10px_#22d3ee]"
              />
            );
          })}

          <FloatingCombatText
            x={heroCenter.x}
            y={heroCenter.y - (isCompact ? 46 : 70)}
            label="BLOCKED!"
            delay={0.68}
            colorClass="text-cyan-300"
          />
        </>
      ) : (
        <>
          {/* Fiery Explosion Burst on Hero */}
          <motion.div
            initial={{ opacity: 0, scale: 0.25 }}
            animate={{ opacity: [0, 1, 0.9, 0], scale: [0.25, 1.35, 1.6, 1.85] }}
            transition={{ duration: 0.55, delay: 0.68, times: [0, 0.25, 0.65, 1] }}
            style={{
              left: heroCenter.x,
              top: heroCenter.y,
              background: 'radial-gradient(circle, #fef08a 0%, #f97316 48%, rgba(220,38,38,0.85) 100%)',
            }}
            className="absolute -translate-x-1/2 -translate-y-1/2 w-32 h-32 sm:w-48 sm:h-48 rounded-full border-4 border-amber-200 shadow-[0_0_50px_rgba(239,68,68,0.95)]"
          />

          {/* Ember Burst Particles */}
          {[0, 45, 90, 135, 180, 225, 270, 315].map((deg) => {
            const rad = (deg * Math.PI) / 180;
            const dist = isCompact ? 54 : 84;
            return (
              <motion.div
                key={deg}
                initial={{ opacity: 0, x: heroCenter.x, y: heroCenter.y, scale: 0.5 }}
                animate={{
                  opacity: [0, 1, 0],
                  x: heroCenter.x + Math.cos(rad) * dist,
                  y: heroCenter.y + Math.sin(rad) * dist,
                  scale: [0.8, 1.2, 0.2],
                }}
                transition={{ duration: 0.5, delay: 0.7, ease: 'easeOut' }}
                className="absolute top-0 left-0 -translate-x-1/2 -translate-y-1/2 w-3 h-3 sm:w-4 sm:h-4 rounded-full bg-orange-400 border-2 border-yellow-200"
              />
            );
          })}

          <FloatingCombatText
            x={heroCenter.x}
            y={heroCenter.y - (isCompact ? 46 : 70)}
            label={`-${damage}!`}
            delay={0.7}
            colorClass="text-red-400"
          />
        </>
      )}
    </>
  );
}
