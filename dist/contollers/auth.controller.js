import bcrypt from "bcryptjs";
import { signAccessToken } from "../utils/jwt.js";
import { makeRefreshTokenPlain, hashRefreshToken, compareRefreshToken } from "../utils/refreshToken.js";
import { UserRole, MembershipStatus, AccountType } from "@prisma/client";
import { prisma } from "../config/db.js";
import jwt from "jsonwebtoken";
const REFRESH_EXPIRES_MS = 24 * 60 * 60 * 1000; // 1 day
// POST /auth/register
export const register = async (req, res) => {
    try {
        const { name, email, password, passwordConfirm, mode, // "PERSONAL" | "ORGANIZATION" | "LINK"
        organizationName, organizationSlug, role, // optional, depends on mode
         } = req.body;
        if (!name || !email || !password || !passwordConfirm) {
            return res.status(400).json({ message: "Missing required fields" });
        }
        if (password !== passwordConfirm) {
            return res.status(400).json({ message: "Passwords do not match" });
        }
        // ensure email unique
        const existing = await prisma.user.findUnique({ where: { email } });
        if (existing) {
            return res.status(400).json({ message: "User already exists" });
        }
        const passwordHash = await bcrypt.hash(password, 12);
        let accountType;
        let assignedRole;
        let organizationId = null;
        let isApproved = false;
        let organization = null;
        // PERSONAL accounts
        if (mode === "PERSONAL") {
            accountType = AccountType.PERSONAL;
            assignedRole = UserRole.PERSONAL;
            isApproved = true;
            // Creating a new organization
        }
        else if (mode === "ORGANIZATION") {
            accountType = AccountType.ORGANIZATION;
            if (!organizationName) {
                return res.status(400).json({ message: "organizationName required" });
            }
            const roleUpper = String(role || "OWNER").toUpperCase();
            if (!["OWNER", "ADMIN"].includes(roleUpper)) {
                return res.status(400).json({ message: "Creator must be OWNER or ADMIN" });
            }
            assignedRole = roleUpper;
            // Generate unique slug
            const slugBase = organizationSlug
                ? organizationSlug.toLowerCase()
                : organizationName.trim().toLowerCase().replace(/\s+/g, "-");
            let slug = slugBase;
            let i = 1;
            while (await prisma.organization.findUnique({ where: { slug } })) {
                slug = `${slugBase}-${i++}`;
            }
            const org = await prisma.organization.create({
                data: { name: organizationName, slug },
            });
            organizationId = org.id;
            organization = { id: org.id, name: org.name, slug: org.slug };
            isApproved = true;
            // Joining an existing org
        }
        else if (mode === "LINK") {
            accountType = AccountType.ORGANIZATION;
            if (!organizationSlug) {
                return res.status(400).json({ message: "organizationSlug required for LINK mode" });
            }
            const org = await prisma.organization.findUnique({
                where: { slug: organizationSlug },
            });
            if (!org) {
                return res.status(400).json({ message: "Organization not found" });
            }
            organizationId = org.id;
            organization = { id: org.id, name: org.name, slug: org.slug };
            const roleUpper = String(role || "MEMBER").toUpperCase();
            if (!Object.values(UserRole).includes(roleUpper)) {
                return res.status(400).json({ message: "Invalid role for LINK mode" });
            }
            assignedRole = roleUpper;
            isApproved = ["OWNER", "ADMIN"].includes(assignedRole);
        }
        else {
            return res.status(400).json({ message: "Invalid mode" });
        }
        // ✅ Always use assignedRole, not raw role from body
        const user = await prisma.user.create({
            data: {
                name,
                email,
                passwordHash,
                accountType,
                role: assignedRole,
                isApproved,
                organizationId,
            },
            include: {
                organization: {
                    include: {
                        memberships: {
                            include: { user: true }, // get members and their details
                        },
                    },
                },
            },
        });
        // If organization-linked, create membership record
        if (organizationId) {
            const membership = await prisma.membership.create({
                data: {
                    userId: user.id,
                    organizationId,
                    role: assignedRole,
                    status: isApproved ? MembershipStatus.APPROVED : MembershipStatus.PENDING,
                },
                include: { organization: true },
            });
            return res.status(201).json({
                message: "Account created",
                user: {
                    id: user.id,
                    email: user.email,
                    name: user.name,
                    role: user.role,
                    accountType: user.accountType,
                    isApproved: user.isApproved,
                    organization: user.organization
                        ? {
                            id: user.organization.id,
                            name: user.organization.name,
                            slug: user.organization.slug,
                            members: user.organization.memberships.map((m) => ({
                                id: m.user.id,
                                name: m.user.name,
                                email: m.user.email,
                                role: m.role,
                                status: m.status,
                            })),
                        }
                        : null,
                },
            });
        }
        // If PERSONAL account
        return res.status(201).json({
            message: "Account created",
            user: {
                id: user.id,
                email: user.email,
                name: user.name,
                role: user.role,
                accountType: user.accountType,
                isApproved: user.isApproved,
            },
        });
    }
    catch (err) {
        console.error("register error", err);
        return res.status(500).json({ message: "Internal server error" });
    }
};
// POST /auth/login
export const login = async (req, res) => {
    try {
        console.log("➡️ login body:", req.body);
        // console.log("User logged in:", process.env.JWT_SECRET)
        let { email, password } = req.body;
        if (!email || !password) {
            return res.status(400).json({ message: "Email and password required" });
        }
        email = email.toLowerCase().trim();
        const user = await prisma.user.findUnique({
            where: { email },
            include: {
                organization: { select: { id: true, name: true, slug: true } },
            },
        });
        if (!user) {
            console.warn("❌ No user with email:", email);
            return res.status(400).json({ message: "Invalid email or password" });
        }
        console.log("✅ Found user:", user.email);
        const ok = await bcrypt.compare(password, user.passwordHash);
        console.log("🔑 Password check:", ok);
        if (!ok) {
            return res.status(400).json({ message: "Invalid email or password" });
        }
        if (!user.isApproved) {
            return res.status(403).json({ message: "Account not approved yet" });
        }
        const accessToken = signAccessToken({ id: user.id });
        console.log("🎫 Access token created");
        const plain = makeRefreshTokenPlain();
        const hashed = await hashRefreshToken(plain);
        await prisma.refreshToken.create({
            data: {
                tokenHash: hashed,
                userId: user.id,
                expiresAt: new Date(Date.now() + REFRESH_EXPIRES_MS),
            },
        });
        console.log("💾 Refresh token stored");
        res.cookie("refreshToken", plain, {
            httpOnly: true,
            secure: process.env.NODE_ENV === "production",
            sameSite: "lax",
            path: "/auth/refresh-token",
            maxAge: REFRESH_EXPIRES_MS,
        });
        return res.json({
            message: "Login successful",
            token: accessToken,
            user: {
                id: user.id,
                email: user.email,
                name: user.name,
                role: user.role,
                accountType: user.accountType,
                isApproved: user.isApproved,
                organization: user.organization
                    ? {
                        id: user.organization.id,
                        name: user.organization.name,
                        slug: user.organization.slug,
                    }
                    : null,
            },
        });
    }
    catch (err) {
        console.error("🔥 login error:", err.message, err.stack);
        return res.status(500).json({ message: "Internal server error" });
    }
};
// GET /auth/me
export const me = async (req, res) => {
    try {
        const authHeader = req.headers.authorization;
        if (!authHeader || !authHeader.startsWith("Bearer ")) {
            return res.status(401).json({ message: "Unauthorized" });
        }
        const token = authHeader.split(" ")[1];
        if (!token) {
            return res.status(401).json({ message: "Unauthorized" });
        }
        const secret = process.env.JWT_SECRET;
        if (!secret) {
            console.error("JWT_SECRET is missing in environment variables");
            return res.status(500).json({ message: "Internal server error" });
        }
        // Verify the token
        let payload;
        try {
            const decoded = jwt.verify(token, secret);
            // Check that decoded has the id property
            if (!decoded || typeof decoded !== "object" || !("id" in decoded)) {
                return res.status(401).json({ message: "Invalid or expired token" });
            }
            payload = decoded;
        }
        catch (err) {
            return res.status(401).json({ message: "Invalid or expired token" });
        }
        // Fetch user from DB
        const user = await prisma.user.findUnique({
            where: { id: payload.id },
            select: {
                id: true,
                email: true,
                name: true,
                role: true,
                accountType: true,
                isApproved: true,
                organization: { select: { id: true, name: true, slug: true } },
            },
        });
        if (!user)
            return res.status(404).json({ message: "User not found" });
        console.log("User data:", user);
        return res.json({ user });
    }
    catch (err) {
        console.error("🔥 /auth/me error:", err);
        return res.status(500).json({ message: "Internal server error" });
    }
};
// POST /auth/approve-member
export const approveMember = async (req, res) => {
    try {
        const { membershipId } = req.body;
        const userId = req.user?.id; // assuming you set req.user from JWT
        if (!userId) {
            return res.status(401).json({ message: "Unauthorized" });
        }
        // find logged-in user
        const approver = await prisma.user.findUnique({
            where: { id: userId },
            include: { organization: true },
        });
        if (!approver || !approver.organizationId) {
            return res.status(403).json({ message: "You must belong to an organization" });
        }
        // ensure approver is OWNER or ADMIN
        if (approver.role !== UserRole.OWNER && approver.role !== UserRole.ADMIN) {
            return res.status(403).json({ message: "Only OWNER or ADMIN can approve members" });
        }
        // fetch the membership to approve
        const membership = await prisma.membership.findUnique({
            where: { id: membershipId },
        });
        if (!membership) {
            return res.status(404).json({ message: "Membership not found" });
        }
        // ensure both are in same org
        if (membership.organizationId !== approver.organizationId) {
            return res.status(403).json({ message: "You cannot approve members of another organization" });
        }
        // approve membership + mark user as approved
        const updatedMembership = await prisma.membership.update({
            where: { id: membershipId },
            data: { status: MembershipStatus.APPROVED },
        });
        await prisma.user.update({
            where: { id: updatedMembership.userId },
            data: { isApproved: true },
        });
        return res.json({ message: "Member approved", membership: updatedMembership });
    }
    catch (err) {
        console.error("approveMember error", err);
        return res.status(500).json({ message: "Internal server error" });
    }
};
export const refreshToken = async (req, res) => {
    try {
        const cookie = req.cookies?.refreshToken;
        if (!cookie)
            return res.status(401).json({ message: "No refresh token" });
        // look up non-expired tokens and compare hash
        const tokens = await prisma.refreshToken.findMany({
            where: { expiresAt: { gt: new Date() } },
            orderBy: { createdAt: "desc" },
        });
        let matched = null;
        for (const t of tokens) {
            const ok = await compareRefreshToken(cookie, t.tokenHash);
            if (ok) {
                matched = t;
                break;
            }
        }
        if (!matched)
            return res.status(401).json({ message: "Invalid refresh token" });
        const user = await prisma.user.findUnique({ where: { id: matched.userId } });
        if (!user)
            return res.status(401).json({ message: "User not found" });
        // rotate: delete old and create new hashed one
        await prisma.refreshToken.delete({ where: { id: matched.id } });
        const newPlain = makeRefreshTokenPlain();
        const newHash = await hashRefreshToken(newPlain);
        await prisma.refreshToken.create({
            data: {
                tokenHash: newHash,
                userId: user.id,
                expiresAt: new Date(Date.now() + REFRESH_EXPIRES_MS),
            },
        });
        res.cookie("refreshToken", newPlain, {
            httpOnly: true,
            secure: process.env.NODE_ENV === "production",
            sameSite: "lax",
            path: "/auth/refresh-token",
            maxAge: REFRESH_EXPIRES_MS,
        });
        const accessToken = signAccessToken({ id: user.id });
        return res.json({ token: accessToken });
    }
    catch (err) {
        console.error("refresh error", err);
        return res.status(500).json({ message: "Internal server error" });
    }
};
export const logout = async (req, res) => {
    try {
        const cookie = req.cookies?.refreshToken;
        res.clearCookie("refreshToken", { path: "/auth/refresh-token" });
        if (!cookie)
            return res.status(200).json({ message: "Logged out" });
        const tokens = await prisma.refreshToken.findMany();
        for (const t of tokens) {
            const ok = await compareRefreshToken(cookie, t.tokenHash);
            if (ok) {
                await prisma.refreshToken.delete({ where: { id: t.id } });
            }
        }
        return res.json({ message: "Logged out" });
    }
    catch (err) {
        console.error("logout error", err);
        return res.status(500).json({ message: "Internal server error" });
    }
};
//# sourceMappingURL=auth.controller.js.map