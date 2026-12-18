import { useMemo, useState } from 'react';
import {
  AlertTriangle,
  CalendarClock,
  CheckCircle2,
  Clock,
  TreePine,
} from 'lucide-react';
import type { DailyForestTree, FocusSessionRecord } from '@/types';
import { cn, getLocalClientDate } from '@/utils';

export interface TreePartCounts {
  stems_count: number;
  branches_count: number;
  leaves_count: number;
  fruits_count: number;
  withered_count: number;
}

export function bundledRewardLabel(durationMinutes: number): string {
  const d = Math.max(1, Math.round(durationMinutes));
  if (d <= 5) return `${d}m • +1 Leaf`;
  if (d <= 25) return `${d}m • +1 Stem`;
  if (d <= 45) return `${d}m • +Branch & Stem`;
  if (d <= 60) return `${d}m • +Fruit & Base Tree`;
  return `${d}m • +Stem, Branch, Leaf & Fruit`;
}

export function applySessionToParts(
  current: TreePartCounts,
  durationMinutes: number,
  isClean: boolean,
): TreePartCounts {
  if (!isClean) {
    return {
      ...current,
      withered_count: current.withered_count + 1,
    };
  }
  const d = Math.max(1, Math.round(durationMinutes));
  let stems = current.stems_count;
  let branches = current.branches_count;
  let leaves = current.leaves_count;
  let fruits = current.fruits_count;

  if (d <= 5) {
    leaves += 1;
  } else if (d <= 25) {
    stems += 1;
  } else if (d <= 45) {
    branches += 1;
    if (stems === 0) stems = 1;
  } else if (d <= 60) {
    fruits += 1;
    if (stems === 0) stems = 1;
    if (branches === 0) branches = 1;
    if (leaves === 0) leaves = 1;
  } else {
    stems += 1;
    branches += 1;
    leaves += 1;
    fruits += 1;
  }

  return {
    stems_count: stems,
    branches_count: branches,
    leaves_count: leaves,
    fruits_count: fruits,
    withered_count: current.withered_count,
  };
}

export function resolveDayTreeParts(tree: DailyForestTree): TreePartCounts {
  const stems = Number(tree.stems_count ?? 0);
  const branches = Number(tree.branches_count ?? 0);
  const leaves = Number(tree.leaves_count ?? 0);
  const fruits = Number(tree.fruits_count ?? 0);
  const withered = Number(tree.withered_sessions ?? 0);

  if (stems > 0 || branches > 0 || leaves > 0 || fruits > 0) {
    return {
      stems_count: stems,
      branches_count: branches,
      leaves_count: leaves,
      fruits_count: fruits,
      withered_count: withered,
    };
  }
  if (tree.stage < 0 || tree.status === 'withered') {
    return {
      stems_count: 0,
      branches_count: 0,
      leaves_count: 0,
      fruits_count: 0,
      withered_count: Math.max(1, withered),
    };
  }
  const m = Number(tree.total_minutes ?? 0);
  if (m >= 60) return { stems_count: 1, branches_count: 1, leaves_count: 1, fruits_count: 1, withered_count: withered };
  if (m >= 26) return { stems_count: 1, branches_count: 1, leaves_count: 0, fruits_count: 0, withered_count: withered };
  if (m >= 6) return { stems_count: 1, branches_count: 0, leaves_count: 0, fruits_count: 0, withered_count: withered };
  if (m >= 1) return { stems_count: 0, branches_count: 0, leaves_count: 1, fruits_count: 0, withered_count: withered };
  return { stems_count: 0, branches_count: 0, leaves_count: 0, fruits_count: 0, withered_count: withered };
}

export function stageForDailyMinutes(
  minutes: number,
  cleanSessions = minutes > 0 ? 1 : 0,
  witheredSessions = 0,
): { stage: number; label: string; status: 'grown' | 'withered' | 'empty' } {
  if (cleanSessions <= 0 && witheredSessions > 0) {
    return { stage: -1, label: 'Withered', status: 'withered' };
  }
  if (minutes >= 60) {
    return { stage: 5, label: 'Full Tree with Fruits', status: 'grown' };
  }
  if (minutes >= 45) {
    return { stage: 4, label: 'Branches', status: 'grown' };
  }
  if (minutes >= 25) {
    return { stage: 3, label: 'Leaves on Stem', status: 'grown' };
  }
  if (minutes >= 10) {
    return { stage: 2, label: 'Stem', status: 'grown' };
  }
  if (minutes >= 1) {
    return { stage: 1, label: 'Leaf Sprout', status: 'grown' };
  }
  return { stage: 0, label: 'Ready to Sprout', status: 'empty' };
}

export function groupDailyForestTrees(
  sessions: FocusSessionRecord[],
  serverDailyForest?: DailyForestTree[],
  todayStr: string = getLocalClientDate(),
): {
  todayTree: DailyForestTree;
  pastTrees: DailyForestTree[];
} {
  const byDate = new Map<string, DailyForestTree>();

  if (Array.isArray(serverDailyForest)) {
    for (const item of serverDailyForest) {
      if (!item.date || item.date > todayStr) continue;
      byDate.set(item.date, item);
    }
  }

  const orderedLocal = sessions
    .filter((s) => !(s.session_type || '').toLowerCase().includes('break'))
    .slice()
    .sort((a, b) => {
      const ta = String(a.completed_at || a.started_at || a.created_at || '');
      const tb = String(b.completed_at || b.started_at || b.created_at || '');
      return ta.localeCompare(tb) || Number(a.id) - Number(b.id);
    });

  const localMap = new Map<
    string,
    { totalMinutes: number; cleanSessions: number; parts: TreePartCounts }
  >();

  for (const s of orderedLocal) {
    const rawDate =
      s.client_date ||
      (s.completed_at || s.started_at || s.created_at || '').slice(0, 10);
    if (!rawDate || !/^\d{4}-\d{2}-\d{2}$/.test(rawDate) || rawDate > todayStr) continue;

    const cur = localMap.get(rawDate) ?? {
      totalMinutes: 0,
      cleanSessions: 0,
      parts: {
        stems_count: 0,
        branches_count: 0,
        leaves_count: 0,
        fruits_count: 0,
        withered_count: 0,
      },
    };
    const isClean = s.status === 'completed';
    cur.totalMinutes += isClean ? Number(s.duration_minutes || 0) : 0;
    cur.cleanSessions += isClean ? 1 : 0;
    cur.parts = applySessionToParts(cur.parts, Number(s.duration_minutes || 1), isClean);
    localMap.set(rawDate, cur);
  }

  for (const [dt, loc] of localMap.entries()) {
    const prev = byDate.get(dt);
    const bestMins = Math.max(Number(prev?.total_minutes ?? 0), loc.totalMinutes);
    const bestClean = Math.max(Number(prev?.clean_sessions ?? 0), loc.cleanSessions);
    const bestWithered = Math.max(Number(prev?.withered_sessions ?? 0), loc.parts.withered_count);
    const bestStems = Math.max(Number(prev?.stems_count ?? 0), loc.parts.stems_count);
    const bestBranches = Math.max(Number(prev?.branches_count ?? 0), loc.parts.branches_count);
    const bestLeaves = Math.max(Number(prev?.leaves_count ?? 0), loc.parts.leaves_count);
    const bestFruits = Math.max(Number(prev?.fruits_count ?? 0), loc.parts.fruits_count);
    const resolved = stageForDailyMinutes(bestMins, bestClean, bestWithered);

    byDate.set(dt, {
      date: dt,
      total_minutes: bestMins,
      stage: resolved.stage,
      stage_label: resolved.label,
      status: resolved.status,
      clean_sessions: bestClean,
      withered_sessions: bestWithered,
      stems_count: bestStems,
      branches_count: bestBranches,
      leaves_count: bestLeaves,
      fruits_count: bestFruits,
    });
  }

  const todayTree = byDate.get(todayStr) ?? {
    date: todayStr,
    total_minutes: 0,
    stage: 0,
    stage_label: 'Ready to Sprout',
    status: 'empty',
    clean_sessions: 0,
    withered_sessions: 0,
    stems_count: 0,
    branches_count: 0,
    leaves_count: 0,
    fruits_count: 0,
  };

  const pastTrees: DailyForestTree[] = Array.from(byDate.entries())
    .filter(
      ([dt, v]) =>
        dt < todayStr &&
        (v.total_minutes > 0 || v.clean_sessions > 0 || v.withered_sessions > 0),
    )
    .sort(([a], [b]) => a.localeCompare(b))
    .map(([, v]) => v);

  return { todayTree, pastTrees };
}

export function formatForestDayLabel(rawDate: string): string {
  if (!rawDate) return '—';
  const dt = new Date(`${rawDate}T00:00:00`);
  if (Number.isNaN(dt.getTime())) return rawDate;
  return dt.toLocaleDateString(undefined, {
    month: 'short',
    day: 'numeric',
    year: 'numeric',
  });
}

function renderVectorLeaf(
  ox: number,
  oy: number,
  dir: number,
  len: number,
  color: string,
  key?: string | number,
) {
  const cx1 = ox + dir * len * 0.65;
  const cy1 = oy - len * 0.65;
  const tx = ox + dir * len;
  const ty = oy - len * 0.2;
  const cx2 = ox + dir * len * 0.55;
  const cy2 = oy + len * 0.25;
  return (
    <path
      key={key}
      d={`M ${ox} ${oy} Q ${cx1} ${cy1} ${tx} ${ty} Q ${cx2} ${cy2} ${ox} ${oy} Z`}
      fill={color}
    />
  );
}

export function renderAdditiveVectorTreeAtOrigin(
  bx: number,
  by: number,
  s: number,
  parts: TreePartCounts,
  isWitheredOnly = false,
) {
  const stems_count = Number(parts.stems_count ?? 0) || 0;
  const branches_count = Number(parts.branches_count ?? 0) || 0;
  const leaves_count = Number(parts.leaves_count ?? 0) || 0;
  const fruits_count = Number(parts.fruits_count ?? 0) || 0;
  const withered_count = Number(parts.withered_count ?? 0) || 0;
  console.info(
    `[WEB_TREE_SYNC] date=${new Date().toLocaleDateString('en-CA')} stems=${stems_count} branches=${branches_count} leaves=${leaves_count} fruits=${fruits_count}`
  );
  const hasHealthyParts =
    stems_count > 0 || branches_count > 0 || leaves_count > 0 || fruits_count > 0;
  const renderWitheredTree = isWitheredOnly || (!hasHealthyParts && withered_count > 0);

  if (renderWitheredTree) {
    const h = s * 0.92;
    return (
      <g>
        <ellipse cx={bx} cy={by} rx={s * 0.44} ry={s * 0.12} fill="rgba(0,0,0,0.22)" />
        <ellipse cx={bx} cy={by - s * 0.03} rx={s * 0.36} ry={s * 0.1} fill="#574434" />
        <line
          x1={bx}
          y1={by - s * 0.04}
          x2={bx}
          y2={by - h * 0.8}
          stroke="#78350F"
          strokeWidth={Math.max(3, s * 0.15)}
          strokeLinecap="round"
        />
        <line
          x1={bx}
          y1={by - h * 0.42}
          x2={bx - s * 0.3}
          y2={by - h * 0.64}
          stroke="#92400E"
          strokeWidth={Math.max(2, s * 0.09)}
          strokeLinecap="round"
        />
        <line
          x1={bx}
          y1={by - h * 0.56}
          x2={bx + s * 0.32}
          y2={by - h * 0.76}
          stroke="#92400E"
          strokeWidth={Math.max(2, s * 0.09)}
          strokeLinecap="round"
        />
        {renderVectorLeaf(bx - s * 0.24, by - h * 0.58, -1, s * 0.18, '#B45309')}
        {renderVectorLeaf(bx + s * 0.26, by - h * 0.7, 1, s * 0.18, '#92400E')}
      </g>
    );
  }

  if (!hasHealthyParts) {
    return (
      <g>
        <ellipse cx={bx} cy={by} rx={s * 0.44} ry={s * 0.12} fill="rgba(0,0,0,0.22)" />
        <ellipse cx={bx} cy={by - s * 0.03} rx={s * 0.36} ry={s * 0.1} fill="#6B4F3B" />
        <ellipse cx={bx} cy={by - s * 0.15} rx={s * 0.1} ry={s * 0.1} fill="#D97706" />
        <ellipse
          cx={bx - s * 0.025}
          cy={by - s * 0.18}
          rx={s * 0.035}
          ry={s * 0.03}
          fill="rgba(251,191,36,0.75)"
        />
      </g>
    );
  }

  // Soft dimension caps + plot auto-scale so trees never overflow
  const safeStems =
    (fruits_count > 0 || branches_count > 0 || leaves_count > 0) && stems_count <= 0
      ? 1
      : stems_count;
  const safeBranches = fruits_count > 0 && branches_count <= 0 ? 1 : branches_count;
  const safeLeaves = fruits_count > 0 && leaves_count <= 0 ? 1 : leaves_count;

  const stemCurve = Math.log1p(Math.min(safeStems, 6)) / Math.log(7);
  const maxHeadroom = by - 8;
  const rawMaxH = s * (0.48 + stemCurve * 0.62 + 0.44);
  const fitScale = rawMaxH > maxHeadroom ? Math.max(0.45, maxHeadroom / rawMaxH) : 1;
  const effS = s * fitScale;

  const stemH = effS * (0.45 + stemCurve * 0.85);
  const trunkBottomY = by - effS * 0.04;
  const trunkTopY = by - stemH;
  const isEarlySproutOnly =
    stems_count === 0 && safeBranches === 0 && leaves_count > 0 && fruits_count === 0;

  const drawnBranches = Math.min(safeBranches, 8);
  const branches: Array<{ startY: number; tipX: number; tipY: number }> = [];
  for (let b = 0; b < drawnBranches; b += 1) {
    const dir = b % 2 === 0 ? -1 : 1;
    const levelFraction = Math.min(0.9, 0.48 + Math.floor(b / 2) * 0.13);
    const attachY = by - stemH * levelFraction;
    const span = effS * (0.34 + (b % 3) * 0.06);
    const tipX = bx + dir * span;
    const tipY = attachY - effS * (0.2 + (b % 2) * 0.06);
    branches.push({ startY: attachY, tipX, tipY });
  }

  const canopyAnchors: Array<{ x: number; y: number }> =
    drawnBranches > 0
      ? [
          ...branches.map((br) => ({ x: br.tipX, y: br.tipY })),
          { x: bx, y: trunkTopY - effS * 0.12 },
        ]
      : [0, 1, 2, 3].map((idx) => ({
          x: bx,
          y: by - stemH * Math.min(0.98, 0.42 + idx * 0.18),
        }));

  const foliageLeaves: Array<{ x: number; y: number; dir: number; len: number; fill: string }> = [];
  const fruitTargets: Array<{ x: number; y: number }> = [];
  const leafShades = ['#2E7D5B', '#3E9C72', '#68B684'];

  if (drawnBranches > 0) {
    const leavesPerBranch = Math.max(2, Math.min(3 + Math.floor(safeLeaves / Math.max(1, drawnBranches)), 5));
    branches.forEach((br, idx) => {
      const dir = idx % 2 === 0 ? -1 : 1;
      for (let l = 0; l < leavesPerBranch; l += 1) {
        const leafDir = l % 2 === 0 ? dir : -dir;
        const offsetX = (l - leavesPerBranch / 2) * effS * 0.06;
        const offsetY = -l * effS * 0.035;
        const len = effS * (0.26 + (l % 2) * 0.06);
        foliageLeaves.push({
          x: br.tipX + offsetX,
          y: br.tipY + offsetY,
          dir: leafDir,
          len,
          fill: leafShades[(idx + l) % leafShades.length],
        });
      }
      fruitTargets.push({ x: br.tipX, y: br.tipY - effS * 0.04 });
    });
    foliageLeaves.push({ x: bx, y: trunkTopY, dir: -1, len: effS * 0.22, fill: leafShades[1] });
    foliageLeaves.push({ x: bx, y: trunkTopY, dir: 1, len: effS * 0.22, fill: leafShades[2] });
    fruitTargets.push({ x: bx, y: trunkTopY - effS * 0.06 });
  } else if (safeLeaves > 0) {
    const blades = Math.min(safeLeaves + 1, 8);
    for (let l = 0; l < blades; l += 1) {
      const anchor = canopyAnchors[l % canopyAnchors.length];
      const dir = l % 2 === 0 ? 1 : -1;
      fruitTargets.push({ x: anchor.x + dir * effS * 0.14, y: anchor.y - effS * 0.04 });
    }
  }

  const baseHalfW = Math.max(2.4, effS * (0.065 + Math.min(safeStems, 5) * 0.015));
  const topHalfW = Math.max(0.8, baseHalfW * 0.3);
  const midY = (trunkBottomY + trunkTopY) * 0.52;
  const trunkPathD = `M ${bx - baseHalfW} ${trunkBottomY} Q ${bx - baseHalfW * 0.55 - effS * 0.02} ${midY} ${bx - topHalfW} ${trunkTopY} L ${bx + topHalfW} ${trunkTopY} Q ${bx + baseHalfW * 0.55 - effS * 0.01} ${midY} ${bx + baseHalfW} ${trunkBottomY} Z`;

  const fruitPalette = ['#FBBF24', '#8B5CF6', '#C4B5FD', '#FDE68A'];
  const shownFruits = fruits_count > 0 && fruitTargets.length > 0 ? Math.min(fruits_count, 10) : 0;
  const fruitRadius = Math.max(2.4, effS * 0.082);
  const fruitGlowAlpha = fruits_count > 8 ? 0.48 : 0.36;

  return (
    <g>
      <ellipse cx={bx} cy={by} rx={s * 0.44} ry={s * 0.12} fill="rgba(0,0,0,0.22)" />
      <ellipse cx={bx} cy={by - s * 0.03} rx={s * 0.36} ry={s * 0.1} fill="#6B4F3B" />

      {isEarlySproutOnly ? (
        <path
          d={`M ${bx} ${trunkBottomY} Q ${bx - effS * 0.04} ${midY} ${bx} ${trunkTopY}`}
          fill="none"
          stroke="#3E9C72"
          strokeWidth={Math.max(2, effS * 0.055)}
          strokeLinecap="round"
        />
      ) : (
        <path d={trunkPathD} fill="#5D4037" />
      )}

      {branches.map((br, idx) => {
        const ctrlX = bx + (br.tipX - bx) * 0.48;
        const ctrlY = br.startY - effS * 0.06;
        return (
          <path
            key={`br-${idx}`}
            d={`M ${bx} ${br.startY} Q ${ctrlX} ${ctrlY} ${br.tipX} ${br.tipY}`}
            fill="none"
            stroke="#6D4C41"
            strokeWidth={Math.max(2.0, baseHalfW * 0.65)}
            strokeLinecap="round"
          />
        );
      })}

      {foliageLeaves.map((fl, idx) =>
        renderVectorLeaf(fl.x, fl.y, fl.dir, fl.len, fl.fill, `fol-${idx}`),
      )}

      {drawnBranches === 0 && safeLeaves > 0 && (
        <>
          {Array.from({ length: Math.min(safeLeaves + 1, 8) }).map((_, l) => {
            const anchor = canopyAnchors[l % canopyAnchors.length];
            const dir = l % 2 === 0 ? 1 : -1;
            return renderVectorLeaf(
              anchor.x,
              anchor.y,
              dir,
              s * 0.28,
              l % 2 === 0 ? '#34D399' : '#10B981',
              `sl-${l}`,
            );
          })}
          <circle cx={bx} cy={trunkTopY} r={s * 0.12} fill="#4ADE80" />
        </>
      )}

      {Array.from({ length: shownFruits }).map((_, f) => {
        const target =
          fruitTargets[(f * Math.max(1, Math.floor(fruitTargets.length / shownFruits))) % fruitTargets.length];
        const fc = fruitPalette[f % fruitPalette.length];
        return (
          <g key={`fr-${f}`}>
            <circle cx={target.x} cy={target.y} r={fruitRadius * 1.75} fill={fc} fillOpacity={fruitGlowAlpha} />
            <circle cx={target.x} cy={target.y} r={fruitRadius} fill={fc} />
          </g>
        );
      })}

      {withered_count > 0 &&
        hasHealthyParts &&
        Array.from({ length: Math.min(withered_count, 6) }).map((_, wIdx) => {
          const anchor = canopyAnchors[wIdx % canopyAnchors.length];
          const dir = wIdx % 2 === 0 ? 1 : -1;
          return renderVectorLeaf(
            anchor.x,
            anchor.y + s * 0.04,
            dir,
            s * 0.2,
            wIdx % 2 === 0 ? '#B45309' : '#92400E',
            `wl-${wIdx}`,
          );
        })}
    </g>
  );
}

export function DailyTreeStageSvg({
  parts,
  stage = 0,
  isWithered = false,
  size = 120,
  className,
}: {
  parts?: TreePartCounts;
  stage?: number;
  isWithered?: boolean;
  size?: number;
  className?: string;
}) {
  const effectiveParts: TreePartCounts = parts ?? {
    stems_count: stage >= 2 ? 1 : 0,
    branches_count: stage >= 4 ? 1 : 0,
    leaves_count: stage >= 1 ? 1 : 0,
    fruits_count: stage >= 5 ? 1 : 0,
    withered_count: isWithered || stage < 0 ? 1 : 0,
  };
  const showSway = effectiveParts.fruits_count > 0 && !isWithered;

  return (
    <svg
      width={size}
      height={size}
      viewBox="0 0 120 120"
      fill="none"
      className={cn('transition-transform duration-500', showSway && 'ff-tree-sway', className)}
      aria-hidden="true"
    >
      {renderAdditiveVectorTreeAtOrigin(60, 102, 46, effectiveParts, isWithered)}
    </svg>
  );
}

export function LiveTreeGrowthCard({
  todayParts,
  todayCompletedMinutes,
  progress,
  isCompleted,
  isWithered,
  isRunning,
  durationMinutes = 25,
}: {
  todayParts: TreePartCounts;
  todayCompletedMinutes: number;
  progress: number;
  isCompleted: boolean;
  isWithered: boolean;
  isRunning: boolean;
  durationMinutes?: number;
}) {
  const displayParts: TreePartCounts = isWithered
    ? { ...todayParts, withered_count: todayParts.withered_count + 1 }
    : (isRunning || isCompleted) && progress < 0.99
      ? applySessionToParts(todayParts, durationMinutes, true)
      : todayParts;

  const rewardBadgeText = bundledRewardLabel(durationMinutes);
  const headline = isWithered
    ? 'Withered Leaf Added • Strict Focus Interrupted'
    : isCompleted
      ? `Tree Grew! ${rewardBadgeText}`
      : isRunning
        ? `Growing: ${rewardBadgeText} (${Math.round(Math.min(1, Math.max(0, progress)) * 100)}%)`
        : `Today's Tree • ${todayCompletedMinutes}m focused`;

  const subtext = isWithered
    ? 'Leaving Flow during Strict Focus withered this sprint.'
    : isRunning
      ? 'Stay focused to grow your forest.'
      : 'Start a focus sprint to grow your forest.';

  const accentBadgeClass = isWithered
    ? 'border-amber-500/45 bg-amber-950/35 text-amber-300'
    : durationMinutes >= 46
      ? 'border-[#8B5CF6]/45 bg-[#7C3AED]/20 text-[#C4B5FD]'
      : 'border-[#10B981]/40 bg-[#10B981]/15 text-[#10B981]';

  return (
    <div
      className={cn(
        'flex w-full flex-col items-center rounded-2xl border p-4 text-center transition-colors',
        isWithered
          ? 'border-amber-600/45 bg-amber-950/20'
          : durationMinutes >= 46
            ? 'border-[#8B5CF6]/40 bg-[#070510]/90'
            : 'border-[#10B981]/30 bg-surface-variant/45',
      )}
    >
      <div
        className={cn(
          'flex h-[240px] w-full items-center justify-center rounded-2xl border transition-colors sm:h-[256px]',
          isWithered
            ? 'border-amber-600/35 bg-amber-950/25'
            : durationMinutes >= 46
              ? 'border-[#8B5CF6]/30 bg-[radial-gradient(circle_at_50%_40%,rgba(139,92,246,0.16),rgba(7,5,16,0.92))]'
              : 'border-[#10B981]/30 bg-[radial-gradient(circle_at_50%_40%,rgba(16,185,129,0.14),rgba(7,5,16,0.92))]',
        )}
      >
        <DailyTreeStageSvg parts={displayParts} isWithered={false} size={184} />
      </div>

      <div className="mt-3 w-full space-y-1.5">
        <div className="flex items-center justify-center gap-2">
          <span
            className={cn(
              'h-2 w-2 rounded-full',
              isWithered ? 'bg-amber-500' : durationMinutes >= 46 ? 'bg-[#8B5CF6]' : 'bg-[#10B981]',
            )}
          />
          <p className={cn('text-sm font-bold', isWithered ? 'text-amber-400' : 'text-text')}>
            {headline}
          </p>
        </div>

        <p className={cn('text-xs', isWithered ? 'text-amber-300/90' : 'text-muted')}>
          {subtext}
        </p>

        <div className="pt-1">
          <span
            className={cn(
              'inline-flex items-center gap-1.5 rounded-full border px-3 py-1 text-xs font-bold ff-tabular',
              accentBadgeClass,
            )}
          >
            <TreePine className="h-3.5 w-3.5" />
            {rewardBadgeText}
          </span>
        </div>
      </div>
    </div>
  );
}

interface PastIsoPlot {
  row: number;
  col: number;
  x: number;
  y: number;
  treeScale: number;
  healthy: boolean;
  parts: TreePartCounts;
  tree: DailyForestTree;
}

const ISO_VIEW_W = 680;
const ISO_VIEW_H = 460;
const ISO_CX = ISO_VIEW_W / 2;
const ISO_TOP_Y = 104;
const ISO_HALF_W = 266;
const ISO_HALF_H = 133;
const ISO_CLIFF_DEPTH = 54;

function isoToSvg(u: number, v: number) {
  return {
    x: ISO_CX + (u - v) * ISO_HALF_W,
    y: ISO_TOP_Y + (u + v) * ISO_HALF_H,
  };
}

export function IsometricForestIsland({
  pastTrees,
  onSelectDayTree,
  className,
}: {
  pastTrees: DailyForestTree[];
  onSelectDayTree?: (tree: DailyForestTree) => void;
  className?: string;
}) {
  const [hoveredDate, setHoveredDate] = useState<string | null>(null);
  const [pinnedDate, setPinnedDate] = useState<string | null>(null);

  const gridSize = useMemo(
    () => Math.max(4, Math.ceil(Math.sqrt(Math.max(1, pastTrees.length)))),
    [pastTrees.length],
  );

  const gridCells = useMemo(() => {
    const cells: Array<{
      key: string;
      r: number;
      c: number;
      points: string;
      even: boolean;
    }> = [];
    for (let r = 0; r < gridSize; r += 1) {
      for (let c = 0; c < gridSize; c += 1) {
        const u0 = r / gridSize;
        const u1 = (r + 1) / gridSize;
        const v0 = c / gridSize;
        const v1 = (c + 1) / gridSize;
        const a = isoToSvg(u0, v0);
        const b = isoToSvg(u1, v0);
        const d = isoToSvg(u1, v1);
        const e = isoToSvg(u0, v1);
        cells.push({
          key: `${r}-${c}`,
          r,
          c,
          points: `${a.x},${a.y} ${b.x},${b.y} ${d.x},${d.y} ${e.x},${e.y}`,
          even: (r + c) % 2 === 0,
        });
      }
    }
    return cells;
  }, [gridSize]);

  const plantedPlots = useMemo<PastIsoPlot[]>(() => {
    const cellWidth = (ISO_HALF_W * 2) / gridSize;
    const treeScale = cellWidth * 0.56;

    return pastTrees
      .map((tree, idx) => {
        const row = Math.floor(idx / gridSize);
        const col = idx % gridSize;
        const uc = (row + 0.5) / gridSize;
        const vc = (col + 0.5) / gridSize;
        const pt = isoToSvg(uc, vc);
        const healthy = tree.stage > 0 && tree.status !== 'withered';
        return {
          row,
          col,
          x: pt.x,
          y: pt.y,
          treeScale,
          healthy,
          parts: resolveDayTreeParts(tree),
          tree,
        };
      })
      .sort((a, b) => a.row + a.col - (b.row + b.col) || a.row - b.row);
  }, [gridSize, pastTrees]);

  const activeDate = hoveredDate ?? pinnedDate;
  const activePlot = useMemo(
    () => plantedPlots.find((p) => p.tree.date === activeDate) ?? null,
    [activeDate, plantedPlots],
  );

  const pTop = isoToSvg(0, 0);
  const pRight = isoToSvg(1, 0);
  const pBottom = isoToSvg(1, 1);
  const pLeft = isoToSvg(0, 1);
  const turfLip = 12;

  return (
    <div
      className={cn(
        'relative flex min-h-[380px] w-full items-center justify-center overflow-hidden rounded-2xl border border-[#8B5CF6]/25 bg-[#070510] p-3 sm:min-h-[420px] sm:p-5',
        className,
      )}
      onMouseLeave={() => setHoveredDate(null)}
    >
      <div
        className="pointer-events-none absolute inset-0 bg-[radial-gradient(circle_at_50%_40%,rgba(16,185,129,0.13),transparent_68%)]"
        aria-hidden="true"
      />

      <div className="relative mx-auto w-full max-w-4xl">
        <svg
          viewBox={`0 0 ${ISO_VIEW_W} ${ISO_VIEW_H}`}
          className="h-auto w-full select-none"
          role="img"
          aria-label="Past Days Isometric Flow Forest Base"
          onClick={(e) => {
            if (e.target === e.currentTarget) {
              setPinnedDate(null);
            }
          }}
        >
          <defs>
            <linearGradient id="ffIsoGrassTopVec" x1="0" y1="0" x2="0" y2="1">
              <stop offset="0%" stopColor="#34D399" />
              <stop offset="55%" stopColor="#10B981" />
              <stop offset="100%" stopColor="#059669" />
            </linearGradient>
            <linearGradient id="ffIsoLeftSoilVec" x1="0" y1="0" x2="0" y2="1">
              <stop offset="0%" stopColor="#7C4A2D" />
              <stop offset="100%" stopColor="#4E2A16" />
            </linearGradient>
            <linearGradient id="ffIsoRightSoilVec" x1="0" y1="0" x2="0" y2="1">
              <stop offset="0%" stopColor="#5C341E" />
              <stop offset="100%" stopColor="#361C0E" />
            </linearGradient>
          </defs>

          <ellipse
            cx={ISO_CX}
            cy={pBottom.y + ISO_CLIFF_DEPTH + 18}
            rx={ISO_HALF_W * 0.78}
            ry={ISO_HALF_H * 0.24}
            fill="rgba(0,0,0,0.58)"
          />

          <polygon
            points={`${pLeft.x},${pLeft.y} ${pBottom.x},${pBottom.y} ${pBottom.x},${pBottom.y + ISO_CLIFF_DEPTH} ${pLeft.x},${pLeft.y + ISO_CLIFF_DEPTH}`}
            fill="url(#ffIsoLeftSoilVec)"
          />
          <polygon
            points={`${pBottom.x},${pBottom.y} ${pRight.x},${pRight.y} ${pRight.x},${pRight.y + ISO_CLIFF_DEPTH} ${pBottom.x},${pBottom.y + ISO_CLIFF_DEPTH}`}
            fill="url(#ffIsoRightSoilVec)"
          />
          <polygon
            points={`${pLeft.x},${pLeft.y} ${pBottom.x},${pBottom.y} ${pBottom.x},${pBottom.y + turfLip} ${pLeft.x},${pLeft.y + turfLip}`}
            fill="#15803D"
          />
          <polygon
            points={`${pBottom.x},${pBottom.y} ${pRight.x},${pRight.y} ${pRight.x},${pRight.y + turfLip} ${pBottom.x},${pBottom.y + turfLip}`}
            fill="#166534"
          />
          <polygon
            points={`${pTop.x},${pTop.y} ${pRight.x},${pRight.y} ${pBottom.x},${pBottom.y} ${pLeft.x},${pLeft.y}`}
            fill="url(#ffIsoGrassTopVec)"
          />

          {gridCells.map((cell) => {
            const isSelected =
              activePlot !== null && activePlot.row === cell.r && activePlot.col === cell.c;
            return (
              <polygon
                key={cell.key}
                points={cell.points}
                fill={
                  isSelected
                    ? 'rgba(139, 92, 246, 0.42)'
                    : cell.even
                      ? 'rgba(52, 211, 153, 0.24)'
                      : 'rgba(4, 120, 87, 0.22)'
                }
                stroke={isSelected ? '#FFFFFF' : 'rgba(255, 255, 255, 0.12)'}
                strokeWidth={isSelected ? 2.2 : 0.85}
              />
            );
          })}

          {plantedPlots.map((plot) => {
            const { x, y, treeScale: s, healthy, parts, tree } = plot;
            const isSelected = activeDate === tree.date;
            const titleText = `${formatForestDayLabel(tree.date)} • ${tree.total_minutes}m • ${parts.stems_count} Stem, ${parts.branches_count} Branch, ${parts.leaves_count} Leaf, ${parts.fruits_count} Fruit`;

            return (
              <g
                key={tree.date}
                className="cursor-pointer transition-opacity duration-200"
                style={{ opacity: activeDate !== null && !isSelected ? 0.82 : 1 }}
                onMouseEnter={() => setHoveredDate(tree.date)}
                onClick={(e) => {
                  e.stopPropagation();
                  setPinnedDate((prev) => (prev === tree.date ? null : tree.date));
                  onSelectDayTree?.(tree);
                }}
              >
                <title>{titleText}</title>
                <circle cx={x} cy={y - s * 0.72} r={Math.max(20, s * 0.96)} fill="transparent" />
                {renderAdditiveVectorTreeAtOrigin(x, y, s, parts, !healthy)}
              </g>
            );
          })}
        </svg>

        {plantedPlots.length === 0 && (
          <div className="pointer-events-none absolute inset-0 flex items-center justify-center p-4">
            <div className="max-w-xs rounded-xl border border-[#8B5CF6]/35 bg-[#070510]/90 px-4 py-2.5 text-center text-xs text-slate-300 shadow-xl">
              Previous days appear here as individual trees on your forest island (1 tree per day).
            </div>
          </div>
        )}

        {activePlot && (
          <div
            className="pointer-events-none absolute z-20 w-68 -translate-x-1/2 rounded-xl border border-[#8B5CF6]/45 bg-[#0A0716]/95 p-3 text-left text-xs text-white shadow-2xl backdrop-blur-md transition-all duration-150"
            style={{
              left: `${Math.min(78, Math.max(22, (activePlot.x / ISO_VIEW_W) * 100))}%`,
              top: `${Math.min(64, Math.max(4, ((activePlot.y - activePlot.treeScale * 1.4) / ISO_VIEW_H) * 100))}%`,
            }}
          >
            <div className="flex items-center justify-between gap-2 border-b border-white/10 pb-1.5">
              <div className="min-w-0">
                <p className="truncate font-bold text-white">
                  {formatForestDayLabel(activePlot.tree.date)}
                </p>
                <p className="text-[10px] font-semibold text-[#C4B5FD]">
                  {activePlot.tree.total_minutes}m focused
                </p>
              </div>
              <span
                className={cn(
                  'inline-flex shrink-0 items-center gap-1 rounded-full px-2 py-0.5 text-[10px] font-bold',
                  activePlot.healthy
                    ? 'bg-[#10B981]/20 text-[#10B981]'
                    : 'bg-amber-500/20 text-amber-300',
                )}
              >
                {activePlot.healthy ? (
                  <>
                    <CheckCircle2 className="h-3 w-3" />
                    Grown
                  </>
                ) : (
                  <>
                    <AlertTriangle className="h-3 w-3" />
                    Withered
                  </>
                )}
              </span>
            </div>

            <div className="mt-2 space-y-1 text-[11px] text-slate-300">
              <div className="flex items-center justify-between gap-2">
                <span className="inline-flex items-center gap-1 text-slate-400">
                  <CalendarClock className="h-3 w-3 text-[#A78BFA]" />
                  Date
                </span>
                <span className="font-semibold text-white">
                  {formatForestDayLabel(activePlot.tree.date)}
                </span>
              </div>
              <div className="flex items-center justify-between gap-2">
                <span className="inline-flex items-center gap-1 text-slate-400">
                  <Clock className="h-3 w-3 text-[#A78BFA]" />
                  Total Focus
                </span>
                <span className="font-mono font-semibold text-white ff-tabular">
                  {activePlot.tree.total_minutes} mins
                </span>
              </div>
            </div>
          </div>
        )}
      </div>
    </div>
  );
}

export function FlowGardenCard({
  sessions,
  serverDailyForest,
  treesGrown,
  treesWithered,
  onOpenGarden,
  onSelectDayTree,
  showTodaySlot = true,
}: {
  sessions: FocusSessionRecord[];
  serverDailyForest?: DailyForestTree[];
  treesGrown: number;
  treesWithered: number;
  onOpenGarden?: () => void;
  onSelectDayTree?: (tree: DailyForestTree) => void;
  showTodaySlot?: boolean;
}) {
  const { todayTree, pastTrees } = useMemo(
    () => groupDailyForestTrees(sessions, serverDailyForest),
    [serverDailyForest, sessions],
  );
  const todayParts = resolveDayTreeParts(todayTree);
  const todayWitheredOnly =
    todayParts.stems_count === 0 &&
    todayParts.branches_count === 0 &&
    todayParts.leaves_count === 0 &&
    todayParts.fruits_count === 0 &&
    todayParts.withered_count > 0;

  return (
    <div className="rounded-2xl border border-[#8B5CF6]/30 bg-[#070510] p-5 text-white shadow-lg">
      <div className="mb-4 flex flex-wrap items-center justify-between gap-3">
        <div>
          <p className="text-[11px] font-bold tracking-[0.12em] text-[#A78BFA] uppercase">
            Virtual Forest
          </p>
          <h3 className="text-base font-extrabold text-white">Flow Garden</h3>
          <p className="mt-0.5 text-xs text-slate-400">
            Today&apos;s additive vector tree &amp; past days planted separately on your island
          </p>
        </div>
        <div className="flex flex-wrap items-center gap-2">
          <span className="inline-flex items-center gap-1.5 rounded-full border border-[#10B981]/35 bg-[#10B981]/15 px-3 py-1 text-xs font-bold text-[#10B981] ff-tabular">
            {treesGrown} Grown • {treesWithered} Withered
          </span>
          {onOpenGarden && (
            <button
              type="button"
              onClick={onOpenGarden}
              className="cursor-pointer rounded-full border border-[#8B5CF6]/40 bg-[#12101E] px-3 py-1 text-xs font-semibold text-[#C4B5FD] transition-colors hover:bg-[#1B1730]"
            >
              Open Full Garden →
            </button>
          )}
        </div>
      </div>

      {showTodaySlot && (
        <div
          className={cn(
            'mb-4 flex items-center gap-4 rounded-2xl border p-3.5',
            todayWitheredOnly
              ? 'border-amber-500/40 bg-amber-950/20'
              : 'border-[#10B981]/30 bg-[#0D0A1B]',
          )}
        >
          <div className="flex h-20 w-20 shrink-0 items-center justify-center rounded-xl border border-white/10 bg-[#070510]">
            <DailyTreeStageSvg parts={todayParts} isWithered={todayWitheredOnly} size={74} />
          </div>
          <div className="min-w-0 flex-1">
            <p
              className={cn(
                'text-[10px] font-bold tracking-[0.12em] uppercase',
                todayWitheredOnly ? 'text-amber-400' : 'text-[#10B981]',
              )}
            >
              Today&apos;s Live Tree
            </p>
            <p className="mt-0.5 text-sm font-extrabold text-white">
              {todayTree.total_minutes}m focused today
            </p>
            <p className="mt-0.5 text-xs text-slate-400">
              Complete clean focus sprints to grow your garden
            </p>
          </div>
        </div>
      )}

      <p className="mb-2 text-[11px] font-bold tracking-[0.12em] text-[#A78BFA] uppercase">
        Past Days Forest Island ({pastTrees.length} days)
      </p>

      <IsometricForestIsland pastTrees={pastTrees} onSelectDayTree={onSelectDayTree} />
    </div>
  );
}
