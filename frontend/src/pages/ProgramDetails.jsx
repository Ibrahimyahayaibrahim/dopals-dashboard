import { useEffect, useState, useRef } from 'react';
import { useParams, useNavigate } from 'react-router-dom';
import API from '../services/api';
import { ArrowLeft, Calendar, User, FileText, Download, Edit2, Send, Clock, MapPin, DollarSign, Activity, Sparkles, ChevronRight, Users, Mail, Share2, Copy, Check, Lock, Unlock } from 'lucide-react';
import EditProgramModal from '../components/EditProgramModal'; 
import ManageParticipantsModal from '../components/ManageParticipantsModal'; 

const ProgramDetails = () => {
  const { id } = useParams();
  const navigate = useNavigate();
  const [program, setProgram] = useState(null);
  const [loading, setLoading] = useState(true);
  const [reportText, setReportText] = useState('');
  
  // Share Link State
  const [copied, setCopied] = useState(false);
  
  // Modal States
  const [isEditModalOpen, setIsEditModalOpen] = useState(false);
  const [isParticipantsModalOpen, setIsParticipantsModalOpen] = useState(false);

  const messagesEndRef = useRef(null);

  const user = JSON.parse(localStorage.getItem('user'));
  const canEdit = user?.role === 'SUPER_ADMIN' || user?.role === 'ADMIN' || user?.role === 'DEPT_ADMIN';
  const canReport = true; 

  const fetchProgram = async () => {
    try {
      const { data } = await API.get(`/programs/${id}`);
      setProgram(data);
    } catch (err) { 
        console.error(err); 
    } finally { 
        setLoading(false); 
    }
  };

  useEffect(() => { fetchProgram(); }, [id]);

  useEffect(() => {
    if (messagesEndRef.current) {
        messagesEndRef.current.scrollIntoView({ behavior: "smooth" });
    }
  }, [program?.updates]);

  // --- NEW: HANDLE REGISTRATION SETTINGS ---
  const updateRegistrationSettings = async (updates) => {
      try {
          await API.put(`/programs/${id}`, updates);
          fetchProgram(); // Refresh UI
      } catch (err) {
          alert("Failed to update settings");
      }
  };
  // ----------------------------------------

  const handleAddReport = async (e) => {
    e.preventDefault();
    if(!reportText.trim()) return;
    try {
      await API.post(`/programs/${id}/updates`, { text: reportText });
      setReportText('');
      fetchProgram(); 
    } catch (err) { alert("Failed to add report"); }
  };

  const handleCopyLink = () => {
    const link = `${window.location.origin}/register/program/${id}`;
    navigator.clipboard.writeText(link);
    setCopied(true);
    setTimeout(() => setCopied(false), 2000);
  };

  const formatDate = (dateString) => {
    if (!dateString) return 'Date TBD';
    const date = new Date(dateString);
    return isNaN(date.getTime()) ? 'Date TBD' : date.toLocaleDateString(undefined, { dateStyle: 'long' });
  };

  if (loading) return <div className="min-h-screen bg-gray-50 flex items-center justify-center text-emerald-600 font-medium animate-pulse">Loading System Data...</div>;
  if (!program) return <div className="min-h-screen bg-gray-50 flex items-center justify-center text-red-500 font-bold">Program Not Found</div>;

  let imageUrl = 'none';
  if (program.flyer) {
    const cleanPath = program.flyer.replace(/\\/g, '/').replace(/^\//, '');
    imageUrl = `http://localhost:5000/${cleanPath}`;
  }

  const getStatusColor = (status) => {
    switch(status?.toLowerCase()) {
      case 'completed': return 'bg-blue-100 text-blue-700 border-blue-200';
      case 'ongoing': return 'bg-emerald-100 text-emerald-700 border-emerald-200';
      case 'pending': return 'bg-amber-100 text-amber-700 border-amber-200';
      case 'approved': return 'bg-purple-100 text-purple-700 border-purple-200';
      default: return 'bg-gray-100 text-gray-600 border-gray-200';
    }
  };

  return (
    <div className="min-h-screen bg-gray-50 text-slate-800 font-sans selection:bg-emerald-100 selection:text-emerald-800">
      
      {/* HERO HEADER */}
      <div className="relative w-full min-h-[450px] flex flex-col justify-end overflow-hidden group z-10 bg-slate-900">
        <div 
            className="absolute inset-0 bg-cover bg-center opacity-50 transition-transform duration-1000 group-hover:scale-105"
            style={{ backgroundImage: program.flyer ? `url('${imageUrl}')` : 'none' }}
        ></div>
        <div className="absolute inset-0 bg-gradient-to-b from-slate-900/40 via-slate-900/70 to-slate-900"></div>
        <div className="absolute top-0 w-full p-6 md:p-8 flex justify-between items-center z-30">
            <button onClick={() => navigate(-1)} className="flex items-center gap-2 px-4 py-2 rounded-full bg-white/10 hover:bg-white/20 border border-white/20 backdrop-blur-md transition-all text-white text-sm font-medium">
                <ArrowLeft size={16} /> <span className="hidden md:inline">Go Back</span>
            </button>
            {canEdit && (
              <button 
                onClick={() => setIsEditModalOpen(true)}
                className="flex items-center gap-2 px-5 py-2 rounded-full bg-white text-slate-900 hover:bg-emerald-50 font-bold transition-all shadow-lg"
              >
                <Edit2 size={16}/> <span>Edit Details</span>
              </button>
            )}
        </div>
        <div className="relative w-full p-6 md:p-12 pb-16 md:pb-24 z-20 max-w-7xl mx-auto mt-20">
            <div className="flex flex-wrap items-center gap-3 mb-4 animate-fade-in">
              <span className={`px-3 py-1 rounded-full text-[11px] font-bold uppercase tracking-widest border shadow-sm ${getStatusColor(program.status)}`}>
                  {program.status}
              </span>
              <span className="px-3 py-1 rounded-full text-[11px] font-bold uppercase tracking-widest bg-white/10 border border-white/20 text-white backdrop-blur-md">
                {program.type}
              </span>
            </div>
            <h1 className="text-3xl md:text-6xl font-extrabold text-white mb-6 leading-tight tracking-tight drop-shadow-lg max-w-4xl">
              {program.name}
            </h1>
            <div className="flex flex-wrap items-center gap-x-8 gap-y-4 text-sm font-medium text-slate-300 border-t border-white/10 pt-6">
              <div className="flex items-center gap-3 group/item bg-white/5 pr-4 py-1 rounded-full backdrop-blur-sm">
                <div className="p-1.5 bg-white/10 rounded-full"><Calendar size={14} className="text-emerald-400"/></div>
                <span>{formatDate(program.date)}</span>
              </div>
              <div className="flex items-center gap-3 group/item bg-white/5 pr-4 py-1 rounded-full backdrop-blur-sm">
                <div className="p-1.5 bg-white/10 rounded-full"><MapPin size={14} className="text-emerald-400"/></div>
                <span>{program.venue || 'No Venue'}</span>
              </div>
              <div className="flex items-center gap-3 group/item bg-white/5 pr-4 py-1 rounded-full backdrop-blur-sm">
                 <div className="p-1.5 bg-white/10 rounded-full"><Clock size={14} className="text-emerald-400"/></div>
                 <span>{program.frequency ? `${program.frequency} Cycle` : 'One-time Event'}</span>
              </div>
            </div>
        </div>
      </div>

      {/* CONTENT GRID */}
      <div className="max-w-7xl mx-auto px-4 md:px-8 relative z-20 -mt-0 lg:-mt-16 pb-20">
         <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
            
            {/* LEFT COLUMN */}
            <div className="lg:col-span-8 space-y-6">
               <div className="bg-white border border-gray-200 rounded-3xl p-8 shadow-xl shadow-gray-200/50 relative overflow-hidden group">
                  <div className="absolute top-0 right-0 p-8 opacity-5 text-emerald-600 transition-opacity group-hover:opacity-10"><Sparkles size={100}/></div>
                  <h3 className="text-xl font-bold text-slate-800 mb-4 flex items-center gap-3">
                     <FileText className="text-emerald-600"/> Program Overview
                  </h3>
                  <div className="prose prose-slate max-w-none text-slate-600 leading-relaxed text-sm md:text-base">
                     <p className="whitespace-pre-wrap">{program.description || "No description available for this program."}</p>
                  </div>
                  {program.proposal && (
                     <a href={`http://localhost:5000${program.proposal}`} target="_blank" rel="noreferrer" className="mt-8 flex items-center justify-between p-4 rounded-2xl bg-slate-50 border border-gray-200 hover:border-emerald-200 hover:bg-emerald-50/50 transition-all group/file cursor-pointer text-decoration-none">
                        <div className="flex items-center gap-4">
                           <div className="w-10 h-10 flex items-center justify-center bg-emerald-100 rounded-lg text-emerald-600">
                               <Download size={20}/>
                           </div>
                           <div>
                              <p className="font-bold text-slate-800 text-sm">Download Proposal</p>
                              <p className="text-xs text-slate-500 uppercase tracking-wider">PDF Document</p>
                           </div>
                        </div>
                        <ChevronRight size={18} className="text-gray-400 group-hover/file:text-emerald-600 group-hover/file:translate-x-1 transition-all"/>
                     </a>
                  )}
               </div>

               {/* CHAT SECTION */}
               <div className="bg-white border border-gray-200 rounded-3xl p-8 shadow-xl shadow-gray-200/50 flex flex-col h-[600px]">
                  <div className="flex items-center justify-between mb-4 shrink-0">
                      <h3 className="text-xl font-bold text-slate-800 flex items-center gap-3">
                        <Activity className="text-emerald-600"/> Live Updates
                      </h3>
                  </div>

                  <div className="flex-1 overflow-y-auto pr-2 space-y-6 relative custom-scrollbar">
                      <div className="absolute left-[11px] top-2 bottom-2 w-[2px] bg-gray-100 min-h-full"></div>

                      {program.updates?.length === 0 ? (
                          <div className="text-center py-12 border border-dashed border-gray-200 rounded-2xl bg-gray-50 m-4">
                              <p className="text-gray-400 italic text-sm">No updates recorded yet.</p>
                          </div>
                      ) : (
                          program.updates?.map((update, idx) => (
                              <div key={idx} className="relative pl-10 group">
                                  <div className="absolute left-[3px] top-1.5 w-[18px] h-[18px] bg-white border-2 border-emerald-500 rounded-full z-10 flex items-center justify-center">
                                      <div className="w-1.5 h-1.5 bg-emerald-500 rounded-full"></div>
                                  </div>
                                  <div className="flex flex-col sm:flex-row sm:items-baseline sm:justify-between gap-2 mb-2">
                                      <span className="font-bold text-slate-700 text-sm">{update.user?.name || 'System Admin'}</span>
                                      <span className="text-[10px] font-bold uppercase text-gray-400 tracking-wider font-mono">
                                        {new Date(update.date).toLocaleString([], { month: 'short', day: '2-digit', hour: '2-digit', minute:'2-digit'})}
                                      </span>
                                  </div>
                                  <div className="p-4 bg-gray-50 rounded-xl rounded-tl-none border border-gray-100 text-slate-600 text-sm leading-relaxed hover:bg-emerald-50/30 transition-colors shadow-sm">
                                      {update.text}
                                  </div>
                              </div>
                          ))
                      )}
                      
                      <div ref={messagesEndRef} />
                  </div>

                  {canReport && (
                      <div className="mt-4 pt-4 border-t border-gray-100 shrink-0 bg-white">
                          <form onSubmit={handleAddReport} className="relative group/form">
                              <textarea 
                                  className="w-full bg-gray-50 hover:bg-white focus:bg-white p-4 pr-14 rounded-2xl border border-gray-200 focus:border-emerald-500 outline-none transition-all resize-none text-sm font-medium text-slate-700 placeholder-gray-400 shadow-inner focus:shadow-emerald-100/50"
                                  rows="2"
                                  placeholder="Log a new update..."
                                  value={reportText}
                                  onChange={(e) => setReportText(e.target.value)}
                                  onKeyDown={(e) => {
                                    if (e.key === 'Enter' && !e.shiftKey) {
                                      e.preventDefault();
                                      handleAddReport(e);
                                    }
                                  }}
                              ></textarea>
                              <button 
                                  type="submit"
                                  disabled={!reportText.trim()}
                                  className="absolute bottom-3 right-3 w-10 h-10 flex items-center justify-center bg-emerald-600 text-white rounded-xl hover:bg-emerald-500 disabled:bg-gray-200 disabled:text-gray-400 disabled:cursor-not-allowed transition-all shadow-md active:scale-95"
                              >
                                  <Send size={18} />
                              </button>
                          </form>
                      </div>
                  )}
               </div>
            </div>

            {/* RIGHT COLUMN */}
            <div className="lg:col-span-4 space-y-6">
                
                {/* --- SHARE REGISTRATION CARD (UPDATED) --- */}
                <div className="bg-gradient-to-br from-indigo-600 to-blue-700 rounded-3xl p-6 shadow-xl shadow-blue-200/50 text-white relative overflow-hidden">
                    <div className="absolute top-0 right-0 p-4 opacity-10"><Share2 size={80}/></div>
                    
                    <h4 className="text-xs font-bold text-blue-200 uppercase tracking-widest mb-2">Public Registration</h4>
                    <p className="text-sm text-blue-100 mb-4 leading-relaxed">
                        Share this link to allow participants to register for <strong>{program.name}</strong> instantly.
                    </p>

                    {/* --- ADMIN CONTROLS --- */}
                    {canEdit && (
                        <div className="mb-4 bg-black/20 rounded-xl p-3 border border-white/10 backdrop-blur-sm space-y-3">
                            {/* Toggle */}
                            <div className="flex items-center justify-between">
                                <span className="text-xs font-bold text-blue-100 flex items-center gap-2">
                                    {program.registrationOpen !== false ? <Unlock size={12}/> : <Lock size={12}/>}
                                    {program.registrationOpen !== false ? 'Registration OPEN' : 'Registration CLOSED'}
                                </span>
                                <label className="relative inline-flex items-center cursor-pointer">
                                    <input 
                                        type="checkbox" 
                                        checked={program.registrationOpen !== false} 
                                        onChange={(e) => updateRegistrationSettings({ registrationOpen: e.target.checked })}
                                        className="sr-only peer" 
                                    />
                                    <div className="w-9 h-5 bg-gray-600/50 peer-focus:outline-none rounded-full peer peer-checked:after:translate-x-full peer-checked:after:border-white after:content-[''] after:absolute after:top-[2px] after:left-[2px] after:bg-white after:border-gray-300 after:border after:rounded-full after:h-4 after:w-4 after:transition-all peer-checked:bg-emerald-500"></div>
                                </label>
                            </div>

                            {/* Date Picker */}
                            <div className="pt-2 border-t border-white/10">
                                <label className="text-[10px] font-bold text-blue-300 uppercase block mb-1">Auto-Close Deadline</label>
                                <input 
                                    type="datetime-local" 
                                    className="w-full bg-white/10 border border-white/20 rounded-lg p-1.5 text-xs text-white focus:outline-none focus:border-blue-300"
                                    value={program.registrationDeadline ? new Date(program.registrationDeadline).toISOString().slice(0, 16) : ''}
                                    onChange={(e) => updateRegistrationSettings({ registrationDeadline: e.target.value || null })}
                                />
                            </div>
                        </div>
                    )}

                    <div className="bg-black/20 rounded-xl p-3 flex items-center gap-3 border border-white/10 backdrop-blur-sm">
                        <div className="flex-1 min-w-0">
                            <p className="text-xs text-blue-200 truncate font-mono select-all cursor-text">
                                {`${window.location.origin}/register/program/${id}`}
                            </p>
                        </div>
                        <button 
                            onClick={handleCopyLink}
                            className="p-2 bg-white text-blue-600 rounded-lg hover:bg-blue-50 transition-all flex items-center gap-2 font-bold text-xs shadow-md active:scale-95 shrink-0"
                        >
                            {copied ? <Check size={14}/> : <Copy size={14}/>}
                            {copied ? 'Copied' : 'Copy'}
                        </button>
                    </div>
                </div>

                {/* Stats Card */}
                <div className="bg-white border border-gray-200 rounded-3xl p-6 shadow-xl shadow-gray-200/50">
                    <h4 className="text-xs font-bold text-gray-400 uppercase tracking-widest mb-6 pb-2 border-b border-gray-100">Quick Stats</h4>
                    <div className="space-y-4">
                        <div className="flex justify-between items-center p-3 rounded-xl hover:bg-gray-50 transition-colors group">
                            <div className="flex items-center gap-3 text-gray-500">
                                <DollarSign size={18} className="text-gray-400 group-hover:text-emerald-500 transition-colors"/>
                                <span className="text-sm font-medium">Budget</span>
                            </div>
                            <span className="font-bold text-slate-800 font-mono text-lg tracking-tight">₦{program.cost?.toLocaleString() || '0.00'}</span>
                        </div>
                        <div className="flex justify-between items-center p-3 rounded-xl hover:bg-gray-50 transition-colors group">
                            <div className="flex items-center gap-3 text-gray-500">
                                <User size={18} className="text-gray-400 group-hover:text-blue-500 transition-colors"/>
                                <span className="text-sm font-medium">Attendance</span>
                            </div>
                            <div className="text-right">
                                <span className="font-bold text-slate-800 text-lg">
                                    {program.participants?.length || 0}
                                </span>
                                <span className="text-xs text-gray-400 font-medium ml-1">
                                    / {program.participantsCount || 0} Expected
                                </span>
                            </div>
                        </div>
                    </div>
                </div>

                {/* Participants Card */}
                <div className="bg-white border border-gray-200 rounded-3xl p-6 shadow-xl shadow-gray-200/50">
                    <div className="flex justify-between items-center mb-6 pb-2 border-b border-gray-100">
                        <h4 className="text-xs font-bold text-gray-400 uppercase tracking-widest">Participants</h4>
                        {canEdit && (
                            <button 
                                onClick={() => setIsParticipantsModalOpen(true)}
                                className="flex items-center gap-1 bg-emerald-50 text-emerald-600 px-3 py-1.5 rounded-lg text-[10px] font-bold uppercase hover:bg-emerald-100 transition-colors"
                            >
                                <Users size={12}/> Manage
                            </button>
                        )}
                    </div>
                    <div className="space-y-2 max-h-60 overflow-y-auto pr-1 custom-scrollbar">
                        {program.participants && program.participants.length > 0 ? (
                            program.participants.map((person, idx) => (
                                <div key={idx} className="flex items-center gap-3 p-2 rounded-xl hover:bg-gray-50 transition-colors group">
                                    <div className="w-8 h-8 rounded-full bg-blue-50 flex items-center justify-center text-blue-600 text-xs font-bold shrink-0">
                                        {typeof person === 'object' ? (person.fullName || person.email || '?').charAt(0).toUpperCase() : '?'}
                                    </div>
                                    <div className="min-w-0">
                                        <p className="text-xs font-bold text-gray-700 truncate">
                                            {typeof person === 'object' ? (person.fullName || person.email) : person}
                                        </p>
                                        <p className="text-[10px] text-gray-400 flex items-center gap-1"><Mail size={8}/> Registered</p>
                                    </div>
                                </div>
                            ))
                        ) : (
                            <div className="text-center py-6 text-gray-400 text-xs italic">
                                No participants registered yet.
                            </div>
                        )}
                    </div>
                </div>

                {/* Leader Profile Card */}
                <div className="bg-gradient-to-br from-emerald-600 to-teal-700 rounded-3xl p-6 relative overflow-hidden text-white shadow-xl shadow-emerald-200/50">
                    <div className="relative z-10 flex flex-col items-center text-center">
                        <div className="w-20 h-20 mb-4 rounded-full border-4 border-white/20 bg-white/10 flex items-center justify-center text-2xl font-bold text-white shadow-lg backdrop-blur-md">
                            {program.createdBy?.name ? program.createdBy.name[0] : <User/>}
                        </div>
                        <h3 className="text-lg font-bold text-white mb-1">{program.createdBy?.name || 'Unknown Lead'}</h3>
                        <p className="text-xs text-emerald-100 uppercase tracking-widest mb-4">Program Lead</p>
                        <div className="w-full py-2 px-3 bg-white/10 rounded-lg border border-white/10">
                            <p className="text-xs text-emerald-50">{program.createdBy?.email}</p>
                        </div>
                    </div>
                </div>
                
            </div>
         </div>
      </div>

      <EditProgramModal
         isOpen={isEditModalOpen}
         onClose={() => setIsEditModalOpen(false)}
         program={program}
         onSuccess={fetchProgram}
      />

      <ManageParticipantsModal
         isOpen={isParticipantsModalOpen}
         onClose={() => setIsParticipantsModalOpen(false)}
         program={program}
         onSuccess={fetchProgram} 
      />

    </div>
  );
};

export default ProgramDetails;