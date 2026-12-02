import React from 'react';
import { claimText } from '@/app/claim/text';
import type { ClaimPlatform } from '@/app/claim/components/types';
import styles from '../claimShell.module.scss';

type ClaimDownloadBarProps = {
  platform: ClaimPlatform;
  onDownload: () => void;
  iosUrl: string;
  androidUrl: string;
  dark?: boolean;
};

export const ClaimDownloadBar: React.FC<ClaimDownloadBarProps> = ({
  platform,
  onDownload,
  iosUrl,
  androidUrl,
  dark,
}) => (
  <div className={dark ? styles.downloadBarDark : styles.downloadBarLight}>
    <span>{claimText.downloadBar}</span>
    <div className={styles.storeActions}>
      {platform === 'desktop' ? (
        <>
          <a className={styles.storeChip} href={iosUrl}>
            {claimText.appStore}
          </a>
          <a className={styles.storeChip} href={androidUrl}>
            {claimText.googlePlay}
          </a>
        </>
      ) : (
        <button type="button" className={styles.storeChip} onClick={onDownload}>
          {platform === 'ios' ? claimText.appStore : claimText.googlePlay}
        </button>
      )}
    </div>
  </div>
);