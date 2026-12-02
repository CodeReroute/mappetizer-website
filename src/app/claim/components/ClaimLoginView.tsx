'use client';

import React from 'react';
import { ClaimAuthHeader } from '@/app/claim/components/ClaimAuthHeader';
import { ClaimOtpInput } from '@/app/claim/components/ClaimOtpInput';
import { claimText } from '@/app/claim/text';
import styles from '../claimShell.module.scss';

const COUNTRIES = [
  { code: '1', label: '🇺🇸 +1' },
  { code: '1', label: '🇨🇦 +1' },
  { code: '44', label: '🇬🇧 +44' },
  { code: '92', label: '🇵🇰 +92' },
];

type ClaimLoginViewProps = {
  mode: 'auth' | 'bindPhone';
  callingCode: string;
  phone: string;
  onCallingCode: (value: string) => void;
  onPhone: (value: string) => void;
  codeSent: boolean;
  code: string;
  onCode: (value: string) => void;
  onPrimary: () => void;
  onResend?: () => void;
  onVerify: (otp?: string) => void;
  onBack: () => void;
  pending: boolean;
  error?: string;
};

export const ClaimLoginView: React.FC<ClaimLoginViewProps> = ({
  mode,
  callingCode,
  phone,
  onCallingCode,
  onPhone,
  codeSent,
  code,
  onCode,
  onPrimary,
  onResend,
  onVerify,
  onBack,
  pending,
  error,
}) => {
  const title = mode === 'bindPhone' ? claimText.bindPhoneTitle : claimText.phoneTitle;
  const caption = mode === 'bindPhone' ? claimText.bindPhoneCaption : claimText.phoneCaption;
  const primaryLabel =
    mode === 'bindPhone'
      ? claimText.continueDownload
      : codeSent
        ? claimText.verify
        : claimText.sendCode;

  return (
    <div className={styles.authScreen}>
      <ClaimAuthHeader onBack={onBack} />
      <main className={styles.authMain}>
        <h1 className={styles.authTitle}>{title}</h1>
        <p className={styles.authCaption}>{caption}</p>

        <div className={styles.phoneShell}>
          <select
            className={styles.phoneCountry}
            value={callingCode}
            onChange={e => onCallingCode(e.target.value)}
          >
            {COUNTRIES.map(c => (
              <option key={c.label} value={c.code}>
                {c.label}
              </option>
            ))}
          </select>
          <input
            className={styles.phoneNumber}
            value={phone}
            onChange={e => onPhone(e.target.value.replace(/\D/g, '').slice(0, 15))}
            inputMode="tel"
            placeholder="Phone number"
            autoComplete="tel-national"
          />
        </div>

        {mode === 'auth' && codeSent ? (
          <>
            <ClaimOtpInput value={code} onChange={onCode} onComplete={onVerify} />
            <div className={styles.resendRow}>
              <span>{claimText.resendPrompt}</span>
              <button
                type="button"
                className={styles.resendBtn}
                disabled={pending}
                onClick={onResend ?? onPrimary}
              >
                {claimText.resend}
              </button>
            </div>
          </>
        ) : null}

        {error ? <p className={styles.fieldError}>{error}</p> : null}

        <button type="button" className={styles.authPrimaryBtn} disabled={pending} onClick={onPrimary}>
          {primaryLabel}
        </button>
      </main>
    </div>
  );
};