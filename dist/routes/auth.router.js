import { Router } from "express";
import { login, logout, me, refreshToken, register } from "../contollers/auth.controller.js";
const router = Router();
router.post("/register", register);
router.post("/login", login);
router.post("/refresh-token", refreshToken);
router.post("/logout", logout);
router.get("/me", me);
export default router;
//# sourceMappingURL=auth.router.js.map