import { useEffect, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { MoreVertical, Users, ArrowRight, Trash2 } from 'lucide-react'; // <--- Import Trash2
import API from '../services/api';

const DepartmentsList = ({ searchQuery = '' }) => {
  const navigate = useNavigate();
  const [departments, setDepartments] = useState([]);
  const [loading, setLoading] = useState(true);
  
  // Get current user to check permissions
  const user = JSON.parse(localStorage.getItem('user'));

  const fetchDepartments = async () => {
    try {
      const response = await API.get('/departments');
      if (Array.isArray(response.data)) {
        setDepartments(response.data);
      } else {
        setDepartments([]);
      }
    } catch (err) {
      console.error("Failed to fetch departments", err);
      setDepartments([]);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchDepartments();
  }, []);

  // --- DELETE FUNCTION ---
  const handleDelete = async (e, id) => {
    e.stopPropagation(); // <--- CRITICAL: Prevents clicking the card itself
    
    if (window.confirm("Are you sure you want to delete this department? This action cannot be undone.")) {
      try {
        await API.delete(`/departments/${id}`);
        // Remove from UI instantly without reload
        setDepartments(departments.filter(dept => dept._id !== id));
      } catch (err) {
        alert(err.response?.data?.message || "Failed to delete department");
      }
    }
  };

  const filteredDepartments = departments.filter(dept => 
    dept.name.toLowerCase().includes(searchQuery.toLowerCase())
  );

  const handleCardClick = (id) => {
    navigate(`/departments/${id}`);
  };

  if (loading) return <div className="text-center p-10 font-bold text-gray-400">Loading Departments...</div>;

  return (
    <div>
       {filteredDepartments.length === 0 ? (
          <div className="text-center p-10 text-gray-400 italic">No departments match your search.</div>
       ) : (
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
            {filteredDepartments.map((dept) => (
              <div 
                key={dept._id} 
                onClick={() => handleCardClick(dept._id)}
                className="group bg-white p-6 rounded-[2rem] border border-gray-100 shadow-sm hover:shadow-xl hover:-translate-y-1 transition-all duration-300 relative cursor-pointer" 
              >
                <div className="flex justify-between items-start mb-4">
                  <div className="w-12 h-12 bg-emerald-100 text-emerald-600 rounded-2xl flex items-center justify-center font-bold text-xl uppercase shadow-inner">
                    {dept.name.substring(0, 2)}
                  </div>
                  
                  {/* --- DELETE BUTTON (SUPER ADMIN ONLY) --- */}
                  {user?.role === 'SUPER_ADMIN' ? (
                    <button 
                      onClick={(e) => handleDelete(e, dept._id)}
                      className="w-8 h-8 flex items-center justify-center rounded-full bg-red-50 text-red-400 hover:bg-red-500 hover:text-white transition-all z-10"
                      title="Delete Department"
                    >
                      <Trash2 size={16} />
                    </button>
                  ) : (
                    <div className="text-gray-300">
                      <MoreVertical size={20} />
                    </div>
                  )}
                </div>

                <h3 className="text-lg font-bold text-gray-800 mb-1 group-hover:text-emerald-600 transition-colors">
                  {dept.name}
                </h3>
                
                <p className="text-sm text-gray-500 line-clamp-2 mb-6 h-10 leading-relaxed">
                  {dept.description || 'No description provided'}
                </p>

                <div className="flex items-center justify-between border-t border-gray-50 pt-4">
                  <div className="flex items-center gap-2 text-gray-500 text-sm font-bold">
                    <Users size={16} className="text-emerald-500" />
                    {dept.programCount || 0} Programs
                  </div>
                  <span className="flex items-center gap-1 text-xs font-bold text-gray-400 group-hover:text-emerald-600 transition-colors">
                    View Details <ArrowRight size={14} />
                  </span>
                </div>
              </div>
            ))}
          </div>
       )}
    </div>
  );
};

export default DepartmentsList;