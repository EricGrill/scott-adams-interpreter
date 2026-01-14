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
