import mongoose from 'mongoose';
import dotenv from 'dotenv';
import bcrypt from 'bcryptjs'; // Import bcrypt
import User from './src/models/user.model.js';

dotenv.config();

const createAdmin = async () => {
  try {
    await mongoose.connect(process.env.MONGO_URI);
    console.log('✅ Connected to MongoDB');

    // 1. Delete the old incorrect user first
    await User.deleteOne({ email: 'admin@dopalstech.com' });
    console.log('🗑️ Cleaned up old admin data');

    // 2. Hash the password manually
    const salt = await bcrypt.genSalt(10);
    const hashedPassword = await bcrypt.hash('password123', salt);

    // 3. Create the Super Admin with the HASHED password
    const admin = new User({
      name: 'Super Admin',
      email: 'admin@dopalstech.com',
      password: hashedPassword, // Store the hash, not the plain text
      role: 'SUPER_ADMIN',
      department: 'Management'
    });

    await admin.save();
    console.log('🎉 Super Admin Created with Encrypted Password!');
    console.log('📧 Email: admin@dopalstech.com');
    console.log('🔑 Password to type in browser: password123');

    process.exit();
  } catch (error) {
    console.error('❌ Error:', error.message);
    process.exit(1);
  }
};

createAdmin();