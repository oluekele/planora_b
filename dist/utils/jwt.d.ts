import jwt, { SignOptions } from "jsonwebtoken";
export interface JwtPayload {
    id: string;
    iat?: number;
    exp?: number;
}
export declare function signAccessToken(payload: object, expiresIn?: SignOptions["expiresIn"]): string;
export declare function generateRefreshToken(payload: object, expiresIn?: SignOptions["expiresIn"]): string;
export declare function verifyAccessToken(token: string): string | jwt.JwtPayload;
//# sourceMappingURL=jwt.d.ts.map