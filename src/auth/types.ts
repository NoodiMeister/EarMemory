export interface AuthUser {
  playerId: string;
  email: string;
  displayName: string;
  /** Empty when player declined one-time geo consent. */
  countryCode: string;
  geoConsent: boolean;
  lifetimeCredits: number;
  bestLevel: number;
}

export interface AuthSession {
  token: string;
  user: AuthUser;
}

export interface RegisterInput {
  email: string;
  password: string;
  displayName: string;
  countryCode: string;
  geoConsent: boolean;
}

export interface LoginInput {
  email: string;
  password: string;
}

export type AuthErrorCode =
  | 'invalid'
  | 'exists'
  | 'not_found'
  | 'network'
  | 'unknown';

export class AuthError extends Error {
  code: AuthErrorCode;
  constructor(code: AuthErrorCode, message: string) {
    super(message);
    this.code = code;
  }
}
