# SAA VM Implementation Plan

> **For Claude:** REQUIRED SUB-SKILL: Use superpowers:executing-plans to implement this plan task-by-task.

**Goal:** Build a working web-based interpreter for Scott Adams text adventures with CRT terminal aesthetics.

**Architecture:** Next.js App Router with a framework-agnostic TypeScript engine. The engine parses DAT/SAO files and executes actions. React components render a nostalgic terminal UI.

**Tech Stack:** Next.js 14, React 18, TypeScript 5, localStorage for saves

---

## Task 1: Initialize Next.js Project

**Files:**
- Create: `package.json`
- Create: `tsconfig.json`
- Create: `next.config.js`
- Create: `src/app/layout.tsx`
- Create: `src/app/page.tsx`
- Create: `src/app/globals.css`

**Step 1: Initialize Next.js with TypeScript**

Run:
```bash
npx create-next-app@latest . --typescript --tailwind=no --eslint=no --app --src-dir --import-alias="@/*" --use-npm
```

Accept defaults when prompted.

**Step 2: Verify it runs**

Run: `npm run dev`
Expected: Server starts at http://localhost:3000

**Step 3: Clean up boilerplate**

Replace `src/app/page.tsx` with:
```tsx
export default function Home() {
  return (
    <main>
      <h1>SAA VM</h1>
    </main>
  );
}
```

Replace `src/app/globals.css` with:
```css
* {
  box-sizing: border-box;
  margin: 0;
  padding: 0;
}

html, body {
  height: 100%;
  background: #0a0a0a;
  color: #33ff33;
}
```

**Step 4: Commit**

```bash
git add -A
git commit -m "feat: initialize Next.js project"
```

---

## Task 2: Create Engine Types

**Files:**
- Create: `src/engine/types.ts`

**Step 1: Write the type definitions**

Create `src/engine/types.ts`:
```typescript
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
```

**Step 2: Verify TypeScript compiles**

Run: `npx tsc --noEmit`
Expected: No errors

**Step 3: Commit**

```bash
git add src/engine/types.ts
git commit -m "feat: add engine type definitions"
```

---

## Task 3: Build the Parser

**Files:**
- Create: `src/engine/parser.ts`

**Step 1: Write the tokenizer**

Create `src/engine/parser.ts`:
```typescript
import { GameData, GameHeader, Room, Item, Action } from './types';

function tokenize(text: string): string[] {
  const tokens: string[] = [];
  let current = '';
  let inQuote = false;

  for (let i = 0; i < text.length; i++) {
    const char = text[i];

    if (char === '"' && !inQuote) {
      inQuote = true;
      current += char;
    } else if (char === '"' && inQuote) {
      inQuote = false;
      current += char;
      tokens.push(current);
      current = '';
    } else if (!inQuote && /\s/.test(char)) {
      if (current) {
        tokens.push(current);
        current = '';
      }
    } else {
      current += char;
    }
  }

  if (current) {
    tokens.push(current);
  }

  return tokens;
}

export function parseGameFile(buffer: ArrayBuffer): GameData {
  const text = new TextDecoder('ascii').decode(buffer);
  const tokens = tokenize(text);
  let pos = 0;

  const next = (): string => tokens[pos++];
  const nextInt = (): number => parseInt(next(), 10);
  const nextString = (): string => {
    const token = next();
    // Remove surrounding quotes
    if (token.startsWith('"') && token.endsWith('"')) {
      return token.slice(1, -1);
    }
    return token;
  };

  // Parse header
  const header: GameHeader = {
    unknown: nextInt(),
    numItems: nextInt(),
    numActions: nextInt(),
    numWords: nextInt(),
    numRooms: nextInt(),
    maxCarry: nextInt(),
    startRoom: nextInt(),
    numTreasures: nextInt(),
    wordLength: nextInt(),
    lightTime: nextInt(),
    numMessages: nextInt(),
    treasureRoom: nextInt(),
  };

  // Parse actions
  const actions: Action[] = [];
  for (let i = 0; i <= header.numActions; i++) {
    const vocab = nextInt();
    const conditions: number[] = [];
    for (let j = 0; j < 5; j++) {
      conditions.push(nextInt());
    }
    const commands: number[] = [];
    for (let j = 0; j < 2; j++) {
      commands.push(nextInt());
    }
    actions.push({ vocab, conditions, commands });
  }

  // Parse vocabulary (verbs and nouns interleaved)
  const verbs: string[] = [];
  const nouns: string[] = [];
  for (let i = 0; i <= header.numWords; i++) {
    verbs.push(nextString());
    nouns.push(nextString());
  }

  // Parse rooms
  const rooms: Room[] = [];
  for (let i = 0; i <= header.numRooms; i++) {
    const exits: [number, number, number, number, number, number] = [
      nextInt(), nextInt(), nextInt(), nextInt(), nextInt(), nextInt()
    ];
    const description = nextString();
    rooms.push({ exits, description });
  }

  // Parse messages
  const messages: string[] = [];
  for (let i = 0; i <= header.numMessages; i++) {
    messages.push(nextString());
  }

  // Parse items
  const items: Item[] = [];
  for (let i = 0; i <= header.numItems; i++) {
    const desc = nextString();
    // Items with names ending in /WORD/ have a noun
    const match = desc.match(/^(.+?)\/([A-Z]+)\/$/);
    if (match) {
      items.push({
        description: match[1].trim(),
        noun: match[2],
        startingRoom: nextInt(),
      });
    } else {
      items.push({
        description: desc,
        startingRoom: nextInt(),
      });
    }
  }

  // Parse action comments (optional, skip for now)
  // Some files have action descriptions at the end

  return { header, actions, verbs, nouns, rooms, items, messages };
}
```

**Step 2: Verify TypeScript compiles**

Run: `npx tsc --noEmit`
Expected: No errors

**Step 3: Commit**

```bash
git add src/engine/parser.ts
git commit -m "feat: add DAT/SAO file parser"
```

---

## Task 4: Build the Action System

**Files:**
- Create: `src/engine/actions.ts`

**Step 1: Write condition handlers**

Create `src/engine/actions.ts`:
```typescript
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
```

**Step 2: Verify TypeScript compiles**

Run: `npx tsc --noEmit`
Expected: No errors

**Step 3: Commit**

```bash
git add src/engine/actions.ts
git commit -m "feat: add action conditions and commands"
```

---

## Task 5: Build the VM Core

**Files:**
- Create: `src/engine/vm.ts`

**Step 1: Write the VM class**

Create `src/engine/vm.ts`:
```typescript
import { GameData, GameState } from './types';
import { checkCondition, executeCommand, PrintFn } from './actions';

export class ScottAdamsVM {
  private data: GameData;
  private state: GameState;
  private outputBuffer: string[] = [];
  private currentNoun: string = '';

  constructor(data: GameData) {
    this.data = data;
    this.state = this.createInitialState();
  }

  private createInitialState(): GameState {
    return {
      currentRoom: this.data.header.startRoom,
      itemLocations: this.data.items.map(item => item.startingRoom),
      flags: new Array(32).fill(false),
      counters: new Array(16).fill(0),
      savedRoom: 0,
      altRoom1: 0,
      altRoom2: 0,
      lightRemaining: this.data.header.lightTime,
      isAlive: true,
      gameOver: false,
      continueExecuting: false,
    };
  }

  private print: PrintFn = (text: string) => {
    if (text) {
      this.outputBuffer.push(text);
    }
  };

  public look(): string[] {
    this.outputBuffer = [];
    this.describeRoom();
    return this.outputBuffer;
  }

  private describeRoom(): void {
    const room = this.data.rooms[this.state.currentRoom];

    // Check if it's dark and player has no light
    const isDark = this.state.flags[15]; // Flag 15 is typically darkness
    const hasLight = this.state.itemLocations[9] === -1; // Item 9 is typically lamp

    if (isDark && !hasLight) {
      this.print("It's too dark to see!");
      return;
    }

    // Room description
    if (room.description.startsWith('*')) {
      this.print(room.description.slice(1));
    } else {
      this.print(`I'm in a ${room.description}`);
    }

    // Items in room
    const itemsHere = this.data.items
      .map((item, idx) => ({ item, idx }))
      .filter(({ idx }) => this.state.itemLocations[idx] === this.state.currentRoom);

    if (itemsHere.length > 0) {
      this.print('\nVisible items:');
      for (const { item } of itemsHere) {
        this.print(`  ${item.description}`);
      }
    }

    // Exits
    const exitNames = ['North', 'South', 'East', 'West', 'Up', 'Down'];
    const exits = room.exits
      .map((exit, idx) => exit !== 0 ? exitNames[idx] : null)
      .filter(Boolean);

    if (exits.length > 0) {
      this.print(`\nObvious exits: ${exits.join(', ')}`);
    }
  }

  public processCommand(input: string): string[] {
    this.outputBuffer = [];

    if (!this.state.isAlive || this.state.gameOver) {
      this.print("The game is over. Load a saved game or restart.");
      return this.outputBuffer;
    }

    const { verb, noun, verbIndex, nounIndex } = this.parseInput(input);
    this.currentNoun = noun;

    // Handle built-in commands
    if (this.handleBuiltIn(verb, noun)) {
      return this.outputBuffer;
    }

    // Run automatic actions (vocab = 0)
    this.runActions(0, 0);

    // Decrement light if lit
    if (this.state.lightRemaining > 0 && this.state.flags[15]) {
      this.state.lightRemaining--;
      if (this.state.lightRemaining === 0) {
        this.print("Your light has run out!");
        this.state.flags[15] = true; // It's now dark
      }
    }

    // Run player's action
    if (verbIndex === -1) {
      this.print("I don't understand that verb.");
    } else {
      const vocabCode = verbIndex * 150 + Math.max(0, nounIndex);
      const acted = this.runActions(vocabCode, nounIndex);

      if (!acted) {
        this.print("I can't do that.");
      }
    }

    // Show room after action
    this.print('');
    this.describeRoom();

    return this.outputBuffer;
  }

  private parseInput(input: string): { verb: string; noun: string; verbIndex: number; nounIndex: number } {
    const words = input.toUpperCase().trim().split(/\s+/);
    const verb = words[0] || '';
    const noun = words[1] || '';

    const wordLen = this.data.header.wordLength;
    const verbPrefix = verb.slice(0, wordLen);
    const nounPrefix = noun.slice(0, wordLen);

    const verbIndex = this.data.verbs.findIndex(v =>
      v && v.toUpperCase().slice(0, wordLen) === verbPrefix
    );

    let nounIndex = -1;
    if (noun) {
      nounIndex = this.data.nouns.findIndex(n =>
        n && n.toUpperCase().slice(0, wordLen) === nounPrefix
      );
    }

    return { verb, noun, verbIndex, nounIndex };
  }

  private handleBuiltIn(verb: string, noun: string): boolean {
    const v = verb.toUpperCase();

    if (v === 'INVENTORY' || v === 'INV' || v === 'I') {
      this.showInventory();
      return true;
    }

    if (v === 'LOOK' || v === 'L') {
      this.describeRoom();
      return true;
    }

    if (v === 'QUIT' || v === 'Q') {
      this.state.gameOver = true;
      this.print("Goodbye!");
      return true;
    }

    // Direction shortcuts
    const directions: Record<string, number> = {
      'N': 0, 'NORTH': 0,
      'S': 1, 'SOUTH': 1,
      'E': 2, 'EAST': 2,
      'W': 3, 'WEST': 3,
      'U': 4, 'UP': 4,
      'D': 5, 'DOWN': 5,
    };

    if (v in directions) {
      const dir = directions[v];
      const room = this.data.rooms[this.state.currentRoom];
      const dest = room.exits[dir];
      if (dest !== 0) {
        this.state.currentRoom = dest;
        this.describeRoom();
      } else {
        this.print("I can't go that way.");
      }
      return true;
    }

    return false;
  }

  private showInventory(): void {
    const carried = this.data.items
      .map((item, idx) => ({ item, idx }))
      .filter(({ idx }) => this.state.itemLocations[idx] === -1);

    if (carried.length === 0) {
      this.print("I'm carrying nothing.");
    } else {
      this.print("I'm carrying:");
      for (const { item } of carried) {
        this.print(`  ${item.description}`);
      }
    }
  }

  private runActions(vocabCode: number, nounIndex: number): boolean {
    let acted = false;

    for (const action of this.data.actions) {
      // Check if this action matches
      if (action.vocab !== 0 && action.vocab !== vocabCode) {
        continue;
      }

      // For automatic actions, always try
      // For player actions, must match vocab

      // Check all conditions
      let allConditionsPass = true;
      for (const condValue of action.conditions) {
        const code = condValue % 20;
        const arg = Math.floor(condValue / 20);
        if (!checkCondition(code, arg, this.state, this.data)) {
          allConditionsPass = false;
          break;
        }
      }

      if (!allConditionsPass) {
        continue;
      }

      // Execute commands
      for (const cmdValue of action.commands) {
        if (cmdValue === 0) continue;

        const code = cmdValue % 150;
        const arg = Math.floor(cmdValue / 150);
        executeCommand(code, arg, this.state, this.data, this.print);
      }

      acted = true;

      // Continue flag allows multiple actions to match
      if (!this.state.continueExecuting) {
        break;
      }
      this.state.continueExecuting = false;
    }

    return acted;
  }

  // State management for saves
  public getState(): GameState {
    return JSON.parse(JSON.stringify(this.state));
  }

  public setState(state: GameState): void {
    this.state = JSON.parse(JSON.stringify(state));
  }

  public isGameOver(): boolean {
    return this.state.gameOver || !this.state.isAlive;
  }
}
```

**Step 2: Verify TypeScript compiles**

Run: `npx tsc --noEmit`
Expected: No errors

**Step 3: Commit**

```bash
git add src/engine/vm.ts
git commit -m "feat: add VM core with command processing"
```

---

## Task 6: Build CRT Effect Component

**Files:**
- Create: `src/components/CRTEffect.tsx`
- Modify: `src/app/globals.css`

**Step 1: Create the CRT effect component**

Create `src/components/CRTEffect.tsx`:
```tsx
'use client';

import { ReactNode } from 'react';

interface Props {
  children: ReactNode;
}

export function CRTEffect({ children }: Props) {
  return (
    <div className="crt-container">
      <div className="crt-screen">
        {children}
      </div>
      <div className="crt-scanlines" aria-hidden="true" />
      <div className="crt-glow" aria-hidden="true" />
    </div>
  );
}
```

**Step 2: Add CRT styles to globals.css**

Append to `src/app/globals.css`:
```css
/* CRT Effect Styles */
.crt-container {
  position: relative;
  width: 100%;
  height: 100%;
  overflow: hidden;
}

.crt-screen {
  position: relative;
  z-index: 1;
  height: 100%;
}

.crt-scanlines {
  position: absolute;
  inset: 0;
  z-index: 2;
  background: repeating-linear-gradient(
    0deg,
    rgba(0, 0, 0, 0.15) 0px,
    rgba(0, 0, 0, 0.15) 1px,
    transparent 1px,
    transparent 2px
  );
  pointer-events: none;
}

.crt-glow {
  position: absolute;
  inset: 0;
  z-index: 3;
  box-shadow: inset 0 0 100px rgba(51, 255, 51, 0.1);
  pointer-events: none;
}

/* Subtle screen flicker */
@keyframes flicker {
  0% { opacity: 0.97; }
  50% { opacity: 1; }
  100% { opacity: 0.98; }
}

.crt-screen {
  animation: flicker 0.1s infinite;
}
```

**Step 3: Commit**

```bash
git add src/components/CRTEffect.tsx src/app/globals.css
git commit -m "feat: add CRT scanline and glow effects"
```

---

## Task 7: Build Command Input Component

**Files:**
- Create: `src/components/CommandInput.tsx`

**Step 1: Create the input component**

Create `src/components/CommandInput.tsx`:
```tsx
'use client';

import { useState, useRef, KeyboardEvent, ChangeEvent } from 'react';

interface Props {
  onSubmit: (command: string) => void;
  onFileLoad: (file: File) => void;
  history: string[];
  disabled: boolean;
}

export function CommandInput({ onSubmit, onFileLoad, history, disabled }: Props) {
  const [input, setInput] = useState('');
  const [historyIndex, setHistoryIndex] = useState(-1);
  const fileInputRef = useRef<HTMLInputElement>(null);
  const inputRef = useRef<HTMLInputElement>(null);

  const handleKeyDown = (e: KeyboardEvent<HTMLInputElement>) => {
    if (e.key === 'Enter' && input.trim()) {
      onSubmit(input.trim());
      setInput('');
      setHistoryIndex(-1);
    } else if (e.key === 'ArrowUp') {
      e.preventDefault();
      if (history.length === 0) return;
      const newIndex = Math.min(historyIndex + 1, history.length - 1);
      setHistoryIndex(newIndex);
      setInput(history[history.length - 1 - newIndex]);
    } else if (e.key === 'ArrowDown') {
      e.preventDefault();
      if (historyIndex <= 0) {
        setHistoryIndex(-1);
        setInput('');
      } else {
        const newIndex = historyIndex - 1;
        setHistoryIndex(newIndex);
        setInput(history[history.length - 1 - newIndex]);
      }
    }
  };

  const handleFileChange = (e: ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (file) {
      onFileLoad(file);
      e.target.value = ''; // Reset for re-upload
    }
  };

  const handleLoadClick = () => {
    fileInputRef.current?.click();
  };

  return (
    <div className="command-input-container">
      <span className="prompt">&gt;</span>
      <input
        ref={inputRef}
        type="text"
        className="command-input"
        value={input}
        onChange={(e) => setInput(e.target.value)}
        onKeyDown={handleKeyDown}
        disabled={disabled}
        placeholder={disabled ? 'Load a game to begin...' : 'Enter command...'}
        autoFocus
        spellCheck={false}
        autoComplete="off"
      />
      <button
        className="load-button"
        onClick={handleLoadClick}
        type="button"
      >
        LOAD
      </button>
      <input
        ref={fileInputRef}
        type="file"
        accept=".dat,.sao,.DAT,.SAO"
        onChange={handleFileChange}
        style={{ display: 'none' }}
      />
    </div>
  );
}
```

**Step 2: Add input styles to globals.css**

Append to `src/app/globals.css`:
```css
/* Command Input Styles */
.command-input-container {
  display: flex;
  align-items: center;
  gap: 8px;
  padding: 12px 0;
  border-top: 1px solid #1a8c1a;
}

.prompt {
  color: #33ff33;
  font-weight: bold;
  text-shadow: 0 0 10px #1a8c1a;
}

.command-input {
  flex: 1;
  background: transparent;
  border: none;
  color: #33ff33;
  font-family: inherit;
  font-size: inherit;
  outline: none;
  caret-color: #33ff33;
}

.command-input::placeholder {
  color: #1a8c1a;
}

.command-input:disabled {
  opacity: 0.5;
}

.load-button {
  background: transparent;
  border: 1px solid #33ff33;
  color: #33ff33;
  padding: 4px 12px;
  font-family: inherit;
  font-size: 14px;
  cursor: pointer;
  text-shadow: 0 0 10px #1a8c1a;
  transition: all 0.2s;
}

.load-button:hover {
  background: #33ff33;
  color: #0a0a0a;
  text-shadow: none;
}
```

**Step 3: Commit**

```bash
git add src/components/CommandInput.tsx src/app/globals.css
git commit -m "feat: add command input with history navigation"
```

---

## Task 8: Build Terminal Component

**Files:**
- Create: `src/components/Terminal.tsx`

**Step 1: Create the terminal component**

Create `src/components/Terminal.tsx`:
```tsx
'use client';

import { useState, useRef, useEffect, useCallback } from 'react';
import { ScottAdamsVM } from '@/engine/vm';
import { parseGameFile } from '@/engine/parser';
import { CommandInput } from './CommandInput';
import { CRTEffect } from './CRTEffect';

export function Terminal() {
  const [vm, setVM] = useState<ScottAdamsVM | null>(null);
  const [lines, setLines] = useState<string[]>([
    '╔════════════════════════════════════════════╗',
    '║  SAA VM - Scott Adams Adventure VM v1.0    ║',
    '║  A modern interpreter for classic games    ║',
    '╚════════════════════════════════════════════╝',
    '',
    'Load a .DAT or .SAO game file to begin.',
    '',
  ]);
  const [history, setHistory] = useState<string[]>([]);
  const [gameName, setGameName] = useState<string>('');
  const outputRef = useRef<HTMLDivElement>(null);

  // Auto-scroll to bottom when output changes
  useEffect(() => {
    if (outputRef.current) {
      outputRef.current.scrollTop = outputRef.current.scrollHeight;
    }
  }, [lines]);

  const addLines = useCallback((newLines: string[]) => {
    setLines(prev => [...prev, ...newLines]);
  }, []);

  const handleFileLoad = async (file: File) => {
    try {
      const buffer = await file.arrayBuffer();
      const gameData = parseGameFile(buffer);
      const newVM = new ScottAdamsVM(gameData);

      setVM(newVM);
      setGameName(file.name);

      const intro = newVM.look();
      addLines([
        '',
        `═══ Loading: ${file.name} ═══`,
        '',
        ...intro,
        '',
      ]);
    } catch (error) {
      addLines([
        '',
        `Error loading file: ${error instanceof Error ? error.message : 'Unknown error'}`,
        'Make sure this is a valid Scott Adams DAT or SAO file.',
        '',
      ]);
    }
  };

  const handleCommand = (input: string) => {
    if (!vm) return;

    // Add command to history
    setHistory(prev => [...prev, input]);

    // Handle meta-commands
    const upperInput = input.toUpperCase().trim();

    if (upperInput === 'CLEAR' || upperInput === 'CLS') {
      setLines([]);
      return;
    }

    if (upperInput === 'HELP') {
      addLines([
        `> ${input}`,
        '',
        'Commands:',
        '  LOOK (L)        - Look around',
        '  INVENTORY (I)   - Check inventory',
        '  N/S/E/W/U/D     - Move in direction',
        '  GET <item>      - Pick up item',
        '  DROP <item>     - Drop item',
        '  QUIT (Q)        - End game',
        '  CLEAR           - Clear screen',
        '  HELP            - Show this help',
        '',
      ]);
      return;
    }

    // Process game command
    const output = vm.processCommand(input);
    addLines([`> ${input}`, '', ...output, '']);
  };

  return (
    <CRTEffect>
      <div className="terminal">
        <div className="terminal-header">
          {gameName && <span className="game-name">{gameName}</span>}
        </div>
        <div className="terminal-output" ref={outputRef}>
          {lines.map((line, i) => (
            <div key={i} className="terminal-line">
              {line || '\u00A0'}
            </div>
          ))}
        </div>
        <CommandInput
          onSubmit={handleCommand}
          onFileLoad={handleFileLoad}
          history={history}
          disabled={!vm}
        />
      </div>
    </CRTEffect>
  );
}
```

**Step 2: Add terminal styles to globals.css**

Append to `src/app/globals.css`:
```css
/* Terminal Styles */
.terminal {
  display: flex;
  flex-direction: column;
  height: 100vh;
  padding: 20px;
  font-family: 'IBM Plex Mono', 'Courier New', Consolas, monospace;
  font-size: 16px;
  line-height: 1.5;
}

.terminal-header {
  padding-bottom: 8px;
  border-bottom: 1px solid #1a8c1a;
  margin-bottom: 8px;
  min-height: 24px;
}

.game-name {
  color: #1a8c1a;
  font-size: 12px;
  text-transform: uppercase;
  letter-spacing: 1px;
}

.terminal-output {
  flex: 1;
  overflow-y: auto;
  padding-right: 8px;
}

.terminal-output::-webkit-scrollbar {
  width: 8px;
}

.terminal-output::-webkit-scrollbar-track {
  background: #0a0a0a;
}

.terminal-output::-webkit-scrollbar-thumb {
  background: #1a8c1a;
  border-radius: 4px;
}

.terminal-line {
  white-space: pre-wrap;
  word-wrap: break-word;
  text-shadow: 0 0 10px #1a8c1a;
}
```

**Step 3: Commit**

```bash
git add src/components/Terminal.tsx src/app/globals.css
git commit -m "feat: add terminal component with game loading"
```

---

## Task 9: Wire Up Main Page

**Files:**
- Modify: `src/app/page.tsx`
- Modify: `src/app/layout.tsx`

**Step 1: Update the layout with font**

Replace `src/app/layout.tsx`:
```tsx
import type { Metadata } from 'next';
import { IBM_Plex_Mono } from 'next/font/google';
import './globals.css';

const mono = IBM_Plex_Mono({
  weight: ['400', '700'],
  subsets: ['latin'],
  display: 'swap',
});

export const metadata: Metadata = {
  title: 'SAA VM - Scott Adams Adventure Virtual Machine',
  description: 'A modern interpreter for classic Scott Adams text adventures. Load your own .DAT or .SAO game files.',
  keywords: ['text adventure', 'interactive fiction', 'scott adams', 'retro gaming', 'interpreter'],
};

export default function RootLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return (
    <html lang="en">
      <body className={mono.className}>{children}</body>
    </html>
  );
}
```

**Step 2: Update the main page**

Replace `src/app/page.tsx`:
```tsx
import { Terminal } from '@/components/Terminal';

export default function Home() {
  return <Terminal />;
}
```

**Step 3: Verify the app runs**

Run: `npm run dev`
Expected: App loads at localhost:3000 with terminal UI

**Step 4: Commit**

```bash
git add src/app/page.tsx src/app/layout.tsx
git commit -m "feat: wire up terminal to main page"
```

---

## Task 10: Add Save System Hook

**Files:**
- Create: `src/hooks/useSave.ts`

**Step 1: Create the save hook**

Create `src/hooks/useSave.ts`:
```typescript
'use client';

import { useCallback } from 'react';
import { GameState } from '@/engine/types';

const STORAGE_KEY = 'saavm_saves';

export interface SaveSlot {
  name: string;
  gameFile: string;
  state: GameState;
  timestamp: number;
}

export function useSave(gameFile: string) {
  const getSaves = useCallback((): SaveSlot[] => {
    if (typeof window === 'undefined') return [];
    try {
      const data = localStorage.getItem(STORAGE_KEY);
      return data ? JSON.parse(data) : [];
    } catch {
      return [];
    }
  }, []);

  const save = useCallback((name: string, state: GameState): boolean => {
    try {
      const saves = getSaves();
      const slot: SaveSlot = {
        name,
        gameFile,
        state: JSON.parse(JSON.stringify(state)),
        timestamp: Date.now(),
      };

      const existingIndex = saves.findIndex(
        s => s.name === name && s.gameFile === gameFile
      );

      if (existingIndex >= 0) {
        saves[existingIndex] = slot;
      } else {
        saves.push(slot);
      }

      localStorage.setItem(STORAGE_KEY, JSON.stringify(saves));
      return true;
    } catch {
      return false;
    }
  }, [gameFile, getSaves]);

  const load = useCallback((name: string): GameState | null => {
    const saves = getSaves();
    const slot = saves.find(
      s => s.name === name && s.gameFile === gameFile
    );
    return slot ? slot.state : null;
  }, [gameFile, getSaves]);

  const listSaves = useCallback((): SaveSlot[] => {
    return getSaves().filter(s => s.gameFile === gameFile);
  }, [gameFile, getSaves]);

  const deleteSave = useCallback((name: string): boolean => {
    try {
      const saves = getSaves().filter(
        s => !(s.name === name && s.gameFile === gameFile)
      );
      localStorage.setItem(STORAGE_KEY, JSON.stringify(saves));
      return true;
    } catch {
      return false;
    }
  }, [gameFile, getSaves]);

  return { save, load, listSaves, deleteSave };
}
```

**Step 2: Commit**

```bash
git add src/hooks/useSave.ts
git commit -m "feat: add localStorage save system hook"
```

---

## Task 11: Integrate Saves into Terminal

**Files:**
- Modify: `src/components/Terminal.tsx`

**Step 1: Add save/load command handling**

Update the `handleCommand` function in `src/components/Terminal.tsx` to add save handling. Add after the HELP handling:

```tsx
// Add this import at the top
import { useSave } from '@/hooks/useSave';

// Inside Terminal component, add:
const { save, load, listSaves } = useSave(gameName);

// In handleCommand, add these cases after HELP:
if (upperInput.startsWith('SAVE ')) {
  const saveName = input.slice(5).trim();
  if (!saveName) {
    addLines([`> ${input}`, '', 'Usage: SAVE <name>', '']);
    return;
  }
  const success = save(saveName, vm.getState());
  addLines([
    `> ${input}`,
    '',
    success ? `Game saved as "${saveName}"` : 'Failed to save game',
    '',
  ]);
  return;
}

if (upperInput.startsWith('LOAD ')) {
  const saveName = input.slice(5).trim();
  if (!saveName) {
    addLines([`> ${input}`, '', 'Usage: LOAD <name>', '']);
    return;
  }
  const state = load(saveName);
  if (state) {
    vm.setState(state);
    addLines([
      `> ${input}`,
      '',
      `Game "${saveName}" loaded.`,
      '',
      ...vm.look(),
      '',
    ]);
  } else {
    addLines([`> ${input}`, '', `No save found with name "${saveName}"`, '']);
  }
  return;
}

if (upperInput === 'SAVES') {
  const saves = listSaves();
  if (saves.length === 0) {
    addLines([`> ${input}`, '', 'No saved games found.', '']);
  } else {
    addLines([
      `> ${input}`,
      '',
      'Saved games:',
      ...saves.map(s => `  ${s.name} - ${new Date(s.timestamp).toLocaleString()}`),
      '',
    ]);
  }
  return;
}
```

**Step 2: Update HELP text**

Update the HELP output to include save commands:
```tsx
'  SAVE <name>     - Save game',
'  LOAD <name>     - Load saved game',
'  SAVES           - List saved games',
```

**Step 3: Verify saves work**

Run: `npm run dev`
Test: Load a game, SAVE test, refresh page, load game, LOAD test

**Step 4: Commit**

```bash
git add src/components/Terminal.tsx
git commit -m "feat: integrate save/load commands into terminal"
```

---

## Task 12: Final Polish & Verification

**Step 1: Verify TypeScript compiles clean**

Run: `npx tsc --noEmit`
Expected: No errors

**Step 2: Verify production build**

Run: `npm run build`
Expected: Build succeeds

**Step 3: Test with a real game file**

Manually test by loading a Scott Adams DAT file and playing through several commands.

**Step 4: Final commit**

```bash
git add -A
git commit -m "chore: production build verification"
```

---

## Summary

This plan creates a fully functional SAA VM with:

1. **Engine** (Tasks 2-5): Types, parser, action system, VM core
2. **UI** (Tasks 6-9): CRT effects, command input, terminal display
3. **Persistence** (Tasks 10-11): localStorage saves
4. **Polish** (Task 12): Build verification

Total: 12 tasks, each with discrete commits for clean history.
