import jwt from "jsonwebtoken";
import { env } from "@/utils/env";

export interface AppJwtPayload {
  sub: string;
  email?: string;
  role?: string;
  permissions?: string[];
}

export function signAppJwt(payload: AppJwtPayload, expiresIn: string = "1h") {
  return jwt.sign(payload, (env.JWT_SECRET || "fallback-secret") as jwt.Secret, { expiresIn } as jwt.SignOptions);
}

export function verifyAppJwt(token: string): AppJwtPayload {
  return jwt.verify(token, (env.JWT_SECRET || "fallback-secret") as jwt.Secret) as AppJwtPayload;
}
