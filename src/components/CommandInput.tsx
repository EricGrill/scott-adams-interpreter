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
