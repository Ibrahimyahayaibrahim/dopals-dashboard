import express from "express";
import { registerSuperAdmin, login } from "../controllers/auth.controller.js";

const router = express.Router();

router.post("/register-super-admin", registerSuperAdmin);
router.post("/login", login);

export default router;