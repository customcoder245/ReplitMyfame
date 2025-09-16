// User types for the application
export interface User {
  id: number;
  username: string;
  email: string;
  isAdmin: boolean;
  isTrusted: boolean;
}

export interface LoginCredentials {
  email: string;
  password: string;
}

export interface RegisterCredentials {
  username: string;
  email: string;
  password: string;
}