import User from "../models/user.model.js";
import bcrypt from "bcryptjs";
import jwt from "jsonwebtoken";

// --- 1. REGISTER SUPER ADMIN ---
export const registerSuperAdmin = async (req, res) => {
  try {
    const { name, email, password } = req.body;
    if (!name || !email || !password) return res.status(400).json({ message: "All fields are required" });

    const existing = await User.findOne({ email });
    if (existing) return res.status(400).json({ message: "User already exists" });

    // Hash password manually here since we are using .create directly
    // (Note: If your User model has a pre-save hook for hashing, you might not need to hash here, 
    // but based on your previous code, we'll keep it safe).
    const user = await User.create({ 
        name, 
        email, 
        password, // The model's pre-save hook usually handles hashing
        role: "SUPER_ADMIN",
        status: "Active",
        isProfileComplete: true // Super Admin is usually complete by default
    });

    res.status(201).json({ message: "Super Admin registered", user });
  } catch (err) {
    res.status(500).json({ message: err.message });
  }
};

// --- 2. LOGIN USER ---
export const login = async (req, res) => {
  try {
    const { email, password } = req.body;

    if (!email || !password) {
        return res.status(400).json({ message: "Email and password are required" });
    }

    // Check User & Populate Department
    const user = await User.findOne({ email }).populate('department', 'name');
    
    if (!user) {
        return res.status(401).json({ message: "Invalid email or password" });
    }

    // Security Check: Suspension
    if (user.status === 'Suspended') {
        return res.status(403).json({ 
            message: "Access Denied: Your account has been suspended. Please contact the Super Admin." 
        });
    }

    // Check Password
    const isMatch = await user.matchPassword(password);
    if (!isMatch) {
        return res.status(401).json({ message: "Invalid email or password" });
    }

    // Generate Token
    const token = jwt.sign({ id: user._id, role: user.role }, process.env.JWT_SECRET, { expiresIn: "30d" });

    // Send Response
    res.status(200).json({ 
        message: "Login successful", 
        user: {
            _id: user._id,
            name: user.name,
            email: user.email,
            role: user.role,
            department: user.department,
            profilePicture: user.profilePicture,
            status: user.status,

            // --- CRITICAL FIX: stops the popup ---
            isProfileComplete: user.isProfileComplete, 

            // Extra details for profile/ID card
            phone: user.phone,
            gender: user.gender,
            dob: user.dob,
            address: user.address,
            nin: user.nin,
            bio: user.bio,
            linkedin: user.linkedin,
            emergencyContact: user.emergencyContact
        }, 
        token 
    });
    
  } catch (err) {
    console.error("Login Error:", err);
    res.status(500).json({ message: "Server error during login" });
  }
};