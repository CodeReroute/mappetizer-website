'use client';

import React, { useRef } from 'react';
import styles from '../claimShell.module.scss';

type ClaimOtpInputProps = {
  value: string;
  onChange: (value: string) => void;
  onComplete?: (value: string) => void;
};

export const ClaimOtpInput: React.FC<ClaimOtpInputProps> = ({ value, onChange, onComplete }) => {
  const refs = useRef<(HTMLInputElement | null)[]>([]);
  const digits = value.padEnd(4, ' ').slice(0, 4).split('');

  function commit(next: string) {
    const clean = next.replace(/\D/g, '').slice(0, 4);
    onChange(clean);
    if (clean.length === 4) onComplete?.(clean);
  }

  function onDigit(index: number, text: string) {
    const digit = text.replace(/\D/g, '').slice(-1);
    const chars = digits.map((d, i) => (i === index ? digit : d.trim())).join('').replace(/\s/g, '');
    commit(chars);
    if (digit && index < 3) refs.current[index + 1]?.focus();
  }

  function onKeyDown(index: number, key: string) {
    if (key === 'Backspace' && !digits[index]?.trim() && index > 0) {
      refs.current[index - 1]?.focus();
    }
  }

  return (
    <div className={styles.otpRow}>
      {digits.map((digit, index) => (
        <input
          key={index}
          ref={el => {
            refs.current[index] = el;
          }}
          className={styles.otpCell}
          value={digit.trim()}
          inputMode="numeric"
          autoComplete={index === 0 ? 'one-time-code' : 'off'}
          maxLength={1}
          onChange={e => onDigit(index, e.target.value)}
          onKeyDown={e => onKeyDown(index, e.key)}
        />
      ))}
    </div>
  );
};