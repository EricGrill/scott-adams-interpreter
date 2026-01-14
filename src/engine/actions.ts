import { GameState, GameData } from './types';

export type PrintFn = (text: string) => void;

// Conditions return true if the condition is met
type ConditionFn = (state: GameState, data: GameData, arg: number) => boolean;

const conditions: Record<number, ConditionFn> = {
  0: () => true, // Parameter (always true, arg is just data)
  1: (s, d, n) => s.itemLocations[n] === s.currentRoom, // Item N is in current room
  2: (s, d, n) => s.itemLocations[n] === -1, // Item N is carried (inventory = -1)
  3: (s, d, n) => s.itemLocations[n] === s.currentRoom || s.itemLocations[n] === -1, // Item here or carried
  4: (s, d, n) => s.currentRoom === n, // In room N
  5: (s, d, n) => s.itemLocations[n] !== s.currentRoom, // Item N not in room
  6: (s, d, n) => s.itemLocations[n] !== -1, // Item N not carried
  7: (s, d, n) => s.currentRoom !== n, // Not in room N
  8: (s, d, n) => s.flags[n] === true, // Flag N is set
  9: (s, d, n) => s.flags[n] === false, // Flag N is clear
  10: (s) => s.itemLocations.some(loc => loc === -1), // Carrying something
  11: (s) => !s.itemLocations.some(loc => loc === -1), // Carrying nothing
  12: (s, d, n) => s.itemLocations[n] !== s.currentRoom && s.itemLocations[n] !== -1, // Item not here or carried
  13: (s, d, n) => s.itemLocations[n] !== 0, // Item N is somewhere (not room 0 = destroyed)
  14: (s, d, n) => s.itemLocations[n] === 0, // Item N is nowhere (destroyed)
  15: (s, d, n) => s.counters[0] <= n, // Counter 0 <= N
  16: (s, d, n) => s.counters[0] > n, // Counter 0 > N
  17: (s, d, n) => s.itemLocations[n] === d.items[n].startingRoom, // Item in original location
  18: (s, d, n) => s.itemLocations[n] !== d.items[n].startingRoom, // Item not in original location
  19: (s, d, n) => s.counters[0] === n, // Counter 0 equals N
};

export function checkCondition(code: number, arg: number, state: GameState, data: GameData): boolean {
  const handler = conditions[code];
  if (!handler) {
    console.warn(`Unknown condition code: ${code}`);
    return true;
  }
  return handler(state, data, arg);
}

// Commands mutate state
type CommandFn = (state: GameState, data: GameData, arg: number, print: PrintFn) => void;

const commands: Record<number, CommandFn> = {
  0: () => {}, // No-op
  52: (s, d, n, p) => p(d.messages[n]), // Print message N
  53: (s, d, n) => { s.itemLocations[n] = s.currentRoom; }, // Get item (but actually drop?)
  54: (s, d, n) => { s.itemLocations[n] = s.currentRoom; }, // Drop item in room
  55: (s, d, n) => { s.itemLocations[n] = 0; }, // Destroy item (room 0)
  56: (s, d, n) => { s.currentRoom = n; }, // Goto room N
  57: (s, d, n) => { s.itemLocations[n] = 0; }, // Remove item from game
  58: (s, d, n) => { s.flags[0] = n !== 0; }, // Set flag 0 to dark if n=0 (SETBIT0)
  59: (s, d, n) => { s.flags[n] = true; }, // Set flag N
  60: (s, d, n) => { s.flags[n] = false; }, // Clear flag N
  61: (s, d, n, p) => { s.isAlive = false; p("I'm dead..."); }, // Die
  62: (s, d, n) => { s.itemLocations[n] = d.items[n].startingRoom; }, // Put item in room N (arg is item)
  63: (s, d, n, p) => { s.gameOver = true; }, // Game over
  64: (s) => {}, // Look (describe room - handled in VM)
  65: (s) => { s.counters[0]--; }, // Decrement counter
  66: (s, d, n, p) => { p(`${s.counters[0]}`); }, // Print counter
  67: (s, d, n) => { s.counters[0] = n; }, // Set counter to N
  68: (s) => {
    const tmp = s.currentRoom;
    s.currentRoom = s.savedRoom;
    s.savedRoom = tmp;
  }, // Swap room with saved
  69: (s, d, n) => { s.counters[n] = s.counters[0]; }, // Select counter N
  70: (s, d, n) => { s.counters[0] += n; }, // Add N to counter
  71: (s, d, n) => { s.counters[0] -= n; }, // Subtract N from counter
  72: (s, d, n, p) => { p(d.nouns[n] || ''); }, // Echo noun
  73: (s, d, n, p) => { p(d.nouns[n] || ''); }, // Echo noun (same)
  74: (s, d, n, p) => { p('\n'); }, // Newline
  75: (s) => {
    const tmp = s.currentRoom;
    s.currentRoom = s.altRoom1;
    s.altRoom1 = tmp;
  }, // Swap with alt room 1
  76: (s) => {}, // Wait (no-op in modern implementation)
  77: (s, d, n) => {
    const tmp = s.itemLocations[n];
    s.itemLocations[n] = s.itemLocations[s.counters[0]];
    s.itemLocations[s.counters[0]] = tmp;
  }, // Swap item locations
  78: (s, d, n) => { s.continueExecuting = true; }, // Continue to next matching action
  79: (s, d, n) => { s.itemLocations[n] = -1; }, // Put item in inventory
  80: (s) => {
    const tmp = s.currentRoom;
    s.currentRoom = s.altRoom2;
    s.altRoom2 = tmp;
  }, // Swap with alt room 2
  81: (s) => { s.counters[0]++; }, // Increment counter
  82: (s) => { s.counters[0]--; }, // Decrement counter
  83: (s, d, n, p) => {}, // Print noun (handled in VM)
  84: (s) => { s.lightRemaining = s.counters[0]; }, // Set light time from counter
  85: (s) => { s.counters[0] = s.lightRemaining; }, // Get light time into counter
  86: (s, d, n) => { s.itemLocations[n] = s.currentRoom; }, // Drop item here
  87: (s, d, n) => { s.flags[n] = true; }, // Set flag N (same as 59)
  88: (s, d, n) => { s.flags[n] = false; }, // Clear flag N (same as 60)
  89: (s) => {}, // Refill lamp (no-op, handled via counters)
};

export function executeCommand(
  code: number,
  arg: number,
  state: GameState,
  data: GameData,
  print: PrintFn
): void {
  // Commands 1-51 are shortcuts for printing messages 1-51
  if (code >= 1 && code <= 51) {
    print(data.messages[code]);
    return;
  }

  const handler = commands[code];
  if (!handler) {
    console.warn(`Unknown command code: ${code}`);
    return;
  }
  handler(state, data, arg, print);
}
