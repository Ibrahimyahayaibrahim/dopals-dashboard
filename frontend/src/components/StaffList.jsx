import { useState, useEffect } from 'react';
import API from '../services/api';
import { Trash2, Ban, CheckCircle, Search, User, Mail, Filter, Loader2 } from 'lucide-react';
import StaffIdCardModal from './StaffIdCardModal';

const StaffList = ({ searchQuery, currentUser }) => {
  const [staff, setStaff] = useState([]);
  const [filteredStaff, setFilteredStaff] = useState([]);
  const [loading, setLoading] = useState(true);
  const [selectedUser, setSelectedUser] = useState(null);
  const [deptFilter, setDeptFilter] = useState('All');
  const [departments, setDepartments] = useState([]);

  useEffect(() => {
    const fetchData = async () => {
        try {
            const { data: staffData } = await API.get('/users');
            setStaff(staffData);
            const uniqueDepts = ['All', ...new Set(staffData.map(u => u.department?.name).filter(Boolean))];
            setDepartments(uniqueDepts);
        } catch (error) {
            console.error("Failed to fetch data", error);
        } finally {
            setLoading(false);
        }
    };
    fetchData();
  }, []);

  useEffect(() => {
      let result = staff;
      if (searchQuery) {
          result = result.filter(u => 
              u.name.toLowerCase().includes(searchQuery.toLowerCase()) || 
              u.email.toLowerCase().includes(searchQuery.toLowerCase())
          );
      }
      if (deptFilter !== 'All') {
          result = result.filter(u => u.department?.name === deptFilter);
      }
      setFilteredStaff(result);
  }, [staff, searchQuery, deptFilter]);

  // --- PERMISSION CHECKER ---
  const canManageUser = (targetUser) => {
      if (!currentUser) return false;
      if (currentUser.role === 'SUPER_ADMIN') return true; // Super Admin can do anything

      if (currentUser.role === 'ADMIN') {
          // Dept Admin can only manage STAFF in THEIR department
          const myDeptId = currentUser.department?._id || currentUser.department;
          const targetDeptId = targetUser.department?._id || targetUser.department;
          
          const isSameDept = myDeptId === targetDeptId;
          const isTargetStaff = targetUser.role === 'STAFF';

          return isSameDept && isTargetStaff;
      }
      return false;
  };

  const handleDelete = async (id) => {
    if (window.confirm('Remove this user?')) {
      try {
        await API.delete(`/users/${id}`);
        setStaff(staff.filter((u) => u._id !== id));
      } catch (error) { alert('Failed to delete user'); }
    }
  };

  const handleToggleStatus = async (id) => {
    try {
      const { data } = await API.put(`/users/${id}/status`);
      setStaff(staff.map((u) => (u._id === id ? { ...u, status: data.user.status } : u)));
    } catch (error) { alert('Failed to update status'); }
  };

  if (loading) return (
      <div className="flex flex-col items-center justify-center p-12 text-gray-400 animate-pulse h-full">
          <Loader2 size={40} className="animate-spin text-emerald-600 mb-4"/>
          <p>Loading staff directory...</p>
      </div>
  );

  return (
    <>
      <div className="bg-white rounded-3xl shadow-sm border border-gray-100 overflow-hidden h-full flex flex-col">
        
        {/* Filters */}
        <div className="p-4 border-b border-gray-100 flex justify-end shrink-0 bg-white z-20">
            <div className="relative">
                <Filter size={16} className="absolute left-3 top-3 text-gray-400"/>
                <select 
                    value={deptFilter} 
                    onChange={(e) => setDeptFilter(e.target.value)}
                    className="pl-9 pr-4 py-2 bg-gray-50 border border-gray-200 rounded-xl text-sm font-bold text-gray-600 outline-none focus:border-emerald-500 transition-all cursor-pointer"
                >
                    {departments.map(dept => <option key={dept} value={dept}>{dept} Department</option>)}
                </select>
            </div>
        </div>

        <div className="flex-1 overflow-y-auto relative">
            <table className="w-full text-left border-collapse">
            <thead className="bg-gray-50/95 backdrop-blur-sm border-b border-gray-100 text-gray-400 font-bold uppercase text-xs sticky top-0 z-10">
                <tr>
                <th className="p-6">Employee</th>
                <th className="p-6">Role & Dept</th>
                <th className="p-6">Status</th>
                <th className="p-6 text-right">Actions</th>
                </tr>
            </thead>
            <tbody className="divide-y divide-gray-50">
                {filteredStaff.length > 0 ? (
                filteredStaff.map((user) => (
                    <tr key={user._id} onClick={() => setSelectedUser(user)} className="hover:bg-emerald-50/30 transition-colors cursor-pointer group">
                    <td className="p-6">
                        <div className="flex items-center gap-4">
                        <div className="w-10 h-10 rounded-full bg-emerald-100 flex items-center justify-center text-emerald-700 font-bold overflow-hidden border-2 border-emerald-50">
                            {user.profilePicture ? <img src={user.profilePicture} className="w-full h-full object-cover" alt="" /> : user.name.charAt(0)}
                        </div>
                        <div>
                            <p className="font-bold text-gray-800">{user.name}</p>
                            <p className="text-xs text-gray-400 flex items-center gap-1"><Mail size={10} /> {user.email}</p>
                        </div>
                        </div>
                    </td>
                    <td className="p-6">
                        <p className="font-bold text-sm text-gray-700">{user.position || 'Staff'}</p>
                        <div className="flex items-center gap-2 mt-1">
                            <span className="text-[10px] bg-gray-100 text-gray-500 px-2 py-0.5 rounded-full uppercase font-bold border border-gray-200">{user.role}</span>
                            <span className="text-[10px] text-gray-400">{user.department?.name || 'General'}</span>
                        </div>
                    </td>
                    <td className="p-6">
                        <span className={`px-3 py-1 rounded-full text-xs font-bold border ${user.status === 'Active' ? 'bg-green-50 text-green-600 border-green-100' : 'bg-red-50 text-red-600 border-red-100'}`}>
                        {user.status}
                        </span>
                    </td>
                    
                    <td className="p-6 text-right">
                        {/* ONLY SHOW BUTTONS IF USER HAS PERMISSION */}
                        {canManageUser(user) && (
                            <div className="flex items-center justify-end gap-2 opacity-0 group-hover:opacity-100 transition-opacity">
                            <button
                                onClick={(e) => { e.stopPropagation(); handleToggleStatus(user._id); }}
                                className={`p-2 rounded-lg transition-colors ${user.status === 'Active' ? 'bg-orange-50 text-orange-600 hover:bg-orange-100' : 'bg-green-50 text-green-600 hover:bg-green-100'}`}
                                title={user.status === 'Active' ? 'Suspend User' : 'Activate User'}
                            >
                                {user.status === 'Active' ? <Ban size={18} /> : <CheckCircle size={18} />}
                            </button>

                            <button
                                onClick={(e) => { e.stopPropagation(); handleDelete(user._id); }}
                                className="p-2 bg-red-50 text-red-600 rounded-lg hover:bg-red-100 transition-colors"
                                title="Delete User"
                            >
                                <Trash2 size={18} />
                            </button>
                            </div>
                        )}
                    </td>
                    </tr>
                ))
                ) : (
                <tr>
                    <td colSpan={4} className="p-8 text-center text-gray-400">
                    <div className="flex flex-col items-center gap-2">
                        <Search size={24} className="opacity-20" />
                        <p>No staff members found.</p>
                    </div>
                    </td>
                </tr>
                )}
            </tbody>
            </table>
        </div>
      </div>

      {selectedUser && (
        <StaffIdCardModal user={selectedUser} onClose={() => setSelectedUser(null)} />
      )}
    </>
  );
};

export default StaffList;