import { useEffect, useState } from 'react';
import { useParams, useNavigate } from 'react-router-dom';
import API from '../services/api';
import AddProgramModal from '../components/AddProgramModal'; 
import EditProgramModal from '../components/EditProgramModal'; 
import CompleteProgramModal from '../components/CompleteProgramModal'; 
import { ArrowLeft, LayoutGrid, Plus, User, Building2, Calendar, CheckCircle, Clock, Edit2, Shield, Briefcase } from 'lucide-react';

const DepartmentDetails = () => {
  const { id } = useParams();
  const navigate = useNavigate();
  const [data, setData] = useState(null); 
  const [loading, setLoading] = useState(true);
  
  // Modals
  const [isProgramModalOpen, setIsProgramModalOpen] = useState(false); 
  const [isEditModalOpen, setIsEditModalOpen] = useState(false);
  const [isCompleteModalOpen, setIsCompleteModalOpen] = useState(false);
  const [selectedProgram, setSelectedProgram] = useState(null);

  const user = JSON.parse(localStorage.getItem('user'));
  const canEdit = user?.role === 'SUPER_ADMIN' || user?.role === 'ADMIN' || user?.role === 'DEPT_ADMIN';

  const fetchAllData = async () => {
    try {
      const response = await API.get(`/departments/${id}`);
      setData(response.data); 
    } catch (err) { 
        console.error("Failed to fetch data", err); 
    } finally { 
        setLoading(false); 
    }
  };

  useEffect(() => { fetchAllData(); }, [id]);

  const onEditClick = (e, program) => {
    e.stopPropagation();
    setSelectedProgram(program);
    setIsEditModalOpen(true);
  };

  const onCompleteClick = (e, program) => {
    e.stopPropagation();
    setSelectedProgram(program);
    setIsCompleteModalOpen(true);
  };

  if (loading) return <div className="p-10 text-center text-gray-500">Loading Details...</div>;
  if (!data) return <div className="p-10 text-center text-red-500">Department Not Found</div>;

  const { name, description, admin } = data;
  const programs = data.programs || [];
  const staffList = data.staff || [];

  return (
    <div className="p-4 md:p-8 bg-gray-50 min-h-screen font-sans animate-enter">
      <button onClick={() => navigate('/dashboard')} className="flex items-center gap-2 text-gray-500 hover:text-emerald-600 mb-6 transition-colors">
        <ArrowLeft size={18} /> Back to Dashboard
      </button>

      {/* HEADER */}
      <div className="bg-white p-6 md:p-8 rounded-[2rem] shadow-sm border border-gray-100 mb-8 flex flex-col md:flex-row justify-between items-start md:items-center gap-4">
         <div className="flex items-center gap-6">
            <div className="w-16 h-16 md:w-20 md:h-20 bg-emerald-50 rounded-2xl flex items-center justify-center text-emerald-600">
                <Building2 size={32} />
            </div>
            <div>
                <h1 className="text-2xl md:text-3xl font-bold text-gray-800 break-words">{name}</h1>
                <p className="text-gray-500 mt-1 text-sm md:text-base">{description}</p>
            </div>
         </div>
         <div className="text-left md:text-right w-full md:w-auto bg-gray-50 md:bg-transparent p-4 md:p-0 rounded-xl">
            <p className="text-xs font-bold text-gray-400 uppercase tracking-wider">Total Programs</p>
            <p className="text-3xl md:text-4xl font-bold text-emerald-600">{programs.length}</p>
         </div>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-3 gap-6 md:gap-8">
         
         {/* --- LEFT COLUMN (Admin + Staff List) --- */}
         <div className="md:col-span-1 space-y-8">
            
            {/* 1. ADMIN PROFILE CARD */}
            <div>
                <h3 className="font-bold text-gray-800 mb-4 flex items-center gap-2"><User size={18}/> Admin Profile</h3>
                <div className="bg-white p-6 rounded-3xl shadow-sm border border-gray-100 flex flex-col items-center text-center">
                    <div className="w-24 h-24 bg-gray-100 rounded-full mb-4 overflow-hidden border-4 border-white shadow-md shrink-0">
                        {admin?.profilePicture ? (
                            <img src={admin.profilePicture} alt="Admin" className="w-full h-full object-cover" />
                        ) : (
                            <div className="w-full h-full flex items-center justify-center text-gray-400 font-bold text-2xl">{admin?.name?.charAt(0) || '?'}</div>
                        )}
                    </div>
                    {admin ? (
                        <>
                            <h4 className="text-xl font-bold text-gray-800 break-words">{admin.name}</h4>
                            <p className="text-emerald-600 font-medium text-sm mb-4">{admin.position || 'Department Head'}</p>
                            <div className="w-full bg-gray-50 p-3 rounded-xl text-xs text-gray-500 break-all font-mono">
                                {admin.email}
                            </div>
                        </>
                    ) : (
                        <div className="py-4">
                            <p className="font-bold text-gray-400">Not Assigned</p>
                            <p className="text-xs text-gray-400">No Department Head Assigned</p>
                        </div>
                    )}
                </div>
            </div>

            {/* 2. DEPARTMENT STAFF LIST (Shows in the empty space) */}
            <div>
                <h3 className="font-bold text-gray-800 mb-4 flex items-center justify-between">
                    <span className="flex items-center gap-2"><Briefcase size={18}/> Team Members</span>
                    <span className="bg-emerald-100 text-emerald-700 px-2 py-0.5 rounded-md text-xs font-bold">{staffList.length}</span>
                </h3>
                
                <div className="bg-white p-4 rounded-3xl shadow-sm border border-gray-100 max-h-[400px] overflow-y-auto pr-2 custom-scrollbar">
                    {staffList.length > 0 ? (
                        <div className="space-y-3">
                            {staffList.map(staff => (
                                <div key={staff._id} className="flex items-center gap-3 p-3 hover:bg-gray-50 rounded-2xl transition-colors border border-transparent hover:border-gray-100 group">
                                    <div className="w-10 h-10 rounded-full bg-blue-50 text-blue-600 flex items-center justify-center font-bold text-sm shrink-0 overflow-hidden border border-blue-100">
                                        {staff.profilePicture ? <img src={staff.profilePicture} className="w-full h-full object-cover"/> : staff.name[0]}
                                    </div>
                                    <div className="flex-1 min-w-0">
                                        <p className="font-bold text-gray-800 text-sm truncate">{staff.name}</p>
                                        <p className="text-xs text-gray-400 truncate flex items-center gap-1">
                                           {staff.role === 'ADMIN' && <Shield size={10} className="text-emerald-500 fill-emerald-500"/>} 
                                           {staff.position || 'Staff'}
                                        </p>
                                    </div>
                                    <div className={`w-2 h-2 rounded-full shrink-0 ${staff.status === 'Active' ? 'bg-emerald-400 shadow-[0_0_8px_rgba(52,211,153,0.6)]' : 'bg-red-400'}`} title={staff.status}></div>
                                </div>
                            ))}
                        </div>
                    ) : (
                        <div className="h-40 flex flex-col items-center justify-center text-gray-300 text-center border-2 border-dashed border-gray-100 rounded-2xl">
                            <User size={24} className="mb-2 opacity-30"/>
                            <p className="text-xs font-bold uppercase tracking-wide">No Members Found</p>
                        </div>
                    )}
                </div>
            </div>

         </div>

         {/* --- RIGHT COLUMN (Programs) --- */}
         <div className="md:col-span-2">
            <div className="flex flex-col md:flex-row justify-between items-start md:items-center mb-4 gap-4">
                <h3 className="font-bold text-gray-800 flex items-center gap-2"><LayoutGrid size={18}/> Active Programs</h3>
                <button 
                    onClick={() => setIsProgramModalOpen(true)}
                    className="w-full md:w-auto bg-emerald-600 text-white px-4 py-2 rounded-full text-sm font-bold flex items-center justify-center gap-2 hover:bg-emerald-700 active:scale-95 transition-all shadow-lg shadow-emerald-200"
                >
                    <Plus size={16} /> New Program
                </button>
            </div>
            
            {programs.length === 0 ? (
                <div className="bg-white p-10 rounded-3xl shadow-sm border border-gray-100 border-dashed flex flex-col items-center justify-center text-center min-h-[300px]">
                    <div className="w-16 h-16 bg-orange-50 rounded-full flex items-center justify-center text-orange-400 mb-4 text-2xl">🚀</div>
                    <h4 className="font-bold text-gray-600">No Programs Yet</h4>
                    <p className="text-sm text-gray-400 mt-1">Click "New Program" to add one.</p>
                </div>
            ) : (
                <div className="grid gap-4">
                    {programs.map(program => (
                        <div 
                           key={program._id} 
                           onClick={() => navigate(`/programs/${program._id}`)} 
                           className="bg-white p-6 rounded-2xl shadow-sm border border-gray-100 hover:shadow-md transition-shadow group flex flex-col gap-4 relative overflow-hidden cursor-pointer"
                        >
                            <div className={`absolute left-0 top-0 bottom-0 w-1.5 ${program.status === 'Completed' ? 'bg-blue-500' : program.status === 'Approved' ? 'bg-emerald-500' : 'bg-amber-400'}`}></div>
                            
                            <div className="flex flex-col md:flex-row justify-between items-start gap-4 pl-3">
                                <div className="flex-1">
                                    <div className="flex items-center gap-2 mb-2 flex-wrap">
                                        <span className="bg-gray-100 text-gray-600 text-[10px] font-bold px-2 py-0.5 rounded uppercase tracking-wider border border-gray-200">{program.type}</span>
                                        <h4 className="font-bold text-lg text-gray-800 group-hover:text-emerald-600 transition-colors break-words">{program.name}</h4>
                                        <span className="bg-blue-50 text-blue-600 text-[10px] font-bold px-2 py-0.5 rounded border border-blue-100">
                                            {program.frequency === 'Recurring' || isNaN(program.frequency) ? program.frequency : `Batch #${program.frequency}`}
                                        </span>
                                    </div>
                                    <p className="text-gray-500 text-sm mb-4 line-clamp-2">{program.description}</p>
                                    
                                    <div className="flex flex-wrap items-center gap-4 text-xs font-bold text-gray-400">
                                        <span className="flex items-center gap-1 bg-gray-50 px-2 py-1 rounded-lg"><Calendar size={12}/> {new Date(program.date).toLocaleDateString()}</span>
                                        <span className="flex items-center gap-1"><User size={12}/> {program.createdBy?.name || 'Unknown'}</span>
                                    </div>
                                </div>

                                <div className="flex flex-col items-end gap-2">
                                    <span className={`px-3 py-1 rounded-full text-xs font-bold flex items-center gap-1 border ${program.status === 'Completed' ? 'bg-blue-50 text-blue-600 border-blue-100' : program.status === 'Approved' ? 'bg-emerald-50 text-emerald-600 border-emerald-100' : 'bg-amber-50 text-amber-600 border-amber-100'}`}>
                                        {program.status === 'Completed' ? <CheckCircle size={12} /> : <Clock size={12} />} {program.status}
                                    </span>
                                    
                                    <div className="flex gap-2 mt-2">
                                        {canEdit && program.status !== 'Completed' && (
                                            <button 
                                                onClick={(e) => onEditClick(e, program)}
                                                className="px-3 py-2 bg-gray-100 text-gray-500 hover:text-emerald-600 hover:bg-emerald-50 rounded-lg transition-colors"
                                            >
                                                <Edit2 size={16} />
                                            </button>
                                        )}
                                        {canEdit && program.status === 'Approved' && (
                                            <button 
                                                onClick={(e) => onCompleteClick(e, program)}
                                                className="px-3 py-2 bg-gray-800 text-white text-xs font-bold rounded-lg hover:bg-black transition-colors flex items-center gap-2 shadow-lg"
                                            >
                                                <CheckCircle size={14} /> Finish
                                            </button>
                                        )}
                                    </div>
                                </div>
                            </div>
                        </div>
                    ))}
                </div>
            )}
         </div>
      </div>

      <AddProgramModal isOpen={isProgramModalOpen} onClose={() => setIsProgramModalOpen(false)} departmentId={id} onSuccess={fetchAllData} />
      <EditProgramModal isOpen={isEditModalOpen} onClose={() => setIsEditModalOpen(false)} program={selectedProgram} onSuccess={fetchAllData} />
      <CompleteProgramModal isOpen={isCompleteModalOpen} onClose={() => setIsCompleteModalOpen(false)} program={selectedProgram} onSuccess={fetchAllData} />
    </div>
  );
};

export default DepartmentDetails;