'use client';

import React, { useMemo } from 'react';
import { ClaimAuthHeader } from '@/app/claim/components/ClaimAuthHeader';
import { claimText } from '@/app/claim/text';
import styles from '../claimShell.module.scss';

type ClaimSignupViewProps = {
  firstName: string;
  lastName: string;
  dateOfBirth: string;
  photoUrl: string | null;
  onFirstName: (value: string) => void;
  onLastName: (value: string) => void;
  onDateOfBirth: (value: string) => void;
  onPhoto: (file: File | null) => void;
  onSave: () => void;
  onBack: () => void;
  pending: boolean;
  error?: string;
};

function capitalizeName(value: string) {
  if (!value) return value;
  return value.charAt(0).toUpperCase() + value.slice(1);
}

export const ClaimSignupView: React.FC<ClaimSignupViewProps> = ({
  firstName,
  lastName,
  dateOfBirth,
  photoUrl,
  onFirstName,
  onLastName,
  onDateOfBirth,
  onPhoto,
  onSave,
  onBack,
  pending,
  error,
}) => {
  const dobLabel = useMemo(() => {
    if (!dateOfBirth) return 'Select date of birth *';
    const date = new Date(`${dateOfBirth}T12:00:00`);
    return date.toLocaleDateString('en-US', { day: 'numeric', month: 'long', year: 'numeric' });
  }, [dateOfBirth]);

  return (
    <div className={styles.authScreen}>
      <ClaimAuthHeader onBack={onBack} step={1} />
      <main className={styles.authMain}>
        <h1 className={styles.authTitle}>{claimText.signupTitle}</h1>
        <p className={styles.authCaption}>{claimText.signupCaption}</p>

        <label className={styles.avatarPick}>
          {photoUrl ? (
            // eslint-disable-next-line @next/next/no-img-element
            <img className={styles.avatarImage} src={photoUrl} alt="" />
          ) : (
            <span className={styles.avatarEmpty} />
          )}
          <span className={styles.avatarEdit}>✎</span>
          <input
            type="file"
            accept="image/*"
            className={styles.avatarInput}
            onChange={e => onPhoto(e.target.files?.[0] ?? null)}
          />
        </label>

        <input
          className={styles.signupField}
          placeholder="First name *"
          value={firstName}
          onChange={e => onFirstName(capitalizeName(e.target.value))}
        />
        <input
          className={styles.signupField}
          placeholder="Last name *"
          value={lastName}
          onChange={e => onLastName(capitalizeName(e.target.value))}
        />
        <label className={styles.dobField}>
          <span className={dateOfBirth ? styles.dobValue : styles.dobPlaceholder}>{dobLabel}</span>
          <input
            type="date"
            className={styles.dobInput}
            value={dateOfBirth}
            onChange={e => onDateOfBirth(e.target.value)}
          />
        </label>

        {error ? <p className={styles.fieldError}>{error}</p> : null}

        <button type="button" className={styles.authPrimaryBtn} disabled={pending} onClick={onSave}>
          {claimText.save}
        </button>
      </main>
    </div>
  );
};