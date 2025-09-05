import jwt from "jsonwebtoken";
import dotenv from "dotenv";
dotenv.config();
const JWT_SECRET = process.env.JWT_SECRET;
const JWT_REFRESH_SECRET = process.env.JWT_REFRESH_SECRET;
// Explicitly cast env values to SignOptions["expiresIn"]
const JWT_EXPIRES = (process.env.JWT_EXPIRES || "15m");
const JWT_REFRESH_EXPIRES = (process.env.JWT_REFRESH_EXPIRES || "7d");
function requireSecret(secret, name) {
    if (!secret) {
        throw new Error(`${name} is missing in environment variables`);
    }
    return secret;
}
export function signAccessToken(payload, expiresIn = JWT_EXPIRES) {
    return jwt.sign(payload, requireSecret(JWT_SECRET, "JWT_SECRET"), expiresIn ? { expiresIn } : undefined);
}
export function generateRefreshToken(payload, expiresIn = JWT_REFRESH_EXPIRES) {
    return jwt.sign(payload, requireSecret(JWT_REFRESH_SECRET, "JWT_REFRESH_SECRET"), expiresIn ? { expiresIn } : undefined);
}
export function verifyAccessToken(token) {
    return jwt.verify(token, JWT_SECRET);
}
//# sourceMappingURL=jwt.js.map