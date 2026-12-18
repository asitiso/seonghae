import type {
  Kind,
  OrderName,
  RosterUnit,
  Side,
  Temperament,
} from "./types";

export const WORLD_W = 1600;
export const WORLD_H = 900;

export const STATS: Record<
  Kind,
  {
    hp: number;
    speed: number;
    range: number;
    damage: number;
    cooldown: number;
    turn: number;
    radius: number;
  }
> = {
  battleship: { hp: 180, speed: 52, range: 228, damage: 4.2, cooldown: 0.95, turn: 0.62, radius: 32 },
  cruiser: { hp: 116, speed: 76, range: 190, damage: 2.8, cooldown: 0.7, turn: 1.15, radius: 22 },
  destroyer: { hp: 70, speed: 112, range: 148, damage: 2.3, cooldown: 0.4, turn: 2.2, radius: 14 },
  carrier: { hp: 100, speed: 54, range: 270, damage: 2, cooldown: 1.15, turn: 0.72, radius: 26 },
  supply: { hp: 78, speed: 46, range: 0, damage: 0, cooldown: 9, turn: 0.5, radius: 20 },
  fortress: { hp: 300, speed: 0, range: 268, damage: 3.2, cooldown: 1.2, turn: 0, radius: 42 },
};

export const KIND_LABEL: Record<Kind, string> = {
  battleship: "전함",
  cruiser: "순양함",
  destroyer: "구축함",
  carrier: "항모",
  supply: "보급함",
  fortress: "요새",
};

export const TRAITS: Record<Kind, { good: string; bad: string; armor: number; speed: number; gun: number }> = {
  battleship: { good: "두꺼움", bad: "느림", armor: 3, speed: 2, gun: 4 },
  cruiser: { good: "고름", bad: "특기 없음", armor: 2, speed: 3, gun: 2 },
  destroyer: { good: "빠름", bad: "얇음", armor: 1, speed: 4, gun: 2 },
  carrier: { good: "먼손", bad: "선체 약함", armor: 2, speed: 2, gun: 3 },
  supply: { good: "숨 돌림", bad: "무장 없음", armor: 1, speed: 1, gun: 0 },
  fortress: { good: "고정포", bad: "못 움직임", armor: 4, speed: 0, gun: 4 },
};

export const ORDER_LABEL: Record<OrderName, string> = {
  move: "진로",
  charge: "돌격",
  flank: "우회",
  retreat: "후퇴",
  escort: "엄호",
};

export const SHIP_DRAW: Record<Kind, number> = {
  battleship: 210,
  cruiser: 156,
  destroyer: 112,
  carrier: 186,
  supply: 148,
  fortress: 240,
};

export type Sfx = "shot" | "death" | "win" | "loss";

export interface Unit {
  id: string;
  name: string;
  kind: Kind;
  side: Side;
  x: number;
  y: number;
  heading: number;
  hp: number;
  maxHp: number;
  cooldown: number;
  order: OrderName;
  destX: number;
  destY: number;
  flagship: boolean;
  ai: boolean;
  flash: number;
  wreck: number;
  focusId: string | null;
}

export interface Shot {
  x: number;
  y: number;
  tx: number;
  ty: number;
  life: number;
  side: Side;
}

export interface Particle {
  x: number;
  y: number;
  vx: number;
  vy: number;
  life: number;
  max: number;
  gold: boolean;
}

export interface Floater {
  x: number;
  y: number;
  text: string;
  life: number;
}

export interface Burst {
  x: number;
  y: number;
  life: number;
  max: number;
  size: number;
}

export interface World {
  units: Unit[];
  shots: Shot[];
  particles: Particle[];
  floaters: Floater[];
  bursts: Burst[];
  sfx: Sfx[];
  t: number;
  hitstop: number;
  trauma: number;
  over: null | "win" | "loss";
  logs: string[];
  temperament: Temperament;
  aiAcc: number;
  playerSide: Side;
  advice: string;
  supplyWord: string;
  lineWord: string;
  phaseWord: string;
  ambition: boolean;
}

interface Spec {
  id: string;
  name: string;
  kind: Kind;
  flagship: boolean;
  hp: number;
  maxHp: number;
}

export function conditionWord(hp: number, max: number): string {
  if (hp <= 0) return "침몰";
  const r = hp / max;
  if (r > 0.78) return "멀쩡";
  if (r > 0.52) return "흔들";
  if (r > 0.28) return "깨짐";
  return "위태";
}

export function fleetTone(roster: { hp: number; maxHp: number }[]): "firm" | "thin" | "broken" {
  const living = roster.filter((u) => u.hp > 0);
  if (living.length === 0) return "broken";
  const ratio = living.reduce((s, u) => s + u.hp / u.maxHp, 0) / living.length;
  if (ratio < 0.42) return "broken";
  if (ratio < 0.68) return "thin";
  return "firm";
}

export function startingRoster(side: Side): RosterUnit[] {
  const mk = (id: string, name: string, kind: Kind, flagship = false): RosterUnit => ({
    id,
    name,
    kind,
    hp: STATS[kind].hp,
    maxHp: STATS[kind].hp,
    flagship,
  });
  if (side === "empire") {
    return [
      mk("flag", "기함 「황금 좌」", "battleship", true),
      mk("bb2", "편대 「창끝」", "battleship"),
      mk("ca", "편대 「갈고리」", "cruiser"),
      mk("dd", "편대 「사냥개」", "destroyer"),
      mk("cv", "편대 「성익」", "carrier"),
      mk("sup", "편대 「곡창」", "supply"),
    ];
  }
  return [
    mk("flag", "기함 「청람」", "battleship", true),
    mk("ca1", "편대 「왼쪽 바람」", "cruiser"),
    mk("ca2", "편대 「오른쪽 바람」", "cruiser"),
    mk("dd", "편대 「짧은 칼」", "destroyer"),
    mk("cv", "편대 「창공」", "carrier"),
    mk("sup", "편대 「생명선」", "supply"),
  ];
}

function angDiff(a: number, b: number) {
  let d = a - b;
  while (d > Math.PI) d -= Math.PI * 2;
  while (d < -Math.PI) d += Math.PI * 2;
  return d;
}

function angleTo(ax: number, ay: number, bx: number, by: number) {
  return Math.atan2(bx - ax, -(by - ay));
}

function dist(ax: number, ay: number, bx: number, by: number) {
  const dx = ax - bx;
  const dy = ay - by;
  return Math.hypot(dx, dy);
}

function pushLog(world: World, line: string) {
  if (world.logs[0] === line) return;
  world.logs.unshift(line);
  if (world.logs.length > 5) world.logs.length = 5;
}

function burst(world: World, x: number, y: number, gold: boolean, n: number) {
  for (let i = 0; i < n; i += 1) {
    const a = (Math.PI * 2 * i) / n + Math.random() * 0.4;
    const s = 30 + Math.random() * 80;
    world.particles.push({
      x,
      y,
      vx: Math.cos(a) * s,
      vy: Math.sin(a) * s,
      life: 0.35 + Math.random() * 0.3,
      max: 0.65,
      gold,
    });
  }
  if (world.particles.length > 120) world.particles.splice(0, world.particles.length - 120);
}

export function createWorld(opts: {
  roster: RosterUnit[];
  side: Side;
  battleIndex: number;
  wins: number;
  ambition: boolean;
  temperament: Temperament;
}): World {
  const playerSide = opts.side;
  const enemySide: Side = playerSide === "empire" ? "republic" : "empire";
  const playerOwnsFort =
    (opts.battleIndex === 0 && playerSide === "republic") ||
    (opts.battleIndex === 2 && playerSide === "empire");
  const enemyOwnsFort = (opts.battleIndex === 0 || opts.battleIndex === 2) && !playerOwnsFort;

  const playerSpecs: Spec[] = opts.roster
    .filter((u) => u.hp > 0)
    .map((u) => ({ ...u }));
  if (playerOwnsFort) {
    playerSpecs.push({
      id: "fort",
      name: opts.battleIndex === 0 ? "요새 「코르비스」" : "포대 「왕관」",
      kind: "fortress",
      flagship: false,
      hp: STATS.fortress.hp,
      maxHp: STATS.fortress.hp,
    });
  }

  const mul = opts.battleIndex === 2 ? (opts.wins >= 2 ? 1.08 : opts.wins === 0 ? 0.88 : 1) : 1;
  const enemyBase: Spec[] =
    enemySide === "empire"
      ? [
          spec("e-flag", "기함 「흑양」", "battleship", true, mul),
          spec("e-bb", "편대 「긴 창」", "battleship", false, mul),
          spec("e-ca", "편대 「철벽」", "cruiser", false, mul),
          spec("e-dd", "편대 「채찍」", "destroyer", false, mul),
          spec("e-cv", "편대 「날개」", "carrier", false, mul),
          spec("e-sup", "편대 「창고」", "supply", false, mul),
        ]
      : [
          spec("e-flag", "기함 「흰 물결」", "battleship", true, mul),
          spec("e-ca1", "편대 「첫째 바람」", "cruiser", false, mul),
          spec("e-ca2", "편대 「둘째 바람」", "cruiser", false, mul),
          spec("e-dd1", "편대 「이빨」", "destroyer", false, mul),
          spec("e-dd2", "편대 「송곳」", "destroyer", false, mul),
          spec("e-cv", "편대 「구름」", "carrier", false, mul),
          spec("e-sup", "편대 「항아리」", "supply", false, mul),
        ];
  if (enemyOwnsFort) {
    const spare = enemyBase.findIndex((s) => s.kind === "battleship" && !s.flagship);
    if (spare >= 0) enemyBase.splice(spare, 1);
    enemyBase.push(
      spec(
        "fort",
        opts.battleIndex === 0 ? "요새 「코르비스」" : "포대 「왕관」",
        "fortress",
        false,
        1,
      ),
    );
  }

  const units = [
    ...layout(playerSpecs, "left", playerSide, false),
    ...layout(enemyBase, "right", enemySide, true),
  ];

  const world: World = {
    units,
    shots: [],
    particles: [],
    floaters: [],
    bursts: [],
    sfx: [],
    t: 0,
    hitstop: 0,
    trauma: 0,
    over: null,
    logs: ["거리를 잰다."],
    temperament: opts.temperament,
    aiAcc: 0,
    playerSide,
    advice: "",
    supplyWord: "보통",
    lineWord: "충실",
    phaseWord: "서막",
    ambition: opts.ambition,
  };
  aiThink(world);
  refreshWords(world);
  return world;
}

function spec(id: string, name: string, kind: Kind, flagship: boolean, mul: number): Spec {
  const hp = Math.round(STATS[kind].hp * mul);
  return { id, name, kind, flagship, hp, maxHp: hp };
}

function layout(specs: Spec[], home: "left" | "right", side: Side, ai: boolean): Unit[] {
  const fort = specs.find((s) => s.kind === "fortress");
  const supply = specs.find((s) => s.kind === "supply");
  const combat = specs.filter((s) => s.kind !== "fortress" && s.kind !== "supply");
  const flagAt = combat.findIndex((s) => s.flagship);
  if (flagAt > 0) {
    const [flag] = combat.splice(flagAt, 1);
    if (flag) combat.splice(Math.floor(combat.length / 2), 0, flag);
  }
  const units: Unit[] = [];
  const heading = home === "left" ? Math.PI / 2 : -Math.PI / 2;
  combat.forEach((s, i) => {
    const n = combat.length;
    const y = n <= 1 ? 420 : 160 + (i * (WORLD_H - 340)) / (n - 1);
    let x = home === "left" ? 380 : 1220;
    if (s.kind === "carrier") x += home === "left" ? -90 : 90;
    units.push(spawn(s, x, y, heading, side, ai));
  });
  if (supply) {
    units.push(spawn(supply, home === "left" ? 210 : 1390, 730, heading, side, ai));
  }
  if (fort) {
    units.push(spawn(fort, home === "left" ? 300 : 1420, 450, heading, side, ai));
  }
  return units;
}

function spawn(s: Spec, x: number, y: number, heading: number, side: Side, ai: boolean): Unit {
  return {
    id: s.id,
    name: s.name,
    kind: s.kind,
    side,
    x,
    y,
    heading,
    hp: s.hp,
    maxHp: s.maxHp,
    cooldown: 0.35,
    order: "move",
    destX: x,
    destY: y,
    flagship: s.flagship,
    ai,
    flash: 0,
    wreck: 0,
    focusId: null,
  };
}

export function command(
  world: World,
  id: string,
  order: OrderName,
  dest?: { x: number; y: number },
  focusId?: string | null,
) {
  const unit = world.units.find((u) => u.id === id);
  if (!unit || unit.hp <= 0 || unit.kind === "fortress" || unit.side !== world.playerSide) return;
  unit.order = order;
  if (dest) {
    unit.destX = clamp(dest.x, 40, WORLD_W - 40);
    unit.destY = clamp(dest.y, 40, WORLD_H - 40);
  }
  unit.focusId = order === "charge" ? (focusId ?? unit.focusId) : null;
}

export function stepWorld(world: World, dt: number) {
  fadeJuice(world, dt);
  if (world.hitstop > 0) {
    world.hitstop = Math.max(0, world.hitstop - dt);
    return;
  }
  if (world.over) return;

  world.t += dt;
  world.aiAcc += dt;
  if (world.aiAcc > 1.25) {
    world.aiAcc = 0;
    aiThink(world);
  }

  for (const unit of world.units) {
    if (unit.hp <= 0) continue;
    steer(world, unit, dt);
  }
  separate(world);
  for (const unit of world.units) {
    if (unit.hp <= 0) continue;
    fire(world, unit, dt);
  }
  resolveEnd(world);
  refreshWords(world);
}

function steer(world: World, unit: Unit, dt: number) {
  if (unit.kind === "fortress") return;
  const dest = destination(world, unit);
  unit.destX = dest.x;
  unit.destY = dest.y;
  const desired = angleTo(unit.x, unit.y, dest.x, dest.y);
  const diff = angDiff(desired, unit.heading);
  const rate = STATS[unit.kind].turn;
  unit.heading += clamp(diff, -rate * dt, rate * dt);
  const d = dist(unit.x, unit.y, dest.x, dest.y);
  if (d < 16) return;
  const align = Math.cos(diff);
  if (align < 0.15) return;
  const speed = STATS[unit.kind].speed * align * (d < 48 ? d / 48 : 1);
  unit.x += Math.sin(unit.heading) * speed * dt;
  unit.y += -Math.cos(unit.heading) * speed * dt;
  unit.x = clamp(unit.x, 36, WORLD_W - 36);
  unit.y = clamp(unit.y, 36, WORLD_H - 36);
}

function destination(world: World, unit: Unit): { x: number; y: number } {
  const friends = living(world, unit.side);
  const foes = living(world, unit.side === "empire" ? "republic" : "empire");
  if (unit.order === "charge") {
    const focus = foes.find((f) => f.id === unit.focusId);
    const pool = foes.filter((f) => f.kind !== "fortress");
    const target = focus ?? nearest(unit, pool) ?? nearest(unit, foes);
    if (target) return { x: target.x, y: target.y };
  }
  if (unit.order === "flank") {
    const pack = foes.filter((f) => f.kind !== "fortress");
    const c = centroid(pack.length ? pack : foes);
    if (c) {
      const behind = unit.side === world.playerSide ? 1 : -1;
      const wideY = unit.y < WORLD_H / 2 ? 110 : WORLD_H - 110;
      return { x: clamp(c.x + behind * 180, 80, WORLD_W - 80), y: wideY };
    }
  }
  if (unit.order === "retreat") {
    const homeX = unit.side === world.playerSide ? 110 : WORLD_W - 110;
    return { x: homeX, y: unit.y };
  }
  if (unit.order === "escort") {
    const supply = friends.find((f) => f.kind === "supply" && f.id !== unit.id);
    const flag = friends.find((f) => f.flagship && f.id !== unit.id);
    const protect = unit.flagship ? (supply ?? flag) : (supply ?? flag);
    if (protect) {
      const home = unit.side === world.playerSide ? -1 : 1;
      return { x: protect.x + home * 78, y: protect.y + (unit.kind === "destroyer" ? 36 : -36) };
    }
  }
  return { x: unit.destX, y: unit.destY };
}

function separate(world: World) {
  const units = world.units.filter((u) => u.hp > 0);
  for (let i = 0; i < units.length; i += 1) {
    for (let j = i + 1; j < units.length; j += 1) {
      const a = units[i];
      const b = units[j];
      if (!a || !b) continue;
      const need = STATS[a.kind].radius + STATS[b.kind].radius;
      const d = dist(a.x, a.y, b.x, b.y) || 0.01;
      if (d < need) {
        const push = (need - d) / 2;
        const nx = (a.x - b.x) / d;
        const ny = (a.y - b.y) / d;
        if (a.kind !== "fortress") {
          a.x += nx * push;
          a.y += ny * push;
        }
        if (b.kind !== "fortress") {
          b.x -= nx * push;
          b.y -= ny * push;
        }
      }
    }
  }
}

function fire(world: World, unit: Unit, dt: number) {
  if (unit.kind === "supply") return;
  unit.cooldown -= dt;
  if (unit.cooldown > 0) return;
  const foeSide: Side = unit.side === "empire" ? "republic" : "empire";
  const foes = living(world, foeSide);
  const target = pickTarget(unit, foes);
  if (!target) return;
  const st = STATS[unit.kind];
  let cd = st.cooldown;
  if (unit.kind !== "fortress") {
    const supply = living(world, unit.side).find((u) => u.kind === "supply");
    if (!supply) cd *= 1.5;
    else if (dist(unit.x, unit.y, supply.x, supply.y) < 300) cd *= 0.68;
  }
  unit.cooldown = cd;
  let dmg = st.damage;
  if (world.ambition && unit.side === world.playerSide) dmg *= 1.12;
  if (
    (unit.kind === "cruiser" || unit.kind === "destroyer") &&
    Math.abs(angDiff(target.heading, angleTo(target.x, target.y, unit.x, unit.y))) < 0.75
  ) {
    dmg *= 1.55;
  }
  if (
    unit.kind === "battleship" &&
    Math.abs(angDiff(unit.heading, angleTo(unit.x, unit.y, target.x, target.y))) < 0.7
  ) {
    dmg *= 1.18;
  }
  if (unit.kind === "destroyer" && target.kind === "supply") dmg *= 1.9;
  if (target.flagship) {
    const screened = living(world, target.side).some(
      (friend) =>
        friend.id !== target.id &&
        friend.kind !== "supply" &&
        friend.kind !== "carrier" &&
        dist(friend.x, friend.y, target.x, target.y) < 110,
    );
    if (screened) dmg *= 0.55;
  }
  target.hp -= dmg;
  target.flash = 0.1;
  world.trauma = Math.min(1, world.trauma + 0.05);
  world.shots.push({ x: unit.x, y: unit.y, tx: target.x, ty: target.y, life: 0.16, side: unit.side });
  if (world.shots.length > 40) world.shots.shift();
  world.sfx.push("shot");
  burst(world, target.x, target.y, unit.side === "empire", 4);
  if (target.hp <= 0) {
    target.hp = 0;
    target.wreck = 1.5;
    world.trauma = Math.min(1, world.trauma + 0.45);
    world.hitstop = target.flagship ? 0.12 : 0.06;
    world.floaters.push({ x: target.x, y: target.y, text: "격침", life: 1.1 });
    world.bursts.push({
      x: target.x,
      y: target.y,
      life: 0.62,
      max: 0.62,
      size: target.kind === "fortress" ? 210 : target.kind === "destroyer" ? 72 : 128,
    });
    world.sfx.push("death");
    burst(world, target.x, target.y, true, 14);
    pushLog(world, `${target.name} 격침`);
    if (target.kind === "supply") pushLog(world, "보급선이 탄다.");
    if (target.flagship && target.side === world.playerSide) {
      pushLog(world, "기함이 당했다.");
    }
  }
}

function pickTarget(unit: Unit, foes: Unit[]): Unit | undefined {
  const range = STATS[unit.kind].range;
  const faced = (foe: Unit) =>
    unit.kind === "carrier" ||
    unit.kind === "fortress" ||
    Math.abs(angDiff(unit.heading, angleTo(unit.x, unit.y, foe.x, foe.y))) < 0.95;
  const inArc = foes.filter(
    (f) => dist(unit.x, unit.y, f.x, f.y) <= range && faced(f),
  );
  if (inArc.length === 0) return;
  if (unit.focusId) {
    const focus = inArc.find((f) => f.id === unit.focusId);
    if (focus) return focus;
  }
  if (unit.kind === "destroyer") {
    const supply = inArc.find((f) => f.kind === "supply");
    if (supply) return supply;
  }
  return nearest(unit, inArc);
}

function resolveEnd(world: World) {
  const mine = living(world, world.playerSide).filter((u) => u.kind !== "supply");
  const foeSide: Side = world.playerSide === "empire" ? "republic" : "empire";
  const theirs = living(world, foeSide).filter((u) => u.kind !== "supply");
  const pFlag = world.units.find((u) => u.side === world.playerSide && u.flagship);
  const eFlag = world.units.find((u) => u.side !== world.playerSide && u.flagship);
  if ((pFlag && pFlag.hp <= 0) || mine.length === 0) world.over = "loss";
  else if ((eFlag && eFlag.hp <= 0) || theirs.length === 0) world.over = "win";
  if (world.over) {
    world.sfx.push(world.over === "win" ? "win" : "loss");
    pushLog(world, world.over === "win" ? "이겼다." : "졌다.");
  }
}

function aiThink(world: World) {
  const foeSide: Side = world.playerSide === "empire" ? "republic" : "empire";
  const aiUnits = living(world, foeSide);
  const players = living(world, world.playerSide);
  const pFlag = players.find((u) => u.flagship) ?? players.find((u) => u.kind !== "supply");
  const pSup = players.find((u) => u.kind === "supply");
  const ownSup = aiUnits.find((u) => u.kind === "supply");
  for (const unit of aiUnits) {
    if (unit.kind === "fortress") continue;
    if (world.temperament === "noble") {
      if (unit.kind === "supply") {
        setMove(unit, 900, 480);
      } else if (unit.kind === "destroyer") {
        setMove(unit, 760, unit.y < WORLD_H / 2 ? 150 : 760);
      } else if (unit.kind === "cruiser") {
        unit.order = "flank";
        unit.focusId = null;
      } else if (unit.kind === "carrier") {
        unit.order = "move";
        unit.destX = unit.side === world.playerSide ? 240 : 1360;
        unit.destY = 450;
      } else if (pFlag) {
        unit.order = "charge";
        unit.focusId = pFlag.id;
      }
      continue;
    }
    if (world.temperament === "genius") {
      if (world.t < 20) {
        if (unit.kind === "destroyer") setMove(unit, 1000, 120);
        else if (unit.kind === "battleship") setMove(unit, 1160, 760);
        else if (unit.kind === "supply") setMove(unit, 1460, 700);
        else if (unit.kind === "carrier") unit.order = "escort";
        else setMove(unit, 1120, 450);
      } else if (unit.kind === "supply") {
        unit.order = "retreat";
      } else if (unit.kind === "cruiser") {
        unit.order = "flank";
        unit.focusId = null;
      } else if (unit.kind === "carrier") {
        unit.order = "escort";
      } else {
        unit.order = "charge";
        unit.focusId = (pSup ?? pFlag)?.id ?? null;
      }
      continue;
    }
    if (unit.kind === "supply") setMove(unit, 1380, 740);
    else if (unit.kind === "destroyer") {
      unit.order = ownSup ? "escort" : "charge";
      unit.focusId = null;
    } else if (unit.kind === "carrier") unit.order = "escort";
    else if (unit.kind === "cruiser") setMove(unit, 1040, unit.y);
    else if (pFlag) {
      unit.order = "charge";
      unit.focusId = pFlag.id;
    }
  }
  world.advice = adviceFor(world);
}

function setMove(unit: Unit, x: number, y: number) {
  unit.order = "move";
  unit.destX = x;
  unit.destY = y;
  unit.focusId = null;
}

function adviceFor(world: World): string {
  const mine = living(world, world.playerSide);
  const foeSide: Side = world.playerSide === "empire" ? "republic" : "empire";
  const foe = living(world, foeSide);
  const flag = mine.find((u) => u.flagship);
  const sup = mine.find((u) => u.kind === "supply");
  const foeSup = foe.find((u) => u.kind === "supply");
  const foeBody = foe.filter((u) => u.kind !== "fortress");
  const c = centroid(foeBody);
  if (flag && flag.hp / flag.maxHp < 0.3) return "기함";
  if (!sup) return "보급";
  if (foe.some((f) => f.kind === "destroyer" && dist(f.x, f.y, sup.x, sup.y) < 260)) return "보급";
  if (world.temperament === "noble" && c && c.x < 1000) return "유인";
  if (world.temperament === "genius" && world.t < 20) return "숨김";
  if (world.temperament === "orthodox" && foe.some((f) => f.kind === "fortress")) return "우회";
  if (foeSup) return "곡창";
  return "";
}

function refreshWords(world: World) {
  const mine = living(world, world.playerSide);
  const combat = mine.filter((u) => u.kind !== "supply");
  const sup = mine.find((u) => u.kind === "supply");
  if (!sup) world.supplyWord = "바닥";
  else if (combat.length === 0) world.supplyWord = "넉넉";
  else {
    const near = combat.filter((u) => dist(u.x, u.y, sup.x, sup.y) < 300).length;
    world.supplyWord = near >= combat.length * 0.5 ? "넉넉" : "보통";
  }
  if (combat.length === 0) world.lineWord = "깨짐";
  else {
    const ratio = combat.reduce((s, u) => s + u.hp / u.maxHp, 0) / combat.length;
    world.lineWord = ratio > 0.72 ? "튼튼" : ratio > 0.45 ? "흔들" : "깨짐";
  }
  world.phaseWord = world.t < 26 ? "시작" : world.t < 70 ? "싸움" : "끝";
  if (!world.advice) world.advice = adviceFor(world);
}

function fadeJuice(world: World, dt: number) {
  world.trauma = Math.max(0, world.trauma - dt * 0.85);
  for (const unit of world.units) {
    unit.flash = Math.max(0, unit.flash - dt);
    if (unit.hp <= 0) unit.wreck = Math.max(0, unit.wreck - dt);
  }
  for (const shot of world.shots) shot.life -= dt;
  world.shots = world.shots.filter((s) => s.life > 0);
  for (const p of world.particles) {
    p.life -= dt;
    p.x += p.vx * dt;
    p.y += p.vy * dt;
  }
  world.particles = world.particles.filter((p) => p.life > 0);
  for (const f of world.floaters) {
    f.life -= dt;
    f.y -= 18 * dt;
  }
  world.floaters = world.floaters.filter((f) => f.life > 0);
  for (const burst of world.bursts) burst.life -= dt;
  world.bursts = world.bursts.filter((burst) => burst.life > 0);
}

function living(world: World, side: Side) {
  return world.units.filter((u) => u.side === side && u.hp > 0);
}

function nearest(from: { x: number; y: number }, list: Unit[]) {
  let best: Unit | undefined;
  let bestD = Infinity;
  for (const unit of list) {
    const d = dist(from.x, from.y, unit.x, unit.y);
    if (d < bestD) {
      bestD = d;
      best = unit;
    }
  }
  return best;
}

function centroid(list: Unit[]) {
  if (list.length === 0) return null;
  const x = list.reduce((s, u) => s + u.x, 0) / list.length;
  const y = list.reduce((s, u) => s + u.y, 0) / list.length;
  return { x, y };
}

function clamp(n: number, a: number, b: number) {
  return Math.max(a, Math.min(b, n));
}

export function snapshotRoster(world: World): RosterUnit[] {
  return world.units
    .filter((u) => u.side === world.playerSide && u.kind !== "fortress")
    .map((u) => ({
      id: u.id,
      name: u.name,
      kind: u.kind,
      hp: Math.max(0, u.hp),
      maxHp: u.maxHp,
      flagship: u.flagship,
    }));
}
