import express from 'express';
import { getPublicProgram, registerParticipant } from '../controllers/public.controller.js';

const router = express.Router();

// NOTE: No "protect" middleware here because these are public!
router.get('/program/:id', getPublicProgram);
router.post('/register/:programId', registerParticipant);

export default router;