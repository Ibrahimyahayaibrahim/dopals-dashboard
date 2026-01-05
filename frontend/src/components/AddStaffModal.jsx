import { useState, useEffect } from 'react';
import API from '../services/api';
import { X, User, Mail, Lock, Briefcase, Building2, Shield, Loader2 } from 'lucide-react';

const AddStaffModal = ({ isOpen, onClose, onSuccess }) => {
  const [formData, setFormData] = useState({
    name: '',
    email: '',
    password: '',
    role: 'STAFF',
    position: '',
    department: ''
  });
  const [departments, setDepartments] = useState([]);
  const [loading, setLoading] = useState(false);

  // Get Current User from Local Storage
  const currentUser = JSON.parse(localStorage.getItem('user'));
  const isSuperAdmin = currentUser?.role === 'SUPER_ADMIN';

  // Initialize Form & Fetch Departments
  useEffect(() => {
    if (isOpen) {
      // 1. If Super Admin: Fetch all departments
      if (isSuperAdmin) {
        const fetchDepts = async () => {
          try {
            const { data } = await API.get('/departments');
            setDepartments(data);
          } catch (err) { console.error(err); }
        };
        fetchDepts();
      } 
      // 2. If Dept Admin: Lock department to their own & Role to STAFF
      else {
        setFormData(prev => ({
            ...prev,
            department: currentUser.department?._id || currentUser.department,
            role: 'STAFF' // Dept Admin can only create Staff
        }));
      }
    }
  }, [isOpen, isSuperAdmin, currentUser]);

  const handleSubmit = async (e) => {
    e.preventDefault();
    setLoading(true);
    try {
      await API.post('/users', formData);
      onSuccess();
      onClose();
      // Reset form
      setFormData({ name: '', email: '', password: '', role: 'STAFF', position: '', department: '' });
      alert('User created successfully!');
    } catch (err) {
      alert(err.response?.data?.message || 'Failed to create user');
    } finally {
      setLoading(false);
    }
  };

  if (!isOpen) return null;

  return (
    <div className="fixed inset-0 bg-black/50 backdrop-blur-sm z-50 flex items-center justify-center animate-enter">
      <div className="bg-white w-[500px] rounded-2xl shadow-2xl p-6">
        <div className="flex justify-between items-center mb-6">
          <div>
              <h2 className="text-xl font-bold text-gray-800">Add New User</h2>
              <p className="text-xs text-gray-500">
                  {isSuperAdmin ? 'Create Staff or Admin' : 'Add Staff to your Department'}
              </p>
          </div>
          <button onClick={onClose}><X className="text-gray-400 hover:text-red-500" /></button>
        </div>

        <form onSubmit={handleSubmit} className="space-y-4">
          <div className="grid grid-cols-2 gap-4">
             {/* Name */}
             <div className="space-y-1">
                <label className="text-xs font-bold text-gray-400 uppercase">Full Name</label>
                <div className="flex items-center gap-2 bg-gray-50 border border-gray-200 rounded-xl p-3">
                   <User size={18} className="text-gray-400" />
                   <input type="text" placeholder="John Doe" className="bg-transparent outline-none w-full text-sm font-medium" 
                     value={formData.name} onChange={e => setFormData({...formData, name: e.target.value})} required />
                </div>
             </div>
             {/* Position */}
             <div className="space-y-1">
                <label className="text-xs font-bold text-gray-400 uppercase">Position Title</label>
                <div className="flex items-center gap-2 bg-gray-50 border border-gray-200 rounded-xl p-3">
                   <Briefcase size={18} className="text-gray-400" />
                   <input type="text" placeholder="e.g. H.O.D" className="bg-transparent outline-none w-full text-sm font-medium" 
                     value={formData.position} onChange={e => setFormData({...formData, position: e.target.value})} />
                </div>
             </div>
          </div>

          {/* Email */}
          <div className="space-y-1">
             <label className="text-xs font-bold text-gray-400 uppercase">Email Address</label>
             <div className="flex items-center gap-2 bg-gray-50 border border-gray-200 rounded-xl p-3">
                <Mail size={18} className="text-gray-400" />
                <input type="email" placeholder="staff@dopalstech.com" className="bg-transparent outline-none w-full text-sm font-medium" 
                  value={formData.email} onChange={e => setFormData({...formData, email: e.target.value})} required />
             </div>
          </div>

          {/* Password */}
          <div className="space-y-1">
             <label className="text-xs font-bold text-gray-400 uppercase">Initial Password</label>
             <div className="flex items-center gap-2 bg-gray-50 border border-gray-200 rounded-xl p-3">
                <Lock size={18} className="text-gray-400" />
                <input type="text" placeholder="Create a password" className="bg-transparent outline-none w-full text-sm font-medium" 
                  value={formData.password} onChange={e => setFormData({...formData, password: e.target.value})} required />
             </div>
          </div>

          <div className="grid grid-cols-2 gap-4">
             {/* Role Selection */}
             <div className="space-y-1">
                <label className="text-xs font-bold text-gray-400 uppercase">System Role</label>
                <div className="flex items-center gap-2 bg-gray-50 border border-gray-200 rounded-xl p-3">
                    <Shield size={18} className="text-gray-400" />
                    <select 
                        disabled={!isSuperAdmin} // Disable for Dept Admin
                        className={`bg-transparent outline-none w-full text-sm font-medium ${!isSuperAdmin ? 'opacity-70 cursor-not-allowed' : ''}`}
                        value={formData.role} 
                        onChange={e => setFormData({...formData, role: e.target.value})}
                    >
                        <option value="STAFF">Regular Staff</option>
                        {isSuperAdmin && <option value="ADMIN">Sub-Admin</option>}
                        {isSuperAdmin && <option value="SUPER_ADMIN">Super Admin</option>}
                    </select>
                </div>
             </div>

             {/* Department Selection */}
             <div className="space-y-1">
                <label className="text-xs font-bold text-gray-400 uppercase">Assign Department</label>
                <div className="flex items-center gap-2 bg-gray-50 border border-gray-200 rounded-xl p-3">
                   <Building2 size={18} className="text-gray-400" />
                   {isSuperAdmin ? (
                       <select className="bg-transparent outline-none w-full text-sm font-medium"
                         value={formData.department} onChange={e => setFormData({...formData, department: e.target.value})}>
                         <option value="">Select Dept</option>
                         {departments.map(dept => (
                            <option key={dept._id} value={dept._id}>{dept.name}</option>
                         ))}
                       </select>
                   ) : (
                       // Read-only for Dept Admin
                       <input 
                           disabled 
                           className="bg-transparent outline-none w-full text-sm font-bold text-gray-600"
                           value={currentUser.department?.name || 'My Department'}
                       />
                   )}
                </div>
             </div>
          </div>

          <button disabled={loading} type="submit" className="w-full bg-emerald-600 text-white py-3 rounded-xl font-bold hover:bg-emerald-700 transition-colors shadow-lg shadow-emerald-200 flex justify-center items-center gap-2">
            {loading ? <Loader2 className="animate-spin" size={20}/> : 'Create User Account'}
          </button>
        </form>
      </div>
    </div>
  );
};

export default AddStaffModal;