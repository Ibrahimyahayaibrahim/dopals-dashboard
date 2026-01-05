import Department from '../models/Department.js';
import Program from '../models/Program.js';
import User from '../models/user.model.js'; // <--- CRITICAL IMPORT

// @desc    Create a new department
export const createDepartment = async (req, res) => {
  try {
    const { name, headOfDepartment, description } = req.body;

    const departmentExists = await Department.findOne({ name });
    if (departmentExists) {
      return res.status(400).json({ message: 'Department already exists' });
    }

    const department = await Department.create({
      name,
      headOfDepartment,
      description,
    });

    res.status(201).json({ ...department._doc, programCount: 0 });
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
};

// @desc    Get all departments (With Program Count)
export const getDepartments = async (req, res) => {
  try {
    const departments = await Department.aggregate([
      {
        $lookup: {
          from: "programs",
          localField: "_id",
          foreignField: "department",
          as: "programList"
        }
      },
      {
        $addFields: {
          programCount: { $size: "$programList" }
        }
      },
      {
        $project: {
          programList: 0,
          __v: 0
        }
      },
      { $sort: { createdAt: -1 } }
    ]);

    res.json(departments);
  } catch (error) {
    console.error("Error fetching departments:", error);
    res.status(500).json({ message: error.message });
  }
};

// @desc    Get Single Department (With Admin, Programs AND Staff)
export const getDepartmentById = async (req, res) => {
  try {
    // 1. Get Department Info
    const department = await Department.findById(req.params.id)
        .populate('admin', 'name email position profilePicture'); 

    if (!department) {
      return res.status(404).json({ message: 'Department not found' });
    }

    // 2. Get Programs
    const programs = await Program.find({ department: req.params.id }).sort({ createdAt: -1 });

    // 3. Get Staff Members (The part you need!)
    const staff = await User.find({ department: req.params.id })
        .select('name email position role profilePicture status')
        .sort({ createdAt: -1 });

    // 4. Send it all back
    res.json({ ...department._doc, programs, staff });

  } catch (error) {
    res.status(500).json({ message: error.message });
  }
};

// @desc    Delete Department
export const deleteDepartment = async (req, res) => {
  try {
    const department = await Department.findById(req.params.id);

    if (!department) {
      return res.status(404).json({ message: 'Department not found' });
    }

    if (req.user.role !== 'SUPER_ADMIN') {
      return res.status(403).json({ message: 'Access Denied. Super Admin only.' });
    }

    await department.deleteOne();
    res.json({ message: 'Department deleted successfully' });
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
};