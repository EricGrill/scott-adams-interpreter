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
