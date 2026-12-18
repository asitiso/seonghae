import type { Kind, Side } from "@/game/types";

export const ART = {
  title: "/art/title.jpg",
  map: "/art/map.jpg",
  mapGate: "/art/map-gate.jpg",
  mapNebula: "/art/map-nebula.jpg",
  mapCrown: "/art/map-crown.jpg",
  cassian: "/art/cassian.jpg",
  seran: "/art/seran.jpg",
  elian: "/art/elian.jpg",
  ian: "/art/ian.jpg",
  orthodox: "/art/admiral-orthodox.jpg",
  genius: "/art/admiral-genius.jpg",
  noble: "/art/admiral-noble.jpg",
  gate: "/art/scene-gate.jpg",
  nebula: "/art/scene-nebula.jpg",
  crown: "/art/scene-crown.jpg",
  empty: "/art/scene-empty.jpg",
  truce: "/art/scene-truce.jpg",
  quiet: "/art/scene-quiet.jpg",
  blaze: "/art/scene-blaze.jpg",
  silent: "/art/scene-silent.jpg",
  bridgeGold: "/art/bridge-gold.jpg",
  bridgeBlue: "/art/bridge-blue.jpg",
  bolt: "/art/bolt.png",
  boom: "/art/boom.png",
  wreck: "/art/wreck.png",
  flash: "/art/flash.png",
  edge: "/art/talk-edge.jpg",
  hide: "/art/talk-hide.jpg",
  lure: "/art/talk-lure.jpg",
  push: "/art/talk-push.jpg",
  spare: "/art/talk-spare.jpg",
  chase: "/art/talk-chase.jpg",
  mercy: "/art/talk-mercy.jpg",
  pause: "/art/order-pause.jpg",
  haste: "/art/order-haste.jpg",
} as const;

export const ORDER_ART = {
  move: "/art/order-move.jpg",
  charge: "/art/order-charge.jpg",
  flank: "/art/order-flank.jpg",
  retreat: "/art/order-retreat.jpg",
  escort: "/art/order-escort.jpg",
} as const;

export const SHIPS: Record<Side, Record<Kind, string>> = {
  empire: {
    battleship: "/art/ship-empire-battleship.png",
    cruiser: "/art/ship-empire-cruiser.png",
    destroyer: "/art/ship-empire-destroyer.png",
    carrier: "/art/ship-empire-carrier.png",
    supply: "/art/ship-empire-supply.png",
    fortress: "/art/ship-empire-fortress.png",
  },
  republic: {
    battleship: "/art/ship-republic-battleship.png",
    cruiser: "/art/ship-republic-cruiser.png",
    destroyer: "/art/ship-republic-destroyer.png",
    carrier: "/art/ship-republic-carrier.png",
    supply: "/art/ship-republic-supply.png",
    fortress: "/art/ship-republic-fortress.png",
  },
};

export const FIGHTERS: Record<Side, string> = {
  empire: "/art/fighter-empire.png",
  republic: "/art/fighter-republic.png",
};
