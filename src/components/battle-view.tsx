import { useEffect, useRef, useState } from "react";
import { ART, FIGHTERS, ORDER_ART, SHIPS } from "@/game/art";
import { playCue, unlockAudio } from "@/game/audio";
import { battleInfo } from "@/game/content";
import type { OrderName, RosterUnit, Side } from "@/game/types";
import {
  ORDER_LABEL,
  SHIP_DRAW,
  STATS,
  WORLD_H,
  WORLD_W,
  command,
  createWorld,
  snapshotRoster,
  stepWorld,
  type Unit,
  type World,
} from "@/game/sim";

const VIEW_W = 1040;

const ORDERS: OrderName[] = ["move", "charge", "flank", "retreat", "escort"];

const STARS = Array.from({ length: 80 }, (_, i) => ({
  x: (i * 97) % WORLD_W,
  y: (i * 53) % WORLD_H,
  r: (i % 3) * 0.5 + 0.4,
}));

const images = new Map<string, HTMLImageElement>();

function sprite(src: string) {
  let img = images.get(src);
  if (!img) {
    img = new Image();
    img.decoding = "async";
    img.src = src;
    images.set(src, img);
  }
  return img;
}

interface Chip {
  id: string;
  name: string;
  kind: Unit["kind"];
  hp: number;
  maxHp: number;
  flagship: boolean;
  order: OrderName;
  side: Side;
  player: boolean;
}

interface Hud {
  logs: string[];
  advice: string;
  supply: string;
  line: string;
  phase: string;
  over: World["over"];
  units: Chip[];
}

export function BattleView({
  roster,
  side,
  battleIndex,
  wins,
  ambition,
  onFinish,
}: {
  roster: RosterUnit[];
  side: Side;
  battleIndex: number;
  wins: number;
  ambition: boolean;
  onFinish: (result: { outcome: "win" | "loss"; roster: RosterUnit[]; flagshipDown: boolean }) => void;
}) {
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const worldRef = useRef<World | null>(null);
  const selectedRef = useRef<string | null>(null);
  const pausedRef = useRef(false);
  const hasteRef = useRef(false);
  const finished = useRef(false);
  const camRef = useRef({ x: 800, y: 450, drag: false, moved: false, px: 0, py: 0 });
  const info = battleInfo(side, battleIndex);
  const [hud, setHud] = useState<Hud | null>(null);
  const [selected, setSelected] = useState<string | null>(null);
  const [paused, setPaused] = useState(false);
  const [haste, setHaste] = useState(false);
  const accent = side === "empire" ? "border-gold" : "border-steel";

  useEffect(() => {
    selectedRef.current = selected;
  }, [selected]);
  useEffect(() => {
    const onKey = (event: KeyboardEvent) => {
      const world = worldRef.current;
      if (!world || world.over) return;
      if (event.key === " ") {
        event.preventDefault();
        setPaused((value) => !value);
        return;
      }
      const next: Record<string, OrderName> = {
        "1": "move",
        "2": "charge",
        "3": "flank",
        "4": "retreat",
        "5": "escort",
      };
      const orderName = next[event.key];
      if (!orderName || !selectedRef.current) return;
      command(world, selectedRef.current, orderName);
      playCue("order");
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, []);
  useEffect(() => {
    pausedRef.current = paused;
  }, [paused]);
  useEffect(() => {
    hasteRef.current = haste;
  }, [haste]);

  useEffect(() => {
    const reduce = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    const world = createWorld({
      roster,
      side,
      battleIndex,
      wins,
      ambition,
      temperament: info.temperament,
    });
    worldRef.current = world;
    const mine = world.units.filter((u) => u.side === side && u.kind !== "fortress");
    if (mine.length) {
      camRef.current.x = 800;
      camRef.current.y = mine.reduce((s, u) => s + u.y, 0) / mine.length;
    }
    const flag = world.units.find((u) => u.side === side && u.flagship);
    if (flag) {
      selectedRef.current = flag.id;
      setSelected(flag.id);
    }
    const canvas = canvasRef.current;
    if (!canvas) return;
    let raf = 0;
    let last = performance.now();
    let acc = 0;
    let hudAcc = 0;
    let dead = false;
    const publish = () => {
      if (dead) return;
      setHud({
        logs: world.logs.slice(0, 3),
        advice: world.advice,
        supply: world.supplyWord,
        line: world.lineWord,
        phase: world.phaseWord,
        over: world.over,
        units: world.units
          .filter((u) => u.side === side)
          .map((u) => ({
            id: u.id,
            name: u.name,
            kind: u.kind,
            hp: u.hp,
            maxHp: u.maxHp,
            flagship: u.flagship,
            order: u.order,
            side: u.side,
            player: true,
          })),
      });
    };
    publish();
    const frame = (now: number) => {
      if (dead) return;
      const dt = Math.min(0.05, (now - last) / 1000);
      last = now;
      if (!pausedRef.current) {
        acc += dt * (hasteRef.current ? 1.65 : 1);
        while (acc >= 1 / 60) {
          stepWorld(world, 1 / 60);
          acc -= 1 / 60;
        }
      }
      while (world.sfx.length) {
        const cue = world.sfx.shift();
        if (cue) playCue(cue);
      }
      draw(canvas, world, selectedRef.current, reduce, info.map, camRef.current);
      hudAcc += dt;
      if (hudAcc > 0.25) {
        hudAcc = 0;
        publish();
      }
      if (world.over && !finished.current) {
        finished.current = true;
        const snap = snapshotRoster(world);
        const outcome = world.over;
        const flagshipDown = snap.some((u) => u.flagship && u.hp <= 0);
        window.setTimeout(() => {
          if (!dead) onFinish({ outcome, roster: snap, flagshipDown });
        }, 1100);
      }
      raf = requestAnimationFrame(frame);
    };
    raf = requestAnimationFrame(frame);
    return () => {
      dead = true;
      cancelAnimationFrame(raf);
    };
    // The battle instance is created once per mount.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  const selectedUnit = hud?.units.find((u) => u.id === selected);

  function clampCam(cssW: number, cssH: number) {
    const cam = camRef.current;
    const scale = cssW / VIEW_W;
    const viewH = cssH / scale;
    const halfW = VIEW_W / 2;
    cam.x = Math.max(halfW, Math.min(WORLD_W - halfW, cam.x));
    if (viewH >= WORLD_H) cam.y = WORLD_H / 2;
    else cam.y = Math.max(viewH / 2, Math.min(WORLD_H - viewH / 2, cam.y));
  }

  function onDown(e: React.PointerEvent<HTMLCanvasElement>) {
    unlockAudio();
    const cam = camRef.current;
    cam.drag = true;
    cam.moved = false;
    cam.px = e.clientX;
    cam.py = e.clientY;
    e.currentTarget.setPointerCapture(e.pointerId);
  }

  function onMove(e: React.PointerEvent<HTMLCanvasElement>) {
    const cam = camRef.current;
    if (!cam.drag) return;
    const dx = e.clientX - cam.px;
    const dy = e.clientY - cam.py;
    if (Math.hypot(dx, dy) > 10) cam.moved = true;
    const rect = e.currentTarget.getBoundingClientRect();
    const scale = rect.width / VIEW_W;
    cam.x -= dx / scale;
    cam.y -= dy / scale;
    cam.px = e.clientX;
    cam.py = e.clientY;
    clampCam(rect.width, rect.height);
  }

  function onUp(e: React.PointerEvent<HTMLCanvasElement>) {
    const cam = camRef.current;
    const moved = cam.moved;
    cam.drag = false;
    if (!moved) pointer(e);
  }

  function pointer(e: React.PointerEvent<HTMLCanvasElement>) {
    unlockAudio();
    const world = worldRef.current;
    const canvas = canvasRef.current;
    if (!world || !canvas || world.over) return;
    const rect = canvas.getBoundingClientRect();
    const scale = rect.width / VIEW_W;
    const ox = rect.width / 2 - camRef.current.x * scale;
    const oy = rect.height / 2 - camRef.current.y * scale;
    const x = (e.clientX - rect.left - ox) / scale;
    const y = (e.clientY - rect.top - oy) / scale;
    const minR = 56 / Math.max(scale, 0.2);
    let hit: Unit | null = null;
    for (const unit of world.units) {
      if (unit.hp <= 0) continue;
      const r = Math.max(STATS[unit.kind].radius + 8, minR);
      if (Math.hypot(unit.x - x, unit.y - y) <= r) hit = unit;
    }
    if (hit && hit.side === side && hit.kind !== "fortress") {
      setSelected(hit.id);
      return;
    }
    if (hit && hit.side !== side && selectedRef.current) {
      command(world, selectedRef.current, "charge", { x: hit.x, y: hit.y }, hit.id);
      playCue("order");
      return;
    }
    if (selectedRef.current) {
      command(world, selectedRef.current, "move", { x, y }, null);
      playCue("order");
    }
  }

  function order(next: OrderName) {
    unlockAudio();
    const world = worldRef.current;
    if (!world || !selectedRef.current) return;
    command(world, selectedRef.current, next);
    playCue("order");
  }

  return (
    <section className="flex h-full flex-col bg-bg select-none">
      <header className="flex shrink-0 items-center gap-2 border-b border-line px-3 pt-[max(0.4rem,env(safe-area-inset-top))] pb-2">
        <img src={info.portrait} alt="" className="size-11 rounded-full border border-line object-cover" />
        <div className="min-w-0 flex-1">
          <p className="truncate text-sm text-gold">{info.place}</p>
          <p className="truncate text-sm text-fg">{info.enemyName}</p>
          <span className="mt-1 flex items-center gap-2">
            <img
              src={SHIPS[side].supply}
              alt=""
              className={`h-5 w-4 object-contain ${hud?.supply === "바닥" ? "opacity-30" : hud?.supply === "보통" ? "opacity-60" : ""}`}
            />
            <span className="flex gap-1">
              {[0, 1, 2].map((i) => (
                <span
                  key={i}
                  className={`h-1.5 w-4 ${i < (hud?.line === "튼튼" ? 3 : hud?.line === "흔들" ? 2 : 1) ? "bg-gold" : "bg-line"}`}
                />
              ))}
            </span>
          </span>
        </div>
        <button
          type="button"
          className={`size-12 shrink-0 border object-cover ${haste ? "border-gold" : "border-line"}`}
          onClick={() => {
            unlockAudio();
            setHaste((v) => !v);
          }}
        >
          <img src={ART.haste} alt="배속" className="size-full object-cover" />
        </button>
        <button
          type="button"
          className={`size-12 shrink-0 border object-cover ${paused ? "border-gold" : "border-line"}`}
          onClick={() => {
            unlockAudio();
            setPaused((v) => !v);
          }}
        >
          <img src={ART.pause} alt="정지" className="size-full object-cover" />
        </button>
      </header>
      <div className="relative min-h-0 flex-1">
        <canvas
          ref={canvasRef}
          className="h-full w-full touch-none"
          onPointerDown={onDown}
          onPointerMove={onMove}
          onPointerUp={onUp}
          onPointerCancel={onUp}
          onContextMenu={(event) => event.preventDefault()}
        />
        {hud?.over ? (
          <div className="pointer-events-none absolute inset-0 flex items-center justify-center bg-bg/50 px-6">
          <img src={hud.over === "win" ? ART.flash : ART.boom} alt="" className="h-40 w-40 object-contain" />
          </div>
        ) : null}
        {paused && !hud?.over ? (
          <div className="pointer-events-none absolute inset-0 flex items-center justify-center px-6">
            <img src={ART.pause} alt="" className="h-24 w-24 object-cover" />
          </div>
        ) : null}
      </div>
      <footer className="flex shrink-0 flex-col gap-2 border-t border-line bg-surface px-3 pt-2 pb-[max(0.6rem,env(safe-area-inset-bottom))]">
        <div className="flex gap-2 overflow-x-auto pb-1">
          {hud?.units.map((unit) => {
            const dead = unit.hp <= 0;
            const on = unit.id === selected;
            return (
              <button
                key={unit.id}
                type="button"
                disabled={dead || unit.kind === "fortress"}
                onClick={() => setSelected(unit.id)}
                className={`flex w-28 shrink-0 flex-col items-center border px-1 py-1 ${on ? accent : "border-line"} ${dead ? "opacity-40" : ""}`}
              >
                <img src={SHIPS[side][unit.kind]} alt="" className="h-16 w-12 object-contain" />
                <span className="mt-1 h-1.5 w-full bg-line">
                  <span
                    className={`block h-full ${unit.hp / unit.maxHp > 0.45 ? "bg-gold" : "bg-ember"}`}
                    style={{ width: `${Math.max(0, Math.min(1, unit.hp / unit.maxHp)) * 100}%` }}
                  />
                </span>
                <span className="w-full truncate text-center text-xs text-fg">{unit.name}</span>
              </button>
            );
          })}
        </div>
        <div className="grid grid-cols-5 gap-1.5">
          {ORDERS.map((name) => (
            <button
              key={name}
              type="button"
              disabled={!selectedUnit || selectedUnit.hp <= 0 || selectedUnit.kind === "fortress"}
              onClick={() => order(name)}
              className={`min-h-16 border p-0 ${selectedUnit?.order === name ? "border-gold" : "border-line"}`}
            >
              <img src={ORDER_ART[name]} alt={ORDER_LABEL[name]} className="h-16 w-full object-cover" />
            </button>
          ))}
        </div>
        <p className="truncate font-display text-xs text-muted">{hud?.logs[0]}</p>
      </footer>
    </section>
  );
}

function draw(
  canvas: HTMLCanvasElement,
  world: World,
  selected: string | null,
  reduce: boolean,
  mapSrc: string,
  cam: { x: number; y: number },
) {
  const rect = canvas.getBoundingClientRect();
  const dpr = Math.min(window.devicePixelRatio || 1, 2);
  const w = Math.max(1, Math.floor(rect.width * dpr));
  const h = Math.max(1, Math.floor(rect.height * dpr));
  if (canvas.width !== w || canvas.height !== h) {
    canvas.width = w;
    canvas.height = h;
  }
  const ctx = canvas.getContext("2d");
  if (!ctx) return;
  const shake = reduce ? 0 : world.trauma * world.trauma;
  const scale = w / VIEW_W;
  const ox = w / 2 - cam.x * scale + Math.sin(world.t * 37) * 16 * shake;
  const oy = h / 2 - cam.y * scale + Math.cos(world.t * 29) * 12 * shake;
  ctx.setTransform(1, 0, 0, 1, 0, 0);
  ctx.fillStyle = "#07080d";
  ctx.fillRect(0, 0, w, h);
  ctx.setTransform(scale, 0, 0, scale, ox, oy);
  const map = sprite(mapSrc);
  if (map.complete && map.naturalWidth) {
    ctx.globalAlpha = 0.55;
    ctx.drawImage(map, 0, 0, WORLD_W, WORLD_H);
    ctx.globalAlpha = 1;
  }
  for (const star of STARS) {
    ctx.fillStyle = "#f3ead8";
    ctx.globalAlpha = 0.35;
    ctx.fillRect(star.x, star.y, star.r, star.r);
  }
  ctx.globalAlpha = 1;
  for (const unit of world.units) {
    if (unit.kind === "supply" && unit.hp > 0) {
      ctx.beginPath();
      ctx.arc(unit.x, unit.y, 300, 0, Math.PI * 2);
      ctx.strokeStyle = unit.side === "empire" ? "rgba(212,179,106,0.28)" : "rgba(142,180,212,0.28)";
      ctx.lineWidth = 1.5;
      ctx.stroke();
    }
  }
  const sel = world.units.find((u) => u.id === selected && u.hp > 0);
  if (sel) {
    ctx.beginPath();
    ctx.moveTo(sel.x, sel.y);
    ctx.lineTo(sel.destX, sel.destY);
    ctx.strokeStyle = "rgba(243,234,216,0.45)";
    ctx.setLineDash([8, 8]);
    ctx.stroke();
    ctx.setLineDash([]);
  }
  const bolt = sprite(ART.bolt);
  const flash = sprite(ART.flash);
  for (const shot of world.shots) {
    const p = 1 - shot.life / 0.16;
    const x = shot.x + (shot.tx - shot.x) * p;
    const y = shot.y + (shot.ty - shot.y) * p;
    const ang = Math.atan2(shot.tx - shot.x, -(shot.ty - shot.y));
    ctx.save();
    ctx.translate(x, y);
    ctx.rotate(ang);
    if (bolt.complete && bolt.naturalWidth) {
      const dh = 34;
      const dw = dh * (bolt.naturalWidth / bolt.naturalHeight);
      ctx.drawImage(bolt, -dw / 2, -dh / 2, dw, dh);
    } else {
      ctx.strokeStyle = shot.side === "empire" ? "#d4b36a" : "#8eb4d4";
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.moveTo(0, 10);
      ctx.lineTo(0, -10);
      ctx.stroke();
    }
    ctx.restore();
    if (flash.complete && flash.naturalWidth && p < 0.35) {
      ctx.save();
      ctx.translate(shot.x, shot.y);
      ctx.globalAlpha = 1 - p / 0.35;
      ctx.drawImage(flash, -16, -16, 32, 32);
      ctx.restore();
    }
  }
  for (const unit of world.units) {
    if (unit.hp <= 0 && unit.wreck <= 0) continue;
    paintUnit(ctx, unit, unit.id === selected);
    if (unit.kind === "carrier" && unit.hp > 0) {
      const wing = sprite(FIGHTERS[unit.side]);
      for (let i = 0; i < 3; i += 1) {
        const a = world.t * 1.4 + i * 2.1;
        const fx = unit.x + Math.cos(a) * 46;
        const fy = unit.y + Math.sin(a) * 28;
        ctx.save();
        ctx.translate(fx, fy);
        ctx.rotate(a + Math.PI / 2);
        if (wing.complete && wing.naturalWidth) {
          const dw = 22;
          const dh = 22 * (wing.naturalHeight / wing.naturalWidth);
          ctx.drawImage(wing, -dw / 2, -dh / 2, dw, dh);
        }
        ctx.restore();
      }
    }
  }
  for (const particle of world.particles) {
    ctx.globalAlpha = Math.max(0, particle.life / particle.max);
    ctx.fillStyle = particle.gold ? "#d4b36a" : "#8eb4d4";
    ctx.beginPath();
    ctx.arc(particle.x, particle.y, 2.2, 0, Math.PI * 2);
    ctx.fill();
  }
  const boom = sprite(ART.boom);
  for (const burst of world.bursts) {
    const k = burst.life / burst.max;
    ctx.globalAlpha = Math.sin(Math.min(1, k) * Math.PI);
    const size = burst.size * (1.15 - k * 0.35);
    if (boom.complete && boom.naturalWidth) {
      const dh = size;
      const dw = size * (boom.naturalWidth / boom.naturalHeight);
      ctx.drawImage(boom, burst.x - dw / 2, burst.y - dh / 2, dw, dh);
    }
  }
  ctx.globalAlpha = 1;
  ctx.font = "600 18px 'Nanum Myeongjo', serif";
  ctx.textAlign = "center";
  for (const floater of world.floaters) {
    ctx.globalAlpha = Math.max(0, floater.life);
    ctx.fillStyle = "#f3ead8";
    ctx.fillText(floater.text, floater.x, floater.y);
  }
  ctx.globalAlpha = 1;
}

function paintUnit(ctx: CanvasRenderingContext2D, unit: Unit, selected: boolean) {
  ctx.save();
  ctx.translate(unit.x, unit.y);
  if (unit.hp <= 0) ctx.globalAlpha = Math.max(0.15, unit.wreck / 1.5) * 0.45;
  ctx.rotate(unit.heading);
  const src = unit.hp <= 0 ? ART.wreck : SHIPS[unit.side][unit.kind];
  const img = sprite(src);
  const max = SHIP_DRAW[unit.kind];
  if (img.complete && img.naturalWidth > 0) {
    const aspect = img.naturalWidth / img.naturalHeight;
    const dh = max;
    const dw = max * aspect;
    ctx.drawImage(img, -dw / 2, -dh / 2, dw, dh);
  } else {
    const r = STATS[unit.kind].radius;
    ctx.fillStyle = unit.side === "empire" ? "#d4b36a" : "#8eb4d4";
    ctx.beginPath();
    ctx.moveTo(0, -r);
    ctx.lineTo(r * 0.7, r);
    ctx.lineTo(-r * 0.7, r);
    ctx.closePath();
    ctx.fill();
  }
  ctx.restore();
  if (unit.hp <= 0) return;
  const ring = STATS[unit.kind].radius + 14;
  ctx.beginPath();
  ctx.strokeStyle = unit.side === "empire" ? "#d4b36a" : "#8eb4d4";
  ctx.globalAlpha = 0.85;
  ctx.lineWidth = selected ? 3 : 1.5;
  ctx.arc(
    unit.x,
    unit.y,
    ring,
    -Math.PI / 2,
    -Math.PI / 2 + (unit.hp / unit.maxHp) * Math.PI * 2,
  );
  ctx.stroke();
  ctx.globalAlpha = 1;
  if (unit.flash > 0) {
    ctx.beginPath();
    ctx.strokeStyle = "#f3ead8";
    ctx.lineWidth = 2;
    ctx.arc(unit.x, unit.y, ring + 4, 0, Math.PI * 2);
    ctx.stroke();
  }
}
