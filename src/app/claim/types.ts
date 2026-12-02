export type InvitePreview = {
  restaurantName: string;
  profileUrl?: string | null;
  expired: boolean;
  used: boolean;
  restaurantId?: string;
};

export type AttachedRestaurant = {
  restaurantId: string;
  restaurantName: string;
};

export type AuthSession = {
  token: string;
  attachedRestaurants?: AttachedRestaurant[];
};

export type RedeemResult = {
  restaurantId: string;
  restaurantName: string;
  token?: string;
  user?: unknown;
};

export type ClaimStep =
  | 'loading'
  | 'landing'
  | 'auth'
  | 'signup'
  | 'bindPhone'
  | 'success'
  | 'blocked';

export class ClaimApiError extends Error {
  status: number;
  restaurantId?: string;

  constructor(message: string, status: number, restaurantId?: string) {
    super(message);
    this.status = status;
    this.restaurantId = restaurantId;
  }
}