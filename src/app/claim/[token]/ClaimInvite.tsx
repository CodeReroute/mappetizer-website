'use client';

import Image from 'next/image';
import React, { useCallback, useEffect, useMemo, useState } from 'react';
import { ClaimQrCode } from '@/app/claim/components/ClaimQrCode';
import { bindInvitePhone, fetchInvitePreview } from '@/app/claim/claimApi';
import { ClaimDownloadBar } from '@/app/claim/components/ClaimDownloadBar';
import { ClaimLandingView } from '@/app/claim/components/ClaimLandingView';
import { ClaimLoginView } from '@/app/claim/components/ClaimLoginView';
import type { ClaimPlatform } from '@/app/claim/components/types';
import { demoInvitePreview, isClaimPreviewToken } from '@/app/claim/preview';
import { claimRequestHref } from '@/app/claim/inviteFlow';
import { tryOpenClaimApp } from '@/app/claim/openClaimApp';
import type { ClaimStep, InvitePreview } from '@/app/claim/types';
import { ClaimApiError } from '@/app/claim/types';
import { claimText } from '@/app/claim/text';
import { assetUrl } from '@/app/components/utils';
import { webConfig } from '@/app/components/utils/webConfig';
import styles from '@/app/claim/claimShell.module.scss';

type ClaimInviteProps = {
  token: string;
};

function e164(callingCode: string, phone: string) {
  return `+${callingCode.replace(/\D/g, '')}${phone.replace(/\D/g, '')}`;
}

function phoneValid(callingCode: string, phone: string) {
  const digits = e164(callingCode, phone).replace(/\D/g, '');
  return digits.length >= 10 && digits.length <= 15;
}

function devicePlatform(): ClaimPlatform {
  if (typeof navigator === 'undefined') return 'desktop';
  const ua = navigator.userAgent || '';
  if (/iPhone|iPad|iPod/i.test(ua)) return 'ios';
  if (/Android/i.test(ua)) return 'android';
  return 'desktop';
}

const ClaimInvite: React.FC<ClaimInviteProps> = ({ token }) => {
  const previewMode = isClaimPreviewToken(token);
  const [step, setStep] = useState<ClaimStep>('loading');
  const [preview, setPreview] = useState<InvitePreview | null>(null);
  const [error, setError] = useState('');
  const [pending, setPending] = useState(false);
  const [claimRestaurantId, setClaimRestaurantId] = useState<string | undefined>();
  const [callingCode, setCallingCode] = useState('1');
  const [phone, setPhone] = useState('');
  const platform = useMemo(() => devicePlatform(), []);

  const phoneInput = useCallback(
    () => e164(callingCode, phone),
    [callingCode, phone],
  );

  const claimUrl = useMemo(() => {
    if (typeof window === 'undefined') return '';
    return window.location.href;
  }, []);

  useEffect(() => {
    if (previewMode) {
      setPreview(demoInvitePreview);
      setStep('landing');
      return;
    }

    let active = true;
    (async () => {
      try {
        const data = await fetchInvitePreview(token);
        if (!active) return;
        setPreview(data);
        if (data.expired || data.used) {
          setStep('blocked');
          return;
        }
        setStep('landing');
      } catch (err) {
        if (!active) return;
        if (err instanceof ClaimApiError) {
          setClaimRestaurantId(err.restaurantId);
        }
        setError(err instanceof Error ? err.message : claimText.linkNotValid);
        setStep('blocked');
      }
    })();
    return () => {
      active = false;
    };
  }, [token, previewMode]);

  function openStore(target: 'ios' | 'android' = platform === 'ios' ? 'ios' : 'android') {
    window.location.href = target === 'ios' ? webConfig.iosStoreUrl : webConfig.androidStoreUrl;
  }

  function goToBindPhone() {
    setError('');
    setStep('bindPhone');
  }

  function continueToAppOrStore() {
    if (previewMode) {
      setStep('handoff');
      return;
    }
    if (platform === 'desktop') {
      setStep('handoff');
      return;
    }
    tryOpenClaimApp(token, () => openStore());
    setStep('handoff');
  }

  async function onBindPhone() {
    setError('');
    if (!phoneValid(callingCode, phone)) {
      setError(claimText.invalidPhone);
      return;
    }
    if (previewMode) {
      continueToAppOrStore();
      return;
    }
    setPending(true);
    try {
      await bindInvitePhone(token, phoneInput());
      continueToAppOrStore();
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Could not save phone number.');
    } finally {
      setPending(false);
    }
  }

  function requestDownload() {
    setError('');
    if (step === 'handoff') {
      if (platform === 'desktop') openStore();
      else tryOpenClaimApp(token, () => openStore());
      return;
    }
    goToBindPhone();
  }

  const downloadBar = (
    <ClaimDownloadBar
      platform={platform}
      onDownload={requestDownload}
      iosUrl={webConfig.iosStoreUrl}
      androidUrl={webConfig.androidStoreUrl}
      dark={step === 'landing' || step === 'loading' || step === 'blocked'}
    />
  );

  if (step === 'loading') {
    return (
      <div className={styles.shell}>
        {downloadBar}
        <div className={styles.centered}>{claimText.loading}</div>
      </div>
    );
  }

  if (step === 'blocked') {
    const blockedTitle = preview?.expired
      ? claimText.expiredTitle
      : preview?.used
        ? claimText.usedTitle
        : claimText.notFoundTitle;
    const blockedCopy = preview
      ? claimText.blockedWithName(preview.restaurantName)
      : error || claimText.blockedGeneric;
    const requestId = preview?.restaurantId ?? claimRestaurantId;
    const showClaimRequest =
      Boolean(requestId) && (preview?.expired || preview?.used);
    return (
      <div className={styles.shell}>
        {downloadBar}
        <div className={styles.blocked}>
          <h1 className={styles.blockedTitle}>{blockedTitle}</h1>
          <p className={styles.blockedCopy}>{blockedCopy}</p>
          {showClaimRequest ? (
            <p className={styles.blockedCopy}>
              <a href={claimRequestHref(requestId)}>{claimText.requestVerification}</a>
            </p>
          ) : null}
          {!preview && process.env.NODE_ENV === 'development' ? (
            <p className={styles.blockedCopy}>
              <a href="/claim/preview">{claimText.previewHint}</a>
            </p>
          ) : null}
        </div>
      </div>
    );
  }

  if (step === 'handoff' && preview) {
    return (
      <div className={styles.shellLight}>
        {downloadBar}
        <div className={styles.successCard}>
          <Image src={assetUrl('/images/logo.png')} alt="Mappetizer" width={180} height={40} />
          <h1 className={styles.successTitle}>{claimText.handoffTitle(preview.restaurantName)}</h1>
          <p className={styles.successCopy}>{claimText.handoffCopy}</p>
          <div className={styles.successStores}>
            {platform !== 'desktop' ? (
              <button
                type="button"
                className={styles.successStorePrimary}
                onClick={() => tryOpenClaimApp(token, () => openStore())}
              >
                {claimText.openApp}
              </button>
            ) : null}
            <button
              type="button"
              className={
                platform === 'desktop' ? styles.successStorePrimary : styles.successStoreSecondary
              }
              onClick={() => openStore('ios')}
            >
              {claimText.appStore}
            </button>
            <button type="button" className={styles.successStoreSecondary} onClick={() => openStore('android')}>
              {claimText.googlePlay}
            </button>
          </div>
          {platform === 'desktop' && claimUrl ? (
            <div className={styles.qrBlock}>
              <ClaimQrCode value={claimUrl} size={180} />
              <p>{claimText.scanQr}</p>
            </div>
          ) : null}
        </div>
      </div>
    );
  }

  return (
    <div className={step === 'landing' ? styles.shell : styles.shellLight}>
      {previewMode ? <div className={styles.previewBanner}>{claimText.previewHint}</div> : null}
      {downloadBar}
      {step === 'landing' && preview ? (
        <ClaimLandingView
          preview={preview}
          platform={platform}
          claimUrl={claimUrl}
          onContinue={goToBindPhone}
        />
      ) : null}
      {step === 'bindPhone' ? (
        <ClaimLoginView
          mode="bindPhone"
          callingCode={callingCode}
          phone={phone}
          onCallingCode={setCallingCode}
          onPhone={setPhone}
          codeSent={false}
          code=""
          onCode={() => undefined}
          onPrimary={onBindPhone}
          onVerify={() => undefined}
          onBack={() => {
            setError('');
            setStep('landing');
          }}
          pending={pending}
          error={error}
        />
      ) : null}
    </div>
  );
};

export default ClaimInvite;