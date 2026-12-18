import { useEffect, useState } from "react";
import { BattleView } from "@/components/battle-view";
import { StoryScreen } from "@/components/story-screen";
import { ART } from "@/game/art";
import { unlockAudio } from "@/game/audio";
import { endingScene, getScene, pickEnding } from "@/game/content";
import { STATS, startingRoster } from "@/game/sim";
import type { GameState, RosterUnit, Side } from "@/game/types";

const SAVE_KEY = "seonghae-jeonseo-v1";

function fresh(side: Side): GameState {
  return {
    side,
    battleIndex: 0,
    wins: 0,
    mercy: null,
    ambition: null,
    officerFallen: false,
    lastWon: null,
    roster: startingRoster(side),
    sceneId: "prologue",
    mode: "story",
    endingId: null,
  };
}

function heal(roster: RosterUnit[], amount: number): RosterUnit[] {
  return roster.map((unit) =>
    unit.hp <= 0 ? unit : { ...unit, hp: Math.min(unit.maxHp, unit.hp + unit.maxHp * amount) },
  );
}

function settle(prev: GameState, result: { outcome: "win" | "loss"; roster: RosterUnit[]; flagshipDown: boolean }): GameState {
  let roster = result.roster.map((unit) => ({ ...unit }));
  let officerFallen = prev.officerFallen;
  const flag = roster.find((unit) => unit.flagship);
  if (result.flagshipDown && flag) {
    flag.hp = Math.round(flag.maxHp * 0.34);
    officerFallen = true;
  }
  roster = heal(roster, 0.08).filter((unit) => unit.hp > 0);
  const combat = roster.filter((unit) => unit.kind !== "supply");
  if (combat.length < 3) {
    roster.push({
      id: `levy-${prev.battleIndex}`,
      name: "신편 「이름 없는 별」",
      kind: "cruiser",
      hp: Math.round(STATS.cruiser.hp * 0.6),
      maxHp: STATS.cruiser.hp,
      flagship: false,
    });
  }
  const wins = prev.wins + (result.outcome === "win" ? 1 : 0);
  const next: GameState = {
    ...prev,
    roster,
    officerFallen,
    wins,
    lastWon: result.outcome === "win",
    battleIndex: prev.battleIndex + 1,
  };
  if (prev.battleIndex >= 2) {
    const endingId = pickEnding(next);
    return { ...next, mode: "ending", endingId, sceneId: "ending" };
  }
  return {
    ...next,
    mode: "story",
    sceneId: prev.battleIndex === 0 ? "after-1" : "after-2",
  };
}

function loadSave(): GameState | null {
  try {
    const raw = localStorage.getItem(SAVE_KEY);
    if (!raw) return null;
    const parsed = JSON.parse(raw) as { version?: number; game?: GameState };
    if (parsed.version !== 1 || !parsed.game?.side || !parsed.game.roster) return null;
    const game = parsed.game;
    if (game.mode === "battle") {
      const sceneId = game.battleIndex <= 0 ? "brief-1" : game.battleIndex === 1 ? "brief-2" : "brief-3";
      return { ...game, mode: "story", sceneId };
    }
    return game;
  } catch {
    return null;
  }
}

export function Campaign() {
  const [game, setGame] = useState<GameState | null>(null);
  const [hasSave, setHasSave] = useState(false);

  useEffect(() => {
    setHasSave(loadSave() !== null);
  }, []);

  useEffect(() => {
    if (!game) return;
    const stored: GameState =
      game.mode === "battle"
        ? {
            ...game,
            mode: "story",
            sceneId: game.battleIndex <= 0 ? "brief-1" : game.battleIndex === 1 ? "brief-2" : "brief-3",
          }
        : game;
    localStorage.setItem(SAVE_KEY, JSON.stringify({ version: 1, game: stored }));
    setHasSave(true);
  }, [game]);

  if (!game) {
    return <Title hasSave={hasSave} onBegin={(side) => { unlockAudio(); setGame(fresh(side)); }} onContinue={() => {
      const saved = loadSave();
      if (saved) {
        unlockAudio();
        setGame(saved);
      }
    }} onForget={() => {
      localStorage.removeItem(SAVE_KEY);
      setHasSave(false);
    }} />;
  }

  if (game.mode === "battle") {
    return (
      <BattleView
        roster={game.roster}
        side={game.side}
        battleIndex={game.battleIndex}
        wins={game.wins}
        ambition={game.ambition === true}
        onFinish={(result) => setGame((prev) => (prev ? settle(prev, result) : prev))}
      />
    );
  }

  const scene = game.mode === "ending" ? endingScene(game) : getScene(game);

  return (
    <StoryScreen
      scene={scene}
      roster={game.roster}
      side={game.side}
      onChoice={(id) => {
        unlockAudio();
        setGame((prev) => {
          if (!prev) return prev;
          if (id === "ambition" || id === "restraint") {
            return { ...prev, ambition: id === "ambition", sceneId: "brief-2", mode: "story" };
          }
          if (id === "mercy") {
            return { ...prev, mercy: true, roster: heal(prev.roster, 0.12), sceneId: "brief-3", mode: "story" };
          }
          if (id === "pursue") {
            return { ...prev, mercy: false, sceneId: "brief-3", mode: "story" };
          }
          return prev;
        });
      }}
      onContinue={() => {
        unlockAudio();
        const action = scene.primary?.action;
        if (action === "title") {
          localStorage.removeItem(SAVE_KEY);
          setHasSave(false);
          setGame(null);
          return;
        }
        if (action === "battle") {
          setGame((prev) => (prev ? { ...prev, mode: "battle" } : prev));
          return;
        }
        if (action === "next" && scene.primary?.nextId) {
          const nextId = scene.primary.nextId;
          setGame((prev) => (prev ? { ...prev, sceneId: nextId, mode: "story" } : prev));
        }
      }}
    />
  );
}

function Title({
  hasSave,
  onBegin,
  onContinue,
  onForget,
}: {
  hasSave: boolean;
  onBegin: (side: Side) => void;
  onContinue: () => void;
  onForget: () => void;
}) {
  return (
    <main className="flex h-full flex-col">
      <div className="relative min-h-0 flex-1">
        <img src={ART.title} alt="" className="absolute inset-0 h-full w-full object-cover" />
        <div className="absolute inset-x-0 bottom-0 bg-bg/70 px-4 py-3">
          <h1 className="font-display text-4xl text-fg">성해전서</h1>
        </div>
      </div>
      <div className="flex shrink-0 flex-col gap-3 bg-bg px-4 pt-3 pb-[max(0.75rem,env(safe-area-inset-bottom))]">
        <SideCard
          art={ART.cassian}
          kicker="황국"
          name="카시안"
          onClick={() => onBegin("empire")}
        />
        <SideCard
          art={ART.seran}
          kicker="성맹"
          name="서란"
          onClick={() => onBegin("republic")}
        />
        {hasSave ? (
          <div className="flex gap-2">
            <button type="button" className="min-h-12 flex-1 border border-line text-fg" onClick={onContinue}>
              이어서
            </button>
            <button type="button" className="min-h-12 border border-line px-3 text-sm text-muted" onClick={onForget}>
              지움
            </button>
          </div>
        ) : null}
      </div>
    </main>
  );
}

function SideCard({
  art,
  kicker,
  name,
  onClick,
}: {
  art: string;
  kicker: string;
  name: string;
  onClick: () => void;
}) {
  return (
    <button type="button" onClick={onClick} className="flex min-h-16 items-center gap-3 border border-line bg-surface p-2 text-left">
      <img src={art} alt="" className="size-16 object-cover" />
      <span>
        <span className="block text-xs text-gold">{kicker}</span>
        <span className="font-display block text-xl text-fg">{name}</span>
      </span>
    </button>
  );
}
