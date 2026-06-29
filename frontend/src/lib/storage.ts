export type AuthTokens = {
  accessToken: string;
  refreshToken: string;
  organizationSlug: string;
};

const STORAGE_KEY = 'team-task-tracker.auth';

export const getStoredAuth = (): AuthTokens | null => {
  const raw = window.localStorage.getItem(STORAGE_KEY);
  if (!raw) return null;

  try {
    return JSON.parse(raw) as AuthTokens;
  } catch {
    window.localStorage.removeItem(STORAGE_KEY);
    return null;
  }
};

export const setStoredAuth = (tokens: AuthTokens): void => {
  window.localStorage.setItem(STORAGE_KEY, JSON.stringify(tokens));
  window.dispatchEvent(new Event('auth:changed'));
};

export const clearStoredAuth = (): void => {
  window.localStorage.removeItem(STORAGE_KEY);
  window.dispatchEvent(new Event('auth:changed'));
};
