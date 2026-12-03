import Image from 'next/image';
import React from 'react';
import { ClaimQrCode } from '@/app/claim/components/ClaimQrCode';
import type { InvitePreview } from '@/app/claim/types';
import { claimText } from '@/app/claim/text';
import type { ClaimPlatform } from '@/app/claim/components/types';
import { assetUrl } from '@/app/components/utils';
import styles from '../claimShell.module.scss';

type ClaimLandingViewProps = {
  preview: InvitePreview;
  platform: ClaimPlatform;
  claimUrl: string;
  onContinue: () => void;
};

export const ClaimLandingView: React.FC<ClaimLandingViewProps> = ({
  preview,
  platform,
  claimUrl,
  onContinue,
}) => (
  <div className={styles.getStarted}>
    <div className={styles.getStartedOverlay} />
    <Image
      className={styles.getStartedLogo}
      src={assetUrl('/images/logo.png')}
      alt="Mappetizer"
      width={216}
      height={30}
      priority
    />
    <section className={styles.restaurantHero}>
      {preview.profileUrl ? (
        // eslint-disable-next-line @next/next/no-img-element
        <img className={styles.restaurantAvatar} src={preview.profileUrl} alt="" />
      ) : (
        <span className={styles.restaurantAvatarEmpty} />
      )}
      <h1 className={styles.restaurantTitle}>{preview.restaurantName}</h1>
      <p className={styles.restaurantSubtitle}>{claimText.inviteCopy}</p>
    </section>
    <div className={styles.getStartedActions}>
      <button type="button" className={styles.btnSignUp} onClick={onContinue}>
        {claimText.getApp}
      </button>
    </div>
    {platform === 'desktop' && claimUrl ? (
      <div className={styles.landingQr}>
        <ClaimQrCode value={claimUrl} size={160} />
        <p>{claimText.scanQr}</p>
      </div>
    ) : null}
  </div>
);