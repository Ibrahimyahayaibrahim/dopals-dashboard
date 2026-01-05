import Program from '../models/Program.js';
import Participant from '../models/Participant.js'; 
import nodemailer from 'nodemailer';
import path from 'path';
import { fileURLToPath } from 'url';

// --- SETUP DIRECTORY PATHS ---
const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

// --- 1. CREATE PROGRAM ---
export const createProgram = async (req, res) => {
  try {
    const { 
      name, type, date, description, cost, departmentId, 
      frequency, flyer, proposal, courseTitle, venue, 
      startupsCount, participantsCount 
    } = req.body;

    // Explicitly handle date (Fix for "Invalid Date")
    const programDate = date ? new Date(date) : new Date();

    const program = new Program({
      name,
      type,
      date: programDate, 
      description,
      cost, 
      frequency,
      department: departmentId, 
      createdBy: req.user._id,
      flyer,
      proposal,
      courseTitle,
      venue,
      startupsCount,
      participantsCount 
    });

    const createdProgram = await program.save();
    res.status(201).json(createdProgram);
  } catch (error) {
    res.status(400).json({ message: error.message });
  }
};

// --- 2. GET ALL PROGRAMS ---
export const getAllPrograms = async (req, res) => {
  try {
    const programs = await Program.find()
      .populate('department', 'name')
      .populate('createdBy', 'name')
      .sort({ createdAt: -1 });
    res.json(programs);
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
};

// --- 3. GET PROGRAMS BY DEPARTMENT ---
export const getProgramsByDepartment = async (req, res) => {
  try {
    const programs = await Program.find({ department: req.params.departmentId })
      .populate('createdBy', 'name')
      .sort({ createdAt: -1 });
    res.json(programs);
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
};

// --- 4. GET SINGLE PROGRAM BY ID ---
export const getProgramById = async (req, res) => {
  try {
    const program = await Program.findById(req.params.id)
      .populate('department', 'name')
      .populate('createdBy', 'name email') 
      .populate('participants'); // Loads full participant profiles

    if (!program) return res.status(404).json({ message: 'Program not found' });
    res.json(program);
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
};

// --- 5. UPDATE STATUS (Approve/Reject) WITH SIDE-BY-SIDE LOGO EMAIL ---
export const updateProgramStatus = async (req, res) => {
  try {
    if (req.user.role !== 'SUPER_ADMIN' && req.user.role !== 'ADMIN') {
        return res.status(403).json({ message: "Access Denied" });
    }
    const { status } = req.body;
    
    // 1. Update DB
    const program = await Program.findByIdAndUpdate(
      req.params.id, 
      { status: status }, 
      { new: true }
    ).populate('createdBy', 'email name'); 

    // 2. Send Alert Email
    if (program && program.createdBy && program.createdBy.email) {
        try {
            const transporter = nodemailer.createTransport({
                service: 'gmail',
                auth: { user: process.env.EMAIL_USER, pass: process.env.EMAIL_PASS }
            });
            
            const logoPath = path.join(__dirname, '../../assets/logo.png');
            const color = status === 'Active' ? '#10b981' : '#ef4444'; // Green for Active, Red for Rejected
            
            const mailOptions = {
                from: `"DOPALS TECHNOLOGIES LTD" <${process.env.EMAIL_USER}>`,
                to: program.createdBy.email,
                subject: `Program Update: ${program.name} is ${status}`,
                attachments: [{ filename: 'logo.png', path: logoPath, cid: 'logo' }],
                html: `
                    <div style="font-family: Arial, sans-serif; padding: 30px; max-width: 600px; margin: 0 auto; border: 1px solid #eee; border-radius: 12px; box-shadow: 0 4px 6px rgba(0,0,0,0.05);">
                        
                        <div style="margin-bottom: 25px; border-bottom: 2px solid ${color}; padding-bottom: 15px;">
                            <table style="width: 100%; border-collapse: collapse;">
                                <tr>
                                    <td style="width: 55px; padding-right: 15px; vertical-align: middle;">
                                        <img src="cid:logo" alt="Logo" style="width: 50px; height: auto; display: block;" />
                                    </td>
                                    <td style="vertical-align: middle; text-align: left;">
                                        <h2 style="margin: 0; font-size: 18px; color: #333; line-height: 1.2;">DOPALS TECHNOLOGIES LTD</h2>
                                    </td>
                                </tr>
                            </table>
                        </div>

                        <div style="text-align: center; padding: 30px; background-color: ${color}15; border-radius: 12px;">
                            <h1 style="color: ${color}; margin: 0 0 10px 0; font-size: 32px;">${status.toUpperCase()}</h1>
                            <p style="font-size: 16px; color: #555; margin: 0;">
                                The program request for <strong>${program.name}</strong> has been updated.
                            </p>
                        </div>
                        <p style="color: #999; font-size: 12px; text-align: center; margin-top: 30px;">
                            Action taken by: <strong>${req.user.name}</strong>
                        </p>
                    </div>
                `
            };
            transporter.sendMail(mailOptions);
        } catch (e) { console.error("Email failed", e); }
    }

    res.json(program);
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
};

// --- 6. UPDATE PROGRAM DETAILS (UPDATED FOR REGISTRATION CONTROLS) ---
export const updateProgram = async (req, res) => {
  try {
    const { status, date, registrationDeadline, registrationOpen, ...rest } = req.body; 

    // Prepare the update object
    const updateData = { ...rest };

    // Explicitly handle Program Date
    if (date) {
        updateData.date = new Date(date);
    }

    // --- NEW: Handle Registration Controls ---
    if (typeof registrationOpen !== 'undefined') {
        updateData.registrationOpen = registrationOpen;
    }

    if (registrationDeadline) {
        updateData.registrationDeadline = new Date(registrationDeadline);
    } else if (registrationDeadline === null || registrationDeadline === "") {
        // Allow clearing the deadline
        updateData.registrationDeadline = null;
    }
    // -----------------------------------------

    const updatedProgram = await Program.findByIdAndUpdate(
        req.params.id, 
        updateData, 
        { new: true }
    );
    res.json(updatedProgram);
  } catch (error) {
    console.error("Update Error:", error);
    res.status(500).json({ message: error.message });
  }
};

// --- 7. MARK PROGRAM AS COMPLETED ---
export const markProgramComplete = async (req, res) => {
  try {
    const { finalReport, amountDisbursed } = req.body;
    const program = await Program.findByIdAndUpdate(
      req.params.id, 
      { 
        status: 'Completed',
        finalReport,
        amountDisbursed
      }, 
      { new: true } 
    );
    res.json(program);
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
};

// --- 8. ADD PROGRAM UPDATE (Log/Chat) ---
export const addProgramUpdate = async (req, res) => {
  try {
    const { text } = req.body;
    const program = await Program.findById(req.params.id);
    if (!program) return res.status(404).json({ message: "Program not found" });

    program.updates.push({
      text,
      user: req.user._id,
      date: new Date()
    });

    await program.save();
    res.json(program);
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
};

// --- 9. ADD PARTICIPANTS (Legacy Simple Method) ---
export const addParticipants = async (req, res) => {
  try {
    const { id } = req.params;
    const { emails } = req.body; 

    if (!Array.isArray(emails)) {
        return res.status(400).json({ message: "Invalid email list" });
    }

    const program = await Program.findByIdAndUpdate(
      id,
      { 
        $addToSet: { participants: { $each: emails } } 
      },
      { new: true }
    );

    res.json({ message: "Participants added successfully", program });
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
};

// --- 10. ADMIN ADD SINGLE PARTICIPANT (Manual Form) ---
export const addParticipantManually = async (req, res) => {
  try {
    const { id } = req.params; // Matches programId
    const { fullName, email, phone, gender, organization, state, ageGroup } = req.body;

    // Validation
    if (!email && !phone) return res.status(400).json({ message: "Email or Phone is required" });

    // Check if participant exists
    let query = [];
    if (email) query.push({ email });
    if (phone) query.push({ phone });

    let participant = await Participant.findOne({ $or: query });

    if (participant) {
        // Update existing info
        if (fullName) participant.fullName = fullName;
        if (gender) participant.gender = gender;
        if (organization) participant.organization = organization;
        if (state) participant.state = state;
        if (ageGroup) participant.ageGroup = ageGroup;
        
        // Link if not linked
        if (!participant.programs.includes(id)) {
            participant.programs.push(id);
        }
        await participant.save();
    } else {
        // Create new
        participant = await Participant.create({
            fullName, email, phone, gender, organization, state, ageGroup,
            consent: true, // Admin added -> Implied consent
            programs: [id],
            referralSource: 'Admin Manual Add'
        });
    }

    // Link to Program
    await Program.findByIdAndUpdate(id, {
        $addToSet: { participants: participant._id }
    });

    res.status(200).json({ message: "Participant added successfully" });
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
};

// --- 11. ADMIN BULK IMPORT (CSV) ---
export const importParticipants = async (req, res) => {
    try {
        const { id } = req.params;
        const { participants } = req.body; // Expects array of objects

        if (!Array.isArray(participants)) {
            return res.status(400).json({ message: "Invalid data format" });
        }

        let addedCount = 0;

        for (const p of participants) {
            // Skip rows with no contact info
            if (!p.email && !p.phone) continue;

            let query = [];
            if (p.email) query.push({ email: p.email });
            if (p.phone) query.push({ phone: p.phone });

            let participant = await Participant.findOne({ $or: query });

            if (participant) {
                if (!participant.programs.includes(id)) {
                    participant.programs.push(id);
                    await participant.save();
                }
            } else {
                participant = await Participant.create({
                    fullName: p.fullName || 'Unknown',
                    email: p.email,
                    phone: p.phone,
                    gender: p.gender,
                    organization: p.organization,
                    state: p.state,
                    consent: true,
                    programs: [id],
                    referralSource: 'Admin Bulk Import'
                });
            }

            // Link to Program
            await Program.findByIdAndUpdate(id, {
                $addToSet: { participants: participant._id }
            });
            addedCount++;
        }

        res.status(200).json({ message: `Successfully processed ${addedCount} participants.` });
    } catch (error) {
        res.status(500).json({ message: error.message });
    }
};

// --- 12. REMOVE PARTICIPANT ---
export const removeParticipant = async (req, res) => {
    try {
        const { id, participantId } = req.params; 

        // Remove Participant ID from the Program's list
        await Program.findByIdAndUpdate(id, {
            $pull: { participants: participantId }
        });

        // Remove Program ID from the Participant's history (optional but clean)
        await Participant.findByIdAndUpdate(participantId, {
            $pull: { programs: id }
        });

        res.status(200).json({ message: "Participant removed successfully" });
    } catch (error) {
        res.status(500).json({ message: error.message });
    }
};