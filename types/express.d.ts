// src/types/express.d.ts
import { User } from "@prisma/client";

declare global {
  namespace Express {
    interface Request {
      user?: User;
      org?: { id: string; slug: string } | null;
    }
  }
}

export type MembershipStatus = $Enums.MembershipStatus
export const MembershipStatus: typeof $Enums.MembershipStatus
export type AccountType = $Enums.AccountType
export const AccountType: typeof $Enums.AccountType