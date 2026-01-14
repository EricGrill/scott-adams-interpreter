# SAA VM Design Document

**Date:** 2026-01-14
**Status:** Approved

## Overview

SAA VM (Scott Adams Adventure Virtual Machine) is a modern, open-source interpreter for classic Scott Adams text adventures. Users supply their own `.dat` or `.sao` game files; the engine runs them in a web-based terminal with nostalgic CRT aesthetics.

## Decisions

| Decision | Choice |
|----------|--------|
| Core language | TypeScript |
| Framework | Next.js (App Router) |
| UI aesthetic | Terminal nostalgic (green phosphor, CRT effects) |
| Validation | Manual playtesting for MVP |
| MVP scope | Web-only interpreter |

## Architecture

```
src/
├── app/                 # Next.js app router
│   ├── layout.tsx       # Root layout, fonts
│   ├── page.tsx         # Main game page
│   └── globals.css      # Terminal styles
├── engine/              # Framework-agnostic game engine
│   ├── types.ts         # GameData, GameState, Action interfaces
│   ├── parser.ts        # DAT/SAO file parser
│   ├── actions.ts       # Conditions and commands
│   └── vm.ts            # ScottAdamsVM class
├── components/          # React UI
│   ├── Terminal.tsx     # Main terminal display
│   ├── CommandInput.tsx # Input with history
│   ├── GameLoader.tsx   # File upload
│   └── CRTEffect.tsx    # Scanlines, glow
└── hooks/
    ├── useGame.ts       # Game state management
    └── useSave.ts       # localStorage persistence
```

## Engine Core Types

```typescript
interface GameHeader {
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

interface GameState {
  currentRoom: number;
  items: number[];       // Item locations
  flags: boolean[];      // 32 bit flags
  counters: number[];    // Numeric counters
  lightRemaining: number;
  isAlive: boolean;
}

interface Action {
  vocab: number;         // verb*150 + noun
  conditions: number[];  // 5 condition slots
  commands: number[];    // 2 command slots
}
```

## Action System

- **Conditions (0-19):** Return true/false based on game state
- **Commands (0-51):** Print message N (shortcut)
- **Commands (52+):** Mutate game state (move items, change rooms, set flags)
- Actions with `vocab === 0` are automatic (run every turn)
- All matching actions execute, not just the first

## Parser

The DAT format is space-separated tokens:
1. Header (12 integers)
2. Action table (encoded integers)
3. Vocabulary (quoted strings)
4. Rooms (exits + description)
5. Items (description + location)
6. Messages (quoted strings)

## Save System

- localStorage with JSON serialization
- Named save slots per game file
- Commands: `SAVE name`, `LOAD name`, `SAVES`
- Export/import for sharing saves

## UI Features

- Green phosphor text on black (#33ff33 on #0a0a0a)
- CRT scanlines and subtle flicker
- Command history (arrow keys)
- Auto-scroll output
- File upload for game loading
- IBM Plex Mono font

## Legal Compliance

- No copyrighted game files shipped
- User must provide their own files
- Disclaimer displayed on load

## Future Considerations (Post-MVP)

- Electron desktop wrapper
- Mobile responsive layout
- Debug mode (show flags, room IDs)
- Plugin system
- Theme switcher (amber, white options)
