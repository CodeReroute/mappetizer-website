import type { InvitePreview } from '@/app/claim/types';

export const claimPreviewToken = 'preview';

export const demoInvitePreview: InvitePreview = {
  restaurantName: "Mario's",
  profileUrl: null,
  expired: false,
  used: false,
};

export function isClaimPreviewToken(token: string): boolean {
  return process.env.NODE_ENV === 'development' && token === claimPreviewToken;
}