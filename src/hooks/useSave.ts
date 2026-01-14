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
