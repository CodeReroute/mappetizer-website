import { webConfig } from '@/app/components/utils/webConfig';
import { claimText } from '@/app/claim/text';
import type { AuthSession, InvitePreview, RedeemResult } from '@/app/claim/types';
import { ClaimApiError } from '@/app/claim/types';

const apiBase = () => webConfig.apiUrl.replace(/\/$/, '');

/** Simple POST (no CORS preflight) — API accepts urlencoded like JSON for login routes. */
async function postForm(
  path: string,
  fields: Record<string, string>,
  extraHeaders?: Record<string, string>,
): Promise<Response> {
  try {
    return await fetch(`${apiBase()}${path}`, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/x-www-form-urlencoded;charset=UTF-8',
        ...extraHeaders,
      },
      body: new URLSearchParams(fields),
    });
  } catch {
    throw new Error(claimText.networkError);
  }
}

type ErrorBody = {
  message?: string | string[];
  error?: string;
  restaurantId?: string;
};

function messageFromBody(data: ErrorBody | undefined, fallback: string): string {
  const raw = data?.message;
  if (Array.isArray(raw)) return raw[0] || fallback;
  if (typeof raw === 'string' && raw.trim()) return raw;
  if (typeof data?.error === 'string' && data.error.trim()) return data.error;
  return fallback;
}

function throwApiError(response: Response, body: ErrorBody | undefined, fallback: string): never {
  const message =
    response.status === 404
      ? messageFromBody(body, claimText.linkNotValid)
      : response.status === 409
        ? messageFromBody(body, claimText.redeemUsed)
        : response.status === 410
          ? messageFromBody(body, claimText.redeemExpired)
          : response.status === 429
            ? messageFromBody(body, claimText.tooManyRequests)
            : messageFromBody(body, fallback);
  throw new ClaimApiError(message, response.status, body?.restaurantId);
}

async function readErrorBody(response: Response): Promise<ErrorBody | undefined> {
  try {
    return (await response.json()) as ErrorBody;
  } catch {
    return undefined;
  }
}

function parseAuthSession(data: {
  token?: string;
  attachedRestaurants?: AuthSession['attachedRestaurants'];
}): AuthSession {
  if (!data.token) {
    throw new Error('Sign-in response was missing a session.');
  }
  return {
    token: data.token,
    attachedRestaurants: data.attachedRestaurants,
  };
}

export async function fetchInvitePreview(token: string): Promise<InvitePreview> {
  let response: Response;
  try {
    response = await fetch(`${apiBase()}/v1/restaurant/invites/${encodeURIComponent(token)}`);
  } catch {
    throw new Error(claimText.networkError);
  }
  if (!response.ok) {
    const body = await readErrorBody(response);
    throwApiError(response, body, claimText.linkNotValid);
  }
  return (await response.json()) as InvitePreview;
}

export async function sendLoginCode(input: string): Promise<void> {
  const response = await postForm('/v1/user/login/password-less/generate-code', { input });
  if (!response.ok) {
    const body = await readErrorBody(response);
    throwApiError(response, body, 'Could not send the code.');
  }
}

export async function verifyLoginCode(
  input: string,
  code: string,
): Promise<{ kind: 'session'; session: AuthSession } | { kind: 'signup'; phoneNumber: string }> {
  const response = await postForm('/v1/user/login/password-less/verify-code', {
    input,
    code,
    fcmToken: 'web',
  });

  if (response.status === 422) {
    const body = (await response.json().catch(() => ({}))) as { phoneNumber?: string };
    return { kind: 'signup', phoneNumber: body.phoneNumber || input };
  }

  if (!response.ok) {
    const body = await readErrorBody(response);
    throwApiError(response, body, 'That code did not work.');
  }

  const data = (await response.json()) as Parameters<typeof parseAuthSession>[0];
  return { kind: 'session', session: parseAuthSession(data) };
}

export async function signupUser(fields: {
  firstName: string;
  lastName: string;
  phoneNumber: string;
  dateOfBirth: string;
  profilePicture: File;
}): Promise<AuthSession> {
  const form = new FormData();
  form.append('firstName', fields.firstName);
  form.append('lastName', fields.lastName);
  form.append('phoneNumber', fields.phoneNumber);
  form.append('dateOfBirth', fields.dateOfBirth);
  form.append('profilePicture', fields.profilePicture);

  let response: Response;
  try {
    response = await fetch(`${apiBase()}/v1/user/signup`, { method: 'POST', body: form });
  } catch {
    throw new Error(claimText.networkError);
  }
  if (!response.ok) {
    const body = await readErrorBody(response);
    throwApiError(response, body, 'Could not create account.');
  }

  const data = (await response.json()) as Parameters<typeof parseAuthSession>[0];
  return parseAuthSession(data);
}

export async function redeemInvite(linkToken: string, authToken: string): Promise<RedeemResult> {
  const response = await postForm(
    '/v1/restaurant/invites/redeem',
    { token: linkToken },
    { token: authToken },
  );
  if (!response.ok) {
    const body = await readErrorBody(response);
    throwApiError(response, body, claimText.redeemFailed);
  }
  return (await response.json()) as RedeemResult;
}

export async function bindInvitePhone(token: string, phone: string): Promise<void> {
  const response = await postForm(
    `/v1/restaurant/invites/${encodeURIComponent(token)}/bind-phone`,
    { phone },
  );
  if (!response.ok) {
    const body = await readErrorBody(response);
    throwApiError(response, body, 'Could not save phone number.');
  }
}