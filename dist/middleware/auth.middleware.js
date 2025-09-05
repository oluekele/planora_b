import { prisma } from "../config/db.js";
import { UserRole } from "@prisma/client";
import { AccountType, MembershipStatus } from "../../types/express.js";
import { verifyAccessToken } from "../utils/jwt.js";
export const authRequired = async (req, res, next) => {
    const header = req.headers.authorization;
    if (!header || !header.startsWith("Bearer "))
        return res.status(401).json({ message: "Unauthorized" });
    const token = header.split(" ")[1];
    try {
        const payload = verifyAccessToken(token);
        if (!payload?.id)
            return res.status(401).json({ message: "Unauthorized" });
        const user = await prisma.user.findUnique({ where: { id: payload.id }, include: { organization: true } });
        if (!user)
            return res.status(401).json({ message: "Unauthorized" });
        // compare with enum constant
        if (user.accountType === AccountType.ORGANIZATION && !user.isApproved && !(user.role === UserRole.OWNER || user.role === UserRole.ADMIN)) {
            return res.status(403).json({ message: "Account pending approval" });
        }
        req.user = user;
        next();
    }
    catch (err) {
        console.error("auth error", err);
        return res.status(401).json({ message: "Invalid token" });
    }
};
export const requireOrgRole = (allowed = [UserRole.ADMIN, UserRole.OWNER]) => {
    return async (req, res, next) => {
        try {
            const slug = String(req.params.slug || req.headers["x-org-slug"] || "");
            if (!slug)
                return res.status(400).json({ message: "Organization slug required" });
            const org = await prisma.organization.findUnique({ where: { slug } });
            if (!org)
                return res.status(404).json({ message: "Organization not found" });
            if (!req.user)
                return res.status(401).json({ message: "Unauthorized" });
            const membership = await prisma.membership.findFirst({
                where: {
                    userId: req.user.id,
                    organizationId: org.id,
                    status: MembershipStatus.APPROVED,
                },
            });
            if (!membership)
                return res.status(403).json({ message: "Not a member or not approved" });
            if (!allowed.includes(membership.role))
                return res.status(403).json({ message: "Insufficient role" });
            req.org = { id: org.id, slug: org.slug };
            next();
        }
        catch (err) {
            console.error("requireOrgRole error:", err);
            return res.status(500).json({ message: "Internal server error" });
        }
    };
};
//# sourceMappingURL=auth.middleware.js.map