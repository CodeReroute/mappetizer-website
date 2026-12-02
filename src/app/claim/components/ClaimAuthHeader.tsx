import React from 'react';
import Image from 'next/image';
import { assetUrl } from '@/app/components/utils';
import styles from '../claimShell.module.scss';

type ClaimAuthHeaderProps = {
  onBack?: () => void;
  step?: number;
};

export const ClaimAuthHeader: React.FC<ClaimAuthHeaderProps> = ({ onBack, step }) => (
  <header className={styles.authHeader}>
    <button type="button" className={styles.authBack} onClick={onBack} aria-label="Back">
      <Image src={assetUrl('/images/back.png')} alt="" width={24} height={24} />
    </button>
    {step != null ? (
      <div className={styles.stepRow}>
        {[1, 2, 3].map(n => (
          <span key={n} className={n <= step ? styles.stepOn : styles.stepOff} />
        ))}
      </div>
    ) : (
      <span className={styles.authHeaderSpacer} />
    )}
  </header>
);