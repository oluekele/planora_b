import jwt, { SignOptions } from "jsonwebtoken";
import dotenv from "dotenv";
dotenv.config();


export interface JwtPayload {
  id: string;
  iat?: number;
  exp?: number;
}

const JWT_SECRET = process.env.JWT_SECRET!;
const JWT_REFRESH_SECRET = process.env.JWT_REFRESH_SECRET!;

// Explicitly cast env values to SignOptions["expiresIn"]
const JWT_EXPIRES = (process.env.JWT_EXPIRES || "15m") as SignOptions["expiresIn"];
const JWT_REFRESH_EXPIRES = (process.env.JWT_REFRESH_EXPIRES || "7d") as SignOptions["expiresIn"];

function requireSecret(secret: string | undefined, name: string): string {
  if (!secret) {
    throw new Error(`${name} is missing in environment variables`);
  }
  return secret;
}

export function signAccessToken(
  payload: object,
  expiresIn: SignOptions["expiresIn"] = JWT_EXPIRES
): string {
  return jwt.sign(
    payload,
    requireSecret(JWT_SECRET, "JWT_SECRET"),
    expiresIn ? { expiresIn } : undefined
  );
}

export function generateRefreshToken(
  payload: object,
  expiresIn: SignOptions["expiresIn"] = JWT_REFRESH_EXPIRES
): string {
  return jwt.sign(
    payload,
    requireSecret(JWT_REFRESH_SECRET, "JWT_REFRESH_SECRET"),
    expiresIn ? { expiresIn } : undefined
  );
}

export function verifyAccessToken(token: string) {
  return jwt.verify(token, JWT_SECRET);
}