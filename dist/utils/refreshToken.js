// src/utils/refreshToken.ts
import crypto from "crypto";
import bcrypt from "bcryptjs";
export function makeRefreshTokenPlain() {
    // random 64 bytes hex -> long safe token
    return crypto.randomBytes(48).toString("hex");
}
export async function hashRefreshToken(token) {
    const salt = await bcrypt.genSalt(10);
    return bcrypt.hash(token, salt);
}
export async function compareRefreshToken(token, hash) {
    return bcrypt.compare(token, hash);
}
//# sourceMappingURL=refreshToken.js.map