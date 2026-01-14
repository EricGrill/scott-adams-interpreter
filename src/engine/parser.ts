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
