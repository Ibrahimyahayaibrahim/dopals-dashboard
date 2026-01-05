import { useEffect, useState } from 'react';
import API from '../services/api';
import { Check, X, Clock, FileText, DollarSign, User, Users, Calendar } from 'lucide-react';
import { useNavigate } from 'react-router-dom';
import ManageParticipantsModal from './ManageParticipantsModal'; 

const ProgramRequests = ({ searchQuery = '' }) => {
  const [programs, setPrograms] = useState([]);
  const [loading, setLoading] = useState(true);
  
  // State for the modal
  const [selectedProgramForParticipants, setSelectedProgramForParticipants] = useState(null);
  
  const navigate = useNavigate();
  const user = JSON.parse(localStorage.getItem('user'));
  const canApprove = user?.role === 'SUPER_ADMIN' || user?.role === 'ADMIN';

  const fetchPrograms = async () => {
    try {
      const { data } = await API.get('/programs');
      setPrograms(data);
    } catch (err) {
      console.error("Failed to fetch programs", err);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchPrograms();
  }, []);

  const handleStatusUpdate = async (e, id, newStatus) => {
    e.stopPropagation();
    const action = newStatus === 'Approved' ? 'approve' : 'reject';
    if (!window.confirm(`Are you sure you want to ${action} this program?`)) return;

    try {
      setPrograms(prev => prev.map(p => p._id === id ? { ...p, status: newStatus } : p));
      await API.put(`/programs/${id}/status`, { status: newStatus });
    } catch (err) {
      alert("Failed to update status.");
      fetchPrograms(); 
    }
  };

  // --- SAFE DATE FORMATTER ---
  const formatDate = (dateString) => {
    if (!dateString) return 'Date TBD';
    const date = new Date(dateString);
    // Check if date is valid
    return isNaN(date.getTime()) 
        ? 'Date TBD' 
        : date.toLocaleDateString(undefined, { year: 'numeric', month: 'short', day: 'numeric' });
  };

  // --- FILTERING ---
  const filteredPrograms = programs.filter(p => 
      p.name.toLowerCase().includes(searchQuery.toLowerCase()) ||
      p.createdBy?.name.toLowerCase().includes(searchQuery.toLowerCase())
  );

  const pendingPrograms = filteredPrograms.filter(p => p.status === 'Pending');
  
  // Logic: Admins see all non-pending history. Staff see only Approved.
  const historyPrograms = filteredPrograms.filter(p => {
    if (canApprove) return p.status !== 'Pending';
    return p.status === 'Approved';
  });

  if (loading) return <div className="p-10 text-center text-gray-400">Loading Requests...</div>;

  return (
    <div className="space-y-8 animate-enter">
      
      {/* PENDING SECTION (Admins Only) */}
      {canApprove && (
        <div>
          <h2 className="text-2xl font-bold text-gray-800 mb-4 flex items-center gap-2">
            <Clock className="text-amber-500" /> Pending Approvals
            <span className="bg-amber-100 text-amber-700 text-xs px-2 py-1 rounded-full">{pendingPrograms.length}</span>
          </h2>

          {pendingPrograms.length === 0 ? (
            <div className="bg-green-50 p-6 rounded-2xl border border-green-100 text-green-700 flex items-center gap-3">
              <div className="bg-green-100 p-2 rounded-full"><Check size={20}/></div>
              {searchQuery ? 'No pending requests match your search.' : 'All caught up! No pending requests.'}
            </div>
          ) : (
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              {pendingPrograms.map((program) => (
                <div 
                  key={program._id} 
                  onClick={() => navigate(`/programs/${program._id}`)} 
                  className="bg-white p-6 rounded-2xl shadow-sm border border-amber-100 relative overflow-hidden group hover:shadow-md transition-all cursor-pointer"
                >
                  <div className="absolute left-0 top-0 bottom-0 w-1.5 bg-amber-400"></div>
                  <div className="flex justify-between items-start mb-3 pl-3">
                    <div>
                        <h3 className="font-bold text-lg text-gray-800 group-hover:text-amber-600 transition-colors">{program.name}</h3>
                        <span className="text-xs font-bold text-gray-400 uppercase tracking-wide">{program.type} • {program.department?.name || 'General'}</span>
                    </div>
                    <div className="bg-amber-100 text-amber-700 px-3 py-1 rounded-full text-xs font-bold flex items-center gap-1"><Clock size={12} /> Review Needed</div>
                  </div>
                  <p className="text-gray-600 text-sm mb-4 pl-3 line-clamp-2">{program.description || 'No description provided.'}</p>
                  <div className="flex items-center gap-4 text-xs font-bold text-gray-500 mb-6 pl-3">
                    <span className="flex items-center gap-1"><Calendar size={14}/> {formatDate(program.date)}</span>
                    <span className="flex items-center gap-1"><DollarSign size={14}/> ₦{program.cost?.toLocaleString()}</span>
                    <span className="flex items-center gap-1"><User size={14}/> {program.createdBy?.name || 'Unknown'}</span>
                  </div>
                  <div className="flex gap-3 pl-3 pt-3 border-t border-gray-50">
                      <button onClick={(e) => handleStatusUpdate(e, program._id, 'Approved')} className="flex-1 bg-emerald-600 hover:bg-emerald-700 text-white py-2 rounded-xl font-bold text-sm transition-colors flex items-center justify-center gap-2"><Check size={16}/> Approve</button>
                      <button onClick={(e) => handleStatusUpdate(e, program._id, 'Rejected')} className="flex-1 bg-red-50 hover:bg-red-100 text-red-600 py-2 rounded-xl font-bold text-sm transition-colors flex items-center justify-center gap-2"><X size={16}/> Reject</button>
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>
      )}

      {/* HISTORY SECTION */}
      <div>
        <h2 className="text-xl font-bold text-gray-800 mb-4 flex items-center gap-2">
          <FileText className="text-gray-400" /> {canApprove ? "Request History" : "Approved Programs"}
        </h2>
        
        <div className="bg-white rounded-3xl shadow-sm border border-gray-100 overflow-hidden">
           <table className="w-full text-left text-sm">
              <thead className="bg-gray-50 text-gray-400 font-bold uppercase text-xs">
                 <tr>
                    <th className="p-4">Program Name</th>
                    <th className="p-4">Date</th>
                    <th className="p-4">Department</th>
                    <th className="p-4">Proposed By</th>
                    <th className="p-4">Status</th>
                    <th className="p-4 text-right">Participants</th>
                 </tr>
              </thead>
              <tbody className="divide-y divide-gray-50">
                 {historyPrograms.map(p => (
                    <tr key={p._id} onClick={() => navigate(`/programs/${p._id}`)} className="hover:bg-gray-50/50 cursor-pointer transition-colors">
                        <td className="p-4 font-bold text-gray-700">{p.name}</td>
                        <td className="p-4 text-gray-500 whitespace-nowrap">{formatDate(p.date)}</td>
                        <td className="p-4 text-gray-500">{p.department?.name}</td>
                        <td className="p-4 text-gray-500">{p.createdBy?.name}</td>
                        <td className="p-4"><StatusBadge status={p.status} /></td>
                        
                        {/* Manage Participants Button */}
                        <td className="p-4 text-right">
                            {p.status === 'Approved' && (
                                <button 
                                    onClick={(e) => { e.stopPropagation(); setSelectedProgramForParticipants(p); }}
                                    className="inline-flex items-center gap-2 bg-blue-50 text-blue-600 px-3 py-1.5 rounded-lg text-xs font-bold hover:bg-blue-100 transition-colors border border-blue-100"
                                >
                                    <Users size={14}/> Manage ({p.participantsCount || 0})
                                </button>
                            )}
                        </td>
                    </tr>
                 ))}
                 {historyPrograms.length === 0 && (
                    <tr><td colSpan="6" className="p-6 text-center text-gray-400">{canApprove ? "No history available" : "No approved programs found"}</td></tr>
                 )}
              </tbody>
           </table>
        </div>
      </div>

      {/* Modal Injection */}
      <ManageParticipantsModal 
          isOpen={!!selectedProgramForParticipants} 
          onClose={() => setSelectedProgramForParticipants(null)} 
          program={selectedProgramForParticipants}
          onSuccess={fetchPrograms} // Refresh to update count
      />

    </div>
  );
};

const StatusBadge = ({ status }) => {
   const styles = {
      Approved: "bg-emerald-100 text-emerald-700 border-emerald-200",
      Rejected: "bg-red-100 text-red-700 border-red-200",
      Completed: "bg-blue-100 text-blue-700 border-blue-200",
      Cancelled: "bg-gray-100 text-gray-500 border-gray-200",
   };
   return <span className={`px-3 py-1 rounded-full text-xs font-bold border ${styles[status] || 'bg-gray-100'}`}>{status}</span>;
};

export default ProgramRequests;