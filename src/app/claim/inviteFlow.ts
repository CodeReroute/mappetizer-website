import type { AttachedRestaurant } from '@/app/claim/types';

export function isRestaurantAttached(
  attached: AttachedRestaurant[] | undefined,
  restaurantName: string,
  restaurantId?: string,
): boolean {
  if (!attached?.length) return false;
  const name = restaurantName.trim().toLowerCase();
  return attached.some(
    row =>
      (restaurantId && row.restaurantId === restaurantId) ||
      row.restaurantName.trim().toLowerCase() === name,
  );
}

export function claimRequestHref(restaurantId?: string): string {
  if (!restaurantId) return '/claim-restaurant';
  return `/claim-restaurant?claim-id=${encodeURIComponent(restaurantId)}`;
}