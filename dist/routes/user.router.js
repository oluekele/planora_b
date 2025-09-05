// src/routes/user.router.ts
import express from "express";
import { getAllUsers } from "../contollers/user.controller.js";
const router = express.Router();
// get all users
router.get('/', getAllUsers);
export default router;
//# sourceMappingURL=user.router.js.map