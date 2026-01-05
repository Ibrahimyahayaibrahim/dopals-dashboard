import mongoose from 'mongoose';
import bcrypt from 'bcryptjs';

const userSchema = mongoose.Schema(
  {
    // --- 1. CORE INFO (Admin Sets This) ---
    name: { type: String, required: true },
    email: { type: String, required: true, unique: true },
    password: { type: String, required: true },
    role: { type: String, enum: ['SUPER_ADMIN', 'ADMIN', 'STAFF'], default: 'STAFF' },
    position: { type: String, default: 'Staff Member' },
    department: { type: mongoose.Schema.Types.ObjectId, ref: 'Department', default: null },
    profilePicture: { type: String, default: '' },
    status: { type: String, enum: ['Active', 'Suspended'], default: 'Active' },

    // --- 2. PERSONAL DETAILS (User Sets This) ---
    phone: { type: String, default: '' },
    gender: { type: String, enum: ['Male', 'Female', 'Other', ''], default: '' },
    dob: { type: Date, default: null }, 
    address: { type: String, default: '' },
    nin: { type: String, default: '' },

    // --- 3. EMERGENCY CONTACT (Required) ---
    emergencyContact: {
        name: { type: String, default: '' },
        relationship: { type: String, default: '' },
        phone: { type: String, default: '' }
    },

    // --- 4. PROFESSIONAL (Optional) ---
    bio: { type: String, default: '' },
    linkedin: { type: String, default: '' },

    // --- FLAGS ---
    isProfileComplete: { type: Boolean, default: false } 
  },
  { timestamps: true }
);

// ... (Keep matchPassword and pre-save hooks exactly as they were) ...
userSchema.methods.matchPassword = async function (enteredPassword) {
  return await bcrypt.compare(enteredPassword, this.password);
};

userSchema.pre('save', async function () {
  if (!this.isModified('password')) {
    return;
  }
  const salt = await bcrypt.genSalt(10);
  this.password = await bcrypt.hash(this.password, salt);
});

const User = mongoose.model('User', userSchema);
export default User;