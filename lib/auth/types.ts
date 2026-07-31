export type AuthStatus =
  | 'loading'
  | 'signed-out'
  | 'signed-in'
  | 'unavailable';

export type AuthUser = {
  id: string;
  name: string;
  email: string;
  image?: string | null;
};

export type AuthState = {
  status: AuthStatus;
  user: AuthUser | null;
  error: string | null;
};
