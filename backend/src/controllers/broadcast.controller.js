import nodemailer from 'nodemailer';
import twilio from 'twilio'; 
import User from '../models/user.model.js';
import Program from '../models/Program.js'; 
import BroadcastLog from '../models/broadcastLog.model.js';
import path from 'path';
import { fileURLToPath } from 'url';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

// --- HELPER: FORMAT PHONE NUMBER ---
const formatPhoneNumber = (phone) => {
    if (!phone) return null;
    let p = phone.toString().replace(/\D/g, ''); 
    // Nigerian formatting logic
    if (p.startsWith('0') && p.length === 11) return '+234' + p.substring(1);
    if (p.startsWith('234') && p.length === 13) return '+' + p;
    return '+' + p; 
};

// --- 1. SEND BROADCAST ---
export const sendBroadcast = async (req, res) => {
  try {
    // REMOVED 'sms' from default channels
    const { audience, targetProgramIds, manualRecipients, csvRecipients, subject, message, channels = ['email'] } = req.body;
    const currentUser = req.user; 

    let targets = []; 
    let programNames = [];

    // --- DETERMINE RECIPIENTS (Same Logic) ---
    switch (audience) {
      case 'general':
        let query = { status: 'Active' };
        if (currentUser.role === 'ADMIN') query.department = currentUser.department;
        const staff = await User.find(query).select('email phone');
        targets = staff.map(u => ({ email: u.email, phone: u.phone }));
        break;

      case 'manual':
        targets = (manualRecipients || []).map(r => ({ email: r, phone: null }));
        break;

      case 'csv':
        targets = (csvRecipients || []).map(r => ({ email: r.email, phone: r.phone }));
        break;

      case 'program':
        let progQuery = {};
        if (!targetProgramIds.includes('ALL_PROGRAMS')) progQuery._id = { $in: targetProgramIds };
        if (currentUser.role === 'ADMIN') progQuery.department = currentUser.department;

        const selectedPrograms = await Program.find(progQuery).populate('participants'); 
        selectedPrograms.forEach(prog => {
            programNames.push(prog.name);
            if (prog.participants && Array.isArray(prog.participants)) {
                const participants = prog.participants.map(p => {
                    if (typeof p === 'string') return { email: p, phone: null }; 
                    return { email: p.email, phone: p.phone };
                });
                targets.push(...participants);
            }
        });
        break;
      default:
        return res.status(400).json({ message: "Invalid audience type" });
    }

    // Filter duplicates
    const uniqueTargets = [];
    const seen = new Set();
    for (const t of targets) {
        if (t.email && !seen.has(t.email)) {
            seen.add(t.email);
            uniqueTargets.push(t);
        } else if (t.phone && !seen.has(t.phone)) {
             seen.add(t.phone);
             uniqueTargets.push(t);
        }
    }

    if (uniqueTargets.length === 0) return res.status(400).json({ message: "No valid recipients found." });

    // --- INITIALIZE SERVICES ---
    let twilioClient;
    // Only initialize if WhatsApp is selected
    if (channels.includes('whatsapp')) {
        if (process.env.TWILIO_ACCOUNT_SID && process.env.TWILIO_AUTH_TOKEN) {
            twilioClient = twilio(process.env.TWILIO_ACCOUNT_SID, process.env.TWILIO_AUTH_TOKEN);
        } else {
            console.warn("Twilio credentials missing for WhatsApp");
        }
    }

    // --- EXECUTE SENDING ---
    const results = { email: 0, whatsapp: 0, errors: 0 }; // SMS Removed from tracking

    // 1. SEND EMAILS
    if (channels.includes('email')) {
        const emailRecipients = uniqueTargets.map(t => t.email).filter(e => e && e.includes('@'));
        if (emailRecipients.length > 0) {
            try {
                const transporter = nodemailer.createTransport({
                    service: 'gmail',
                    auth: { user: process.env.EMAIL_USER, pass: process.env.EMAIL_PASS }
                });

                const logoPath = path.join(__dirname, '../../assets/logo.png');
                const mailOptions = {
                    from: `"DOPALS TECHNOLOGIES LTD" <${process.env.EMAIL_USER}>`,
                    bcc: emailRecipients, 
                    subject: subject,
                    attachments: [{ filename: 'logo.png', path: logoPath, cid: 'logo' }],
                    html: `<!DOCTYPE html PUBLIC "-//W3C//DTD XHTML 1.0 Transitional//EN" "http://www.w3.org/TR/xhtml1/DTD/xhtml1-transitional.dtd"><html xmlns="http://www.w3.org/1999/xhtml"><head><meta name="viewport" content="width=device-width, initial-scale=1.0" /><meta http-equiv="Content-Type" content="text/html; charset=UTF-8" /><title>${subject}</title><style type="text/css">body{width:100%!important;height:100%!important;margin:0;padding:0;background-color:#F3F4F6;font-family:'Helvetica Neue',Helvetica,Arial,sans-serif}.email-container{width:100%;max-width:600px;margin:0 auto;background-color:#ffffff;border-radius:8px;overflow:hidden;box-shadow:0 4px 10px rgba(0,0,0,0.05)}.header{background-color:#047857;padding:40px 20px;text-align:center}.logo{width:50px;height:auto;margin-bottom:15px;background:white;padding:8px;border-radius:8px;box-shadow:0 2px 4px rgba(0,0,0,0.1)}.company-name{color:#ffffff;font-size:18px;font-weight:700;margin:0;letter-spacing:0.5px;text-transform:uppercase}.content{padding:40px 30px;background-color:#ffffff;text-align:left}.message-body{font-size:16px;line-height:1.6;color:#374151;text-align:left}.divider{border-top:1px solid #E5E7EB;margin:30px 0}.footer{background-color:#F9FAFB;padding:25px;text-align:center;color:#6B7280;font-size:12px;border-top:1px solid #E5E7EB}h1{font-size:24px;color:#111827;margin-top:0;margin-bottom:20px;font-weight:800;text-align:center}</style></head><body><table role="presentation" border="0" cellpadding="0" cellspacing="0" width="100%"><tr><td align="center" style="padding:40px 0;"><div class="email-container"><div class="header"><img src="cid:logo" alt="Logo" class="logo" /><h1 class="company-name">DOPALS TECHNOLOGIES LTD</h1></div><div class="content"><h1 style="color:#047857;">${subject}</h1><div class="message-body">${message.replace(/\n/g, '<br>')}</div><div class="divider"></div><p style="font-size:14px;color:#6B7280;margin:0;text-align:center;">This message is an official broadcast from the Dopals Tech administration team.</p></div><div class="footer"><p style="margin-bottom:10px;">Sent by <strong>${currentUser.name}</strong></p><p style="margin:0;">&copy; ${new Date().getFullYear()} Dopals Technologies Ltd.<br/>All rights reserved.</p></div></div></td></tr></table></body></html>`
                };

                await transporter.sendMail(mailOptions);
                results.email = emailRecipients.length;
            } catch (err) {
                console.error("Email failed:", err);
            }
        }
    }

    // 2. SEND WHATSAPP ONLY (SMS Removed)
    if (channels.includes('whatsapp') && twilioClient) {
        const phonePromises = uniqueTargets.map(async (t) => {
            const phone = formatPhoneNumber(t.phone);
            if (!phone) return;

            try {
                // Twilio WhatsApp requires a specific template or Sandbox session
                await twilioClient.messages.create({
                    body: `*${subject}*\n\n${message}\n\n_Sent by Dopals Tech Admin_`,
                    from: `whatsapp:${process.env.TWILIO_WHATSAPP_NUMBER}`,
                    to: `whatsapp:${phone}`
                });
                results.whatsapp++;
            } catch (e) { 
                console.error(`WhatsApp failed for ${phone}`, e.message); 
                results.errors++;
            }
        });

        await Promise.allSettled(phonePromises);
    }

    // --- LOGGING ---
    await BroadcastLog.create({
        sender: currentUser._id,
        audienceType: audience,
        targetPrograms: programNames,
        subject,
        message,
        recipientCount: uniqueTargets.length,
        channels: channels 
    });

    res.status(200).json({ 
        message: `Broadcast complete.`, 
        details: results 
    });

  } catch (error) {
    console.error("Broadcast Error:", error);
    res.status(500).json({ message: "Failed to send broadcast", error: error.message });
  }
};

// --- 2. GET BROADCAST HISTORY ---
export const getBroadcastHistory = async (req, res) => {
    try {
        const currentUser = req.user;
        let query = {};
        if (currentUser.role !== 'SUPER_ADMIN') {
            query.sender = currentUser._id;
        }
        const logs = await BroadcastLog.find(query)
            .populate('sender', 'name')
            .sort({ createdAt: -1 }); 
        res.json(logs);
    } catch (error) {
        res.status(500).json({ message: error.message });
    }
};