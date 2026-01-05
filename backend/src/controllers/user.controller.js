import User from '../models/user.model.js';
import generateToken from '../utils/generateToken.js';
import bcrypt from 'bcryptjs';

// --- 1. AUTH USER (Login) ---
export const authUser = async (req, res) => {
  try {
    const { email, password } = req.body;
    const user = await User.findOne({ email }).populate('department', 'name');

    if (user && (await user.matchPassword(password))) {
      if (user.status === 'Suspended') {
          return res.status(403).json({ message: 'Your account has been suspended. Contact Admin.' });
      }

      res.json({
        _id: user._id,
        name: user.name,
        email: user.email,
        role: user.role,
        position: user.position,
        department: user.department,
        profilePicture: user.profilePicture,
        isProfileComplete: user.isProfileComplete,
        token: generateToken(user._id),
      });
    } else {
      res.status(401).json({ message: 'Invalid email or password' });
    }
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
};

// --- 2. CREATE STAFF (Admin Action) ---
// Previously 'registerUser'
export const createStaff = async (req, res) => {
  try {
    const { name, email, password, role, position, department } = req.body;

    const userExists = await User.findOne({ email });
    if (userExists) {
      return res.status(400).json({ message: 'User already exists' });
    }

    const user = await User.create({
      name,
      email,
      password,
      role: role || 'STAFF',
      position,
      department
    });

    if (user) {
      res.status(201).json({
        _id: user._id,
        name: user.name,
        email: user.email,
        role: user.role,
        department: user.department,
      });
    } else {
      res.status(400).json({ message: 'Invalid user data' });
    }
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
};

// --- 3. GET USER PROFILE ---
export const getUserProfile = async (req, res) => {
  try {
    const user = await User.findById(req.user._id).populate('department', 'name');

    if (user) {
      res.json({
        _id: user._id,
        name: user.name,
        email: user.email,
        role: user.role,
        position: user.position,
        department: user.department,
        profilePicture: user.profilePicture,
        isProfileComplete: user.isProfileComplete
      });
    } else {
      res.status(404).json({ message: 'User not found' });
    }
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
};

// --- 4. UPDATE USER PROFILE ---
export const updateUserProfile = async (req, res) => {
  try {
    const user = await User.findById(req.user._id);

    if (user) {
      user.name = req.body.name || user.name;
      // user.email = req.body.email || user.email; // Uncomment if you want to allow email updates
      user.position = req.body.position || user.position;
      
      if (!user.isProfileComplete) user.isProfileComplete = true;

      const updatedUser = await user.save();

      res.json({
        _id: updatedUser._id,
        name: updatedUser.name,
        email: updatedUser.email,
        role: updatedUser.role,
        position: updatedUser.position,
        profilePicture: updatedUser.profilePicture,
        isProfileComplete: updatedUser.isProfileComplete,
        token: generateToken(updatedUser._id),
      });
    } else {
      res.status(404).json({ message: 'User not found' });
    }
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
};

// --- 5. CHANGE PASSWORD ---
export const updatePassword = async (req, res) => {
  try {
    const { currentPassword, newPassword } = req.body;
    const user = await User.findById(req.user._id);

    if (!user) {
        return res.status(404).json({ message: "User not found" });
    }

    const isMatch = await user.matchPassword(currentPassword);
    if (!isMatch) {
        return res.status(400).json({ message: "Incorrect current password" });
    }

    user.password = newPassword; 
    await user.save();

    res.json({ message: "Password updated successfully" });
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
};

// --- 6. UPLOAD PROFILE PICTURE ---
// Matches 'uploadProfilePicture' in router
export const uploadProfilePicture = async (req, res) => {
    try {
        if (!req.file) {
            return res.status(400).json({ message: "No file uploaded" });
        }

        const imagePath = `/uploads/${req.file.filename}`;

        const user = await User.findById(req.user._id);
        if (user) {
            user.profilePicture = imagePath;
            if (!user.isProfileComplete) user.isProfileComplete = true;
            await user.save();
            
            res.json({ 
                message: "Image uploaded successfully", 
                profilePicture: imagePath 
            });
        } else {
            res.status(404).json({ message: "User not found" });
        }
    } catch (error) {
        res.status(500).json({ message: error.message });
    }
};

// --- 7. GET ALL STAFF (Admin) ---
// Previously 'getUsers'
export const getAllStaff = async (req, res) => {
  try {
    const users = await User.find({})
        .populate('department', 'name')
        .select('-password')
        .sort({ createdAt: -1 });
    res.json(users);
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
};

// --- 8. DELETE USER (Admin) ---
export const deleteUser = async (req, res) => {
  try {
    const user = await User.findById(req.params.id);

    if (user) {
      if (user.role === 'SUPER_ADMIN') {
          return res.status(403).json({ message: "Cannot delete Super Admin" });
      }
      await user.deleteOne();
      res.json({ message: 'User removed' });
    } else {
      res.status(404).json({ message: 'User not found' });
    }
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
};

// --- 9. TOGGLE STATUS (Suspend/Active) ---
// Matches 'toggleUserStatus' in router
export const toggleUserStatus = async (req, res) => {
    try {
        const user = await User.findById(req.params.id);
        
        if (user) {
            if (user.role === 'SUPER_ADMIN') {
                return res.status(403).json({ message: "Cannot suspend Super Admin" });
            }

            user.status = user.status === 'Active' ? 'Suspended' : 'Active';
            const updatedUser = await user.save();
            res.json({ message: `User ${user.status}`, user: updatedUser });
        } else {
            res.status(404).json({ message: "User not found" });
        }
    } catch (error) {
        res.status(500).json({ message: error.message });
    }
};