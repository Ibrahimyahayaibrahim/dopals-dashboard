import express from 'express';
import { 
  createProgram, 
  getAllPrograms, 
  getProgramsByDepartment, 
  getProgramById, 
  updateProgram, 
  updateProgramStatus, 
  markProgramComplete, 
  addProgramUpdate,
  addParticipants,
  addParticipantManually, 
  importParticipants,
  removeParticipant // <--- IMPORT THIS
} from '../controllers/program.controller.js'; 
import { protect } from '../middleware/auth.middleware.js';

const router = express.Router();

router.route('/')
  .get(protect, getAllPrograms)
  .post(protect, createProgram);

router.route('/:id')
  .get(protect, getProgramById)
  .put(protect, updateProgram);

router.put('/:id/status', protect, updateProgramStatus);
router.put('/:id/complete', protect, markProgramComplete);
router.post('/:id/updates', protect, addProgramUpdate);
router.post('/:id/participants', protect, addParticipants);

// --- PARTICIPANT MANAGEMENT ---
router.post('/:id/participants/add', protect, addParticipantManually);
router.post('/:id/participants/import', protect, importParticipants);

// --- NEW DELETE ROUTE ---
router.delete('/:id/participants/:participantId', protect, removeParticipant);

router.get('/department/:departmentId', protect, getProgramsByDepartment);

export default router;