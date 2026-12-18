export type Side = "empire" | "republic";

export type Kind =
  | "battleship"
  | "cruiser"
  | "destroyer"
  | "carrier"
  | "supply"
  | "fortress";

export type OrderName = "move" | "charge" | "flank" | "retreat" | "escort";

export type Temperament = "orthodox" | "genius" | "noble";

export interface RosterUnit {
  id: string;
  name: string;
  kind: Kind;
  hp: number;
  maxHp: number;
  flagship: boolean;
}

export interface GameState {
  side: Side;
  battleIndex: number;
  wins: number;
  mercy: boolean | null;
  ambition: boolean | null;
  officerFallen: boolean;
  lastWon: boolean | null;
  roster: RosterUnit[];
  sceneId: string;
  mode: "story" | "battle" | "ending";
  endingId: string | null;
}
