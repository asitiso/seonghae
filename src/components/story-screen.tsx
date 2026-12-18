import type { SceneView } from "@/game/content";
import { SHIPS } from "@/game/art";
import type { RosterUnit, Side } from "@/game/types";

export function StoryScreen({
  scene,
  roster,
  side,
  onContinue,
  onChoice,
}: {
  scene: SceneView;
  roster?: RosterUnit[];
  side?: Side;
  onContinue?: () => void;
  onChoice?: (id: string) => void;
}) {
  return (
    <article className="flex h-full flex-col bg-bg">
      <div className="relative min-h-0 flex-1">
        <img src={scene.art} alt="" className="absolute inset-0 h-full w-full object-cover" />
        {scene.portrait ? (
          <img
            src={scene.portrait}
            alt=""
            className="absolute bottom-3 left-3 size-20 rounded-full border-2 border-gold object-cover"
          />
        ) : null}
        {scene.title ? (
          <p className="absolute right-3 bottom-3 bg-bg/80 px-2 py-1 text-sm text-fg">{scene.title}</p>
        ) : null}
      </div>
      {roster && side ? (
        <div className="flex gap-2 overflow-x-auto border-t border-line bg-bg px-3 py-2">
          {roster.map((unit) => (
            <img
              key={unit.id}
              src={SHIPS[side][unit.kind]}
              alt={unit.name}
              className={`h-16 w-10 shrink-0 object-contain ${unit.hp <= 0 ? "opacity-30" : ""}`}
            />
          ))}
        </div>
      ) : null}
      <div className="grid shrink-0 grid-cols-2 gap-2 px-3 pt-2 pb-[max(0.75rem,env(safe-area-inset-bottom))]">
        {scene.choices?.map((choice) => (
          <button key={choice.id} type="button" onClick={() => onChoice?.(choice.id)} className="min-h-28">
            <img src={choice.image} alt={choice.label} className="aspect-square w-full object-cover" />
          </button>
        ))}
        {scene.primary ? (
          <button
            type="button"
            onClick={onContinue}
            className="col-span-2 min-h-14 bg-gold text-base text-bg"
          >
            {scene.primary.label}
          </button>
        ) : null}
      </div>
    </article>
  );
}
