'use client';

import dynamic from 'next/dynamic';
import React from 'react';

const QRCode = dynamic(() => import('react-qr-code'), { ssr: false });

type ClaimQrCodeProps = {
  value: string;
  size?: number;
  className?: string;
};

export const ClaimQrCode: React.FC<ClaimQrCodeProps> = ({ value, size = 160, className }) => (
  <div className={className}>
    <QRCode value={value} size={size} />
  </div>
);