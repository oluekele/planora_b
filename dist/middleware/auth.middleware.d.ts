import { Request, Response, NextFunction } from "express";
import { UserRole } from "@prisma/client";
export declare const authRequired: (req: Request, res: Response, next: NextFunction) => Promise<Response<any, Record<string, any>> | undefined>;
export declare const requireOrgRole: (allowed?: UserRole[]) => (req: Request, res: Response, next: NextFunction) => Promise<Response<any, Record<string, any>> | undefined>;
//# sourceMappingURL=auth.middleware.d.ts.map