'use client';

import { useState, useRef, useEffect, useCallback } from 'react';
import { ScottAdamsVM } from '@/engine/vm';
import { parseGameFile } from '@/engine/parser';
import { CommandInput } from './CommandInput';
import { CRTEffect } from './CRTEffect';
import { useSave } from '@/hooks/useSave';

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

  const { save, load, listSaves } = useSave(gameName);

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
        '  SAVE <name>     - Save game',
        '  LOAD <name>     - Load saved game',
        '  SAVES           - List saved games',
        '  CLEAR           - Clear screen',
        '  HELP            - Show this help',
        '',
      ]);
      return;
    }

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
