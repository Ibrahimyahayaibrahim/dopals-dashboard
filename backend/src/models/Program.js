import mongoose from 'mongoose';

// 1. Define the Update/Chat Schema
const updateSchema = new mongoose.Schema({
  text: { type: String, required: true },
  user: { type: mongoose.Schema.Types.ObjectId, ref: 'User' },
  date: { type: Date, default: Date.now }
});

const programSchema = mongoose.Schema({
  // --- Basic Info ---
  name: { type: String, required: true },
  title: { type: String }, 
  type: { type: String, required: true, enum: ['Training', 'Event', 'Project', 'Pitch-IT'] },
  
  // --- CRITICAL FIELD: DATE ---
  date: { type: Date }, 
  
  // --- Relationships ---
  department: { type: mongoose.Schema.Types.ObjectId, ref: 'Department', required: true },
  createdBy: { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true },
  
  // --- Status & Finance ---
  status: { type: String, default: 'Pending' },
  budget: { type: Number, default: 0 }, 
  cost: { type: Number, default: 0 },
  
  // --- Details ---
  description: { type: String },
  venue: { type: String },
  frequency: { type: String },
  flyer: { type: String },
  proposal: { type: String },
  
  // --- Extras ---
  courseTitle: { type: String },
  startupsCount: { type: Number },

  // --- NEW: REGISTRATION CONTROLS ---
  registrationOpen: { type: Boolean, default: true }, 
  registrationDeadline: { type: Date },
  // ----------------------------------

  // --- Live Updates (Chat) ---
  updates: [updateSchema],

  // --- PARTICIPANTS (CRM LINKING) ---
  participants: [{ 
    type: mongoose.Schema.Types.ObjectId, 
    ref: 'Participant' 
  }],
  
  participantsCount: { type: Number, default: 0 },

}, { timestamps: true });

const Program = mongoose.model('Program', programSchema);
export default Program;