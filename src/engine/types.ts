export interface GameHeader {
  unknown: number;
  numItems: number;
  numActions: number;
  numWords: number;
  numRooms: number;
  maxCarry: number;
  startRoom: number;
  numTreasures: number;
  wordLength: number;
  lightTime: number;
  numMessages: number;
  treasureRoom: number;
}

export interface Room {
  description: string;
  exits: [number, number, number, number, number, number]; // N,S,E,W,U,D
}

export interface Item {
  description: string;
  startingRoom: number;
  noun?: string;
}

export interface Action {
  vocab: number;
  conditions: number[];
  commands: number[];
}

export interface GameState {
  currentRoom: number;
  itemLocations: number[];
  flags: boolean[];
  counters: number[];
  savedRoom: number;
  altRoom1: number;
  altRoom2: number;
  lightRemaining: number;
  isAlive: boolean;
  gameOver: boolean;
  continueExecuting: boolean;
}

export interface GameData {
  header: GameHeader;
  actions: Action[];
  verbs: string[];
  nouns: string[];
  rooms: Room[];
  items: Item[];
  messages: string[];
}
