import { ART } from "./art";
import { fleetTone } from "./sim";
import type { GameState, Side, Temperament } from "./types";

export interface SceneView {
  kicker: string;
  title: string;
  art: string;
  speaker?: string;
  portrait?: string;
  paragraphs: string[];
  footnote?: string;
  primary?: { label: string; action: "battle" | "next" | "title"; nextId?: string };
  choices?: { id: string; label: string; image: string }[];
}

export interface BattleInfo {
  place: string;
  temperament: Temperament;
  temperamentLabel: string;
  blurb: string;
  enemyName: string;
  enemyRank: string;
  portrait: string;
  map: string;
  scene: string;
}

const BATTLES: {
  place: string;
  temperament: Temperament;
  temperamentLabel: string;
  blurb: string;
  map: string;
  scene: string;
  enemy: Record<Side, { name: string; rank: string }>;
}[] = [
  {
    place: "코르비스 성문",
    temperament: "orthodox",
    temperamentLabel: "정석",
    blurb: "교과서에서 한 줄도 빠뜨리지 않습니다.",
    map: ART.mapGate,
    scene: ART.gate,
    enemy: {
      empire: { name: "칼렌 도르", rank: "렌 성맹 제독" },
      republic: { name: "오토 할름", rank: "아우렐 황국 제독" },
    },
  },
  {
    place: "이사르 성운",
    temperament: "genius",
    temperamentLabel: "변칙",
    blurb: "한 번 보인 수를 두 번 쓰지 않습니다.",
    map: ART.mapNebula,
    scene: ART.nebula,
    enemy: {
      empire: { name: "세린 바르", rank: "렌의 기인" },
      republic: { name: "류드 케인", rank: "황국의 기인" },
    },
  },
  {
    place: "왕관의 궤도",
    temperament: "noble",
    temperamentLabel: "체면",
    blurb: "이기기보다 아름답게 이기고 싶어 합니다.",
    map: ART.mapCrown,
    scene: ART.crown,
    enemy: {
      empire: { name: "루카스 벤", rank: "성맹 의원 제독" },
      republic: { name: "공작 케른", rank: "황국 문벌" },
    },
  },
];

export function battleInfo(side: Side, index: number): BattleInfo {
  const row = BATTLES[Math.min(2, Math.max(0, index))] ?? BATTLES[0]!;
  const foe = row.enemy[side];
  const portrait =
    row.temperament === "orthodox" ? ART.orthodox : row.temperament === "genius" ? ART.genius : ART.noble;
  return {
    place: row.place,
    temperament: row.temperament,
    temperamentLabel: row.temperamentLabel,
    blurb: row.blurb,
    enemyName: foe.name,
    enemyRank: foe.rank,
    portrait,
    map: row.map,
    scene: row.scene,
  };
}

function aide(side: Side) {
  return side === "empire"
    ? { name: "참모장 엘리안 보른", portrait: ART.elian }
    : { name: "부관 이안 코르", portrait: ART.ian };
}

function aftermathArt(state: GameState, fallback: string) {
  if (state.officerFallen) return ART.silent;
  const supply = state.roster.find((unit) => unit.kind === "supply");
  if (!supply || supply.hp <= 0) return ART.blaze;
  return fallback;
}

export function getScene(state: GameState): SceneView {
  const side = state.side;
  const staff = aide(side);
  const info = battleInfo(side, state.battleIndex);
  if (state.sceneId === "prologue") {
    if (side === "empire") {
      return {
        kicker: "",
        title: "함교",
        art: ART.bridgeGold,
        speaker: staff.name,
        portrait: staff.portrait,
        paragraphs: [],
        primary: { label: "간다", action: "next", nextId: "brief-1" },
      };
    }
    return {
      kicker: "",
      title: "함교",
      art: ART.bridgeBlue,
      speaker: staff.name,
      portrait: staff.portrait,
      paragraphs: [],
      primary: { label: "간다", action: "next", nextId: "brief-1" },
    };
  }

  if (state.sceneId === "brief-1") {
    return {
      kicker: "",
      title: info.place,
      art: ART.edge,
      speaker: staff.name,
      portrait: staff.portrait,
      paragraphs: [],
      primary: { label: "싸운다", action: "battle" },
    };
  }

  if (state.sceneId === "after-1") {
    return {
      kicker: "",
      title: "",
      art: aftermathArt(state, state.lastWon ? ART.gate : ART.silent),
      speaker: staff.name,
      portrait: staff.portrait,
      paragraphs: [],
      choices: [
        { id: "ambition", label: "민다", image: ART.push },
        { id: "restraint", label: "아낀다", image: ART.spare },
      ],
    };
  }

  if (state.sceneId === "brief-2") {
    return {
      kicker: "",
      title: "이사르",
      art: ART.hide,
      speaker: staff.name,
      portrait: staff.portrait,
      paragraphs: [],
      primary: { label: "싸운다", action: "battle" },
    };
  }

  if (state.sceneId === "after-2") {
    return {
      kicker: "",
      title: "",
      art: aftermathArt(state, state.lastWon ? ART.nebula : ART.silent),
      speaker: staff.name,
      portrait: staff.portrait,
      paragraphs: [],
      choices: [
        { id: "pursue", label: "쫓는다", image: ART.chase },
        { id: "mercy", label: "멈춘다", image: ART.mercy },
      ],
    };
  }

  if (state.sceneId === "brief-3") {
    return {
      kicker: "",
      title: "왕관",
      art: ART.lure,
      speaker: staff.name,
      portrait: staff.portrait,
      paragraphs: [],
      primary: { label: "싸운다", action: "battle" },
    };
  }

  return {
    kicker: "",
    title: "",
    art: ART.quiet,
    paragraphs: [],
    primary: { label: "표지", action: "title" },
  };
}

export function pickEnding(state: GameState): string {
  const tone = fleetTone(state.roster);
  const shattered = state.officerFallen || tone === "broken";
  if (state.wins >= 2 && state.mercy && state.wins === 3 && !state.officerFallen && tone !== "broken") {
    return "rare";
  }
  if (state.wins >= 2 && state.mercy) return "truce";
  if (state.wins >= 2 && shattered) return "empty";
  if (state.wins >= 2) return "throne";
  if (state.mercy) return "unnamed";
  return "record";
}

export function endingScene(state: GameState): SceneView {
  const id = state.endingId ?? pickEnding(state);
  const side = state.side;
  const staff = aide(side);
  const common = {
    speaker: staff.name,
    portrait: staff.portrait,
    primary: { label: "표지", action: "title" as const },
  };
  if (id === "throne") {
    return { ...common, kicker: "", title: "", art: ART.crown, paragraphs: [] };
  }
  if (id === "empty") {
    return { ...common, kicker: "", title: "", art: ART.empty, paragraphs: [] };
  }
  if (id === "truce" || id === "rare") {
    return { ...common, kicker: "", title: "", art: ART.truce, paragraphs: [] };
  }
  if (id === "unnamed") {
    return { ...common, kicker: "", title: "", art: ART.quiet, paragraphs: [] };
  }
  return { ...common, kicker: "", title: "", art: ART.blaze, paragraphs: [] };
}
