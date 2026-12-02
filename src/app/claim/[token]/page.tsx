import type { Metadata } from 'next';
import React, { Suspense } from 'react';
import ClaimInvite from './ClaimInvite';

export const metadata: Metadata = {
  title: 'Claim your restaurant | mappetizer',
  description: 'Verify your phone and add your restaurant to mappetizer.',
};

export function generateStaticParams() {
  return [{ token: 'preview' }];
}

type PageProps = {
  params: { token: string };
};

const Page: React.FC<PageProps> = ({ params }) => (
  <Suspense fallback={<div>Loading…</div>}>
    <ClaimInvite token={params.token} />
  </Suspense>
);

export default Page;