'use client';

import React, { useEffect, useState } from 'react';
import Link from 'next/link';
import ClaimInvite from './claim/[token]/ClaimInvite';
import DeepLinkLanding, {
  type DeepLinkType,
} from './components/DeepLinkLanding/DeepLinkLanding';

const ALLOWED_TYPES = new Set<DeepLinkType>(['user', 'restaurant', 'teaser']);

type DeepLinkMatch = {
  type: DeepLinkType;
  id: string;
};

function parseDeepLinkPath(pathname: string): DeepLinkMatch | null {
  const match = pathname.match(/^\/(user|restaurant|teaser)\/([^/]+)\/?$/);
  if (!match) return null;

  const type = match[1] as DeepLinkType;
  const id = decodeURIComponent(match[2] || '').trim();
  if (!ALLOWED_TYPES.has(type) || !id) return null;

  return { type, id };
}

function parseClaimToken(pathname: string): string | null {
  const match = pathname.match(/^\/claim\/([^/]+)\/?$/);
  if (!match) return null;
  const token = decodeURIComponent(match[1] || '').trim();
  return token || null;
}

export default function NotFound() {
  const [deepLink, setDeepLink] = useState<DeepLinkMatch | null>(null);
  const [claimToken, setClaimToken] = useState<string | null>(null);
  const [ready, setReady] = useState(false);

  useEffect(() => {
    const pathname = window.location.pathname;
    setDeepLink(parseDeepLinkPath(pathname));
    setClaimToken(parseClaimToken(pathname));
    setReady(true);
  }, []);

  if (!ready) {
    return null;
  }

  if (claimToken) {
    return <ClaimInvite token={claimToken} />;
  }

  if (deepLink) {
    return <DeepLinkLanding type={deepLink.type} id={deepLink.id} />;
  }

  return (
    <main
      style={{
        minHeight: '60vh',
        display: 'flex',
        flexDirection: 'column',
        alignItems: 'center',
        justifyContent: 'center',
        gap: '12px',
        padding: '24px',
        textAlign: 'center',
      }}
    >
      <h1>Page not found</h1>
      <p>The page you are looking for does not exist.</p>
      <Link href="/">Go home</Link>
    </main>
  );
}
