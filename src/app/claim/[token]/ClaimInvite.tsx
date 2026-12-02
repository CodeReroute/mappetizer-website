'use client';

import Image from 'next/image';
import React, { useCallback, useEffect, useMemo, useState } from 'react';
import { ClaimQrCode } from '@/app/claim/components/ClaimQrCode';
import {
  bindInvitePhone,
  fetchInvitePreview,
  redeemInvite,
  sendLoginCode,
  signupUser,
  verifyLoginCode,
} from '@/app/claim/claimApi';
import { ClaimDownloadBar } from '@/app/claim/components/ClaimDownloadBar';
import { ClaimLandingView } from '@/app/claim/components/ClaimLandingView';
import { ClaimLoginView } from '@/app/claim/components/ClaimLoginView';
import { ClaimSignupView } from '@/app/claim/components/ClaimSignupView';
import type { ClaimPlatform } from '@/app/claim/components/types';
import { demoInvitePreview, isClaimPreviewToken } from '@/app/claim/preview';
import { claimRequestHref, isRestaurantAttached } from '@/app/claim/inviteFlow';
import type { AuthSession, ClaimStep, InvitePreview } from '@/app/claim/types';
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
  const [codeSent, setCodeSent] = useState(false);
  const [restaurantName, setRestaurantName] = useState('');
  const [claimRestaurantId, setClaimRestaurantId] = useState<string | undefined>();
  const [authToken, setAuthToken] = useState('');
  const [verifiedPhone, setVerifiedPhone] = useState('');
  const [callingCode, setCallingCode] = useState('1');
  const [phone, setPhone] = useState('');
  const [code, setCode] = useState('');
  const [firstName, setFirstName] = useState('');
  const [lastName, setLastName] = useState('');
  const [dateOfBirth, setDateOfBirth] = useState('');
  const [profilePicture, setProfilePicture] = useState<File | null>(null);
  const [photoUrl, setPhotoUrl] = useState<string | null>(null);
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
    if (!profilePicture) {
      setPhotoUrl(null);
      return;
    }
    const url = URL.createObjectURL(profilePicture);
    setPhotoUrl(url);
    return () => URL.revokeObjectURL(url);
  }, [profilePicture]);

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

  async function finishAfterAuth(session: AuthSession) {
    const name = preview?.restaurantName ?? '';
    const restaurantId = preview?.restaurantId ?? claimRestaurantId;
    if (
      isRestaurantAttached(session.attachedRestaurants, name, restaurantId)
    ) {
      const attached = session.attachedRestaurants?.find(
        row =>
          (restaurantId && row.restaurantId === restaurantId) ||
          row.restaurantName.trim().toLowerCase() === name.trim().toLowerCase(),
      );
      setRestaurantName(attached?.restaurantName ?? (name || 'Restaurant'));
      setAuthToken(session.token);
      setStep('success');
      return;
    }
    await completeRedeem(session.token);
  }

  async function completeRedeem(sessionToken: string) {
    if (previewMode) {
      setRestaurantName(preview?.restaurantName ?? 'Restaurant');
      setAuthToken(sessionToken);
      setStep('success');
      return;
    }
    const redeemed = await redeemInvite(token, sessionToken);
    setRestaurantName(redeemed.restaurantName);
    setAuthToken(redeemed.token ?? sessionToken);
    setStep('success');
  }

  async function onSendCode() {
    setError('');
    if (!phoneValid(callingCode, phone)) {
      setError(claimText.invalidPhone);
      return;
    }
    if (previewMode) {
      setCodeSent(true);
      return;
    }
    setPending(true);
    try {
      await sendLoginCode(phoneInput());
      setCodeSent(true);
      setCode('');
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Could not send the code.');
    } finally {
      setPending(false);
    }
  }

  async function onVerifyCode(otp = code) {
    setError('');
    const digits = otp.replace(/\D/g, '');
    if (digits.length < 4) {
      setError(claimText.enterCode);
      return;
    }
    const input = phoneInput();
    if (previewMode) {
      if (digits === '0000') {
        setVerifiedPhone(input);
        setStep('signup');
        return;
      }
      await completeRedeem('preview-session');
      return;
    }
    setPending(true);
    try {
      const result = await verifyLoginCode(input, digits);
      if (result.kind === 'signup') {
        setVerifiedPhone(result.phoneNumber);
        setStep('signup');
        return;
      }
      await finishAfterAuth(result.session);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'That code did not work.');
    } finally {
      setPending(false);
    }
  }

  async function onSignup() {
    setError('');
    if (!verifiedPhone && !previewMode) {
      setError(claimText.verifyPhoneFirst);
      return;
    }
    if (firstName.trim().length < 3 || lastName.trim().length < 3) {
      setError(claimText.nameMin);
      return;
    }
    if (!dateOfBirth) {
      setError(claimText.dobRequired);
      return;
    }
    if (!profilePicture) {
      setError(claimText.photoRequired);
      return;
    }
    if (previewMode) {
      await completeRedeem('preview-session');
      return;
    }
    setPending(true);
    try {
      const session = await signupUser({
        firstName: firstName.trim(),
        lastName: lastName.trim(),
        phoneNumber: verifiedPhone,
        dateOfBirth,
        profilePicture,
      });
      await finishAfterAuth(session);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Could not create account.');
    } finally {
      setPending(false);
    }
  }

  async function onBindPhoneAndDownload() {
    setError('');
    if (!phoneValid(callingCode, phone)) {
      setError(claimText.invalidPhone);
      return;
    }
    if (previewMode) {
      openStore();
      return;
    }
    setPending(true);
    try {
      await bindInvitePhone(token, phoneInput());
      openStore();
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Could not save phone number.');
    } finally {
      setPending(false);
    }
  }

  function openStore(target: 'ios' | 'android' = platform === 'ios' ? 'ios' : 'android') {
    window.location.href = target === 'ios' ? webConfig.iosStoreUrl : webConfig.androidStoreUrl;
  }

  function startAuth() {
    setError('');
    setCode('');
    setCodeSent(false);
    setStep('auth');
  }

  function requestDownload() {
    setError('');
    if (authToken || verifiedPhone) {
      openStore();
      return;
    }
    setCodeSent(false);
    setStep('bindPhone');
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

  if (step === 'success' && preview) {
    return (
      <div className={styles.shellLight}>
        {downloadBar}
        <div className={styles.successCard}>
          <Image src={assetUrl('/images/logo.png')} alt="Mappetizer" width={180} height={40} />
          <h1 className={styles.successTitle}>{claimText.successLine(restaurantName)}</h1>
          <p className={styles.successCopy}>{claimText.successSub}</p>
          <div className={styles.successStores}>
            <button type="button" className={styles.successStorePrimary} onClick={() => openStore('ios')}>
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
          onAuth={startAuth}
        />
      ) : null}
      {step === 'auth' ? (
        <ClaimLoginView
          mode="auth"
          callingCode={callingCode}
          phone={phone}
          onCallingCode={setCallingCode}
          onPhone={value => {
            setPhone(value);
            if (codeSent) setCodeSent(false);
          }}
          codeSent={codeSent}
          code={code}
          onCode={setCode}
          onPrimary={() => (codeSent ? void onVerifyCode() : void onSendCode())}
          onResend={onSendCode}
          onVerify={onVerifyCode}
          onBack={() => {
            setError('');
            if (codeSent) setCodeSent(false);
            else setStep('landing');
          }}
          pending={pending}
          error={error}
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
          onPrimary={onBindPhoneAndDownload}
          onVerify={() => undefined}
          onBack={() => {
            setError('');
            setStep('landing');
          }}
          pending={pending}
          error={error}
        />
      ) : null}
      {step === 'signup' ? (
        <ClaimSignupView
          firstName={firstName}
          lastName={lastName}
          dateOfBirth={dateOfBirth}
          photoUrl={photoUrl}
          onFirstName={setFirstName}
          onLastName={setLastName}
          onDateOfBirth={setDateOfBirth}
          onPhoto={setProfilePicture}
          onSave={onSignup}
          onBack={() => {
            setError('');
            setStep('auth');
            setCodeSent(true);
          }}
          pending={pending}
          error={error}
        />
      ) : null}
    </div>
  );
};

export default ClaimInvite;