import { PublicUser } from "../users/user.entity";

export interface AuthResponse {
  token: string;
  tokenType: "Bearer";
  user: PublicUser;
}
