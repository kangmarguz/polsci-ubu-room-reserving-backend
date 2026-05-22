import { UserRole } from "../users/user-role.enum";

export interface AuthUser {
  id: string;
  email: string;
  role: UserRole;
  mustChangePassword: boolean;
}

export interface JwtPayload {
  sub: string;
  email: string;
  role: UserRole;
  mustChangePassword?: boolean;
}

export interface AuthenticatedRequest {
  headers: {
    authorization?: string;
  };
  user?: AuthUser;
}
