import { useState, useEffect } from 'react';
import { X, Calendar, DollarSign, FileText, Type, Repeat, Hash, Upload, Image as ImageIcon, File, User, MapPin, Building2, Loader2 } from 'lucide-react';
import API from '../services/api';

const AddProgramModal = ({ isOpen, onClose, onSuccess }) => {
  const [loading, setLoading] = useState(false);
  const [uploading, setUploading] = useState(false);
  const [freqMode, setFreqMode] = useState('number'); 
  const [departments, setDepartments] = useState([]);

  // Get Current User
  const currentUser = JSON.parse(localStorage.getItem('user'));
  const isSuperAdmin = currentUser?.role === 'SUPER_ADMIN';

  const [formData, setFormData] = useState({
    name: '',
    type: 'Training',
    date: '',
    description: '',
    cost: '',
    frequency: '1',
    venue: '',
    participantsCount: '',
    courseTitle: '',
    startupsCount: '',
    flyer: '',
    proposal: '',
    departmentId: '' // We manage this manually now based on role
  });

  // Initialize Modal
  useEffect(() => {
    if (isOpen) {
        if (isSuperAdmin) {
            // Super Admin: Fetch all departments to choose from
            const fetchDepts = async () => {
                const { data } = await API.get('/departments');
                setDepartments(data);
            };
            fetchDepts();
        } else {
            // Staff/Admin: Lock to their own department
            const myDeptId = currentUser.department?._id || currentUser.department;
            setFormData(prev => ({ ...prev, departmentId: myDeptId }));
        }
    }
  }, [isOpen, isSuperAdmin, currentUser]);

  const handleFileUpload = async (e, fieldName) => {
    const file = e.target.files[0];
    if (!file) return;
    const data = new FormData();
    data.append('file', file);
    setUploading(true);
    try {
      const res = await API.post('/upload', data, { headers: { 'Content-Type': 'multipart/form-data' } });
      setFormData(prev => ({ ...prev, [fieldName]: res.data }));
    } catch (err) { alert("File upload failed"); } 
    finally { setUploading(false); }
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    setLoading(true);
    try {
      await API.post('/programs', {
        ...formData,
        participantsCount: formData.participantsCount ? Number(formData.participantsCount) : 0,
        startupsCount: formData.startupsCount ? Number(formData.startupsCount) : 0,
        // Ensure departmentId is set (either selected or locked)
        departmentId: formData.departmentId 
      });
      onSuccess();
      onClose();
      // Reset
      setFormData({ name: '', type: 'Training', date: '', description: '', cost: '', frequency: '1', venue: '', participantsCount: '', courseTitle: '', startupsCount: '', flyer: '', proposal: '', departmentId: '' }); 
    } catch (err) {
      alert(err.response?.data?.message || "Failed to create program");
    } finally {
      setLoading(false);
    }
  };

  if (!isOpen) return null;

  return (
    <div className="fixed inset-0 bg-black/60 backdrop-blur-sm z-50 flex items-center justify-center p-4 animate-enter">
      <div className="bg-white w-full max-w-lg rounded-3xl shadow-2xl overflow-hidden flex flex-col max-h-[90vh]">
        
        <div className="p-6 bg-gray-50 border-b border-gray-100 flex justify-between items-center">
          <div><h2 className="text-xl font-bold text-gray-800">New Program</h2><p className="text-xs text-gray-500 font-bold uppercase tracking-wide">Create & Plan</p></div>
          <button onClick={onClose} className="p-2 bg-white rounded-full text-gray-400 hover:text-red-500 hover:bg-red-50 transition-colors shadow-sm"><X size={20} /></button>
        </div>

        <div className="p-6 overflow-y-auto">
          <form id="programForm" onSubmit={handleSubmit} className="space-y-5">
            
            {/* 0. DEPARTMENT SELECTION (Conditional) */}
            <div>
                <label className="text-xs font-bold text-gray-500 uppercase mb-1 block">Department</label>
                <div className="relative">
                    <Building2 className="absolute left-3 top-3 text-gray-400" size={16} />
                    {isSuperAdmin ? (
                        <select required className="w-full pl-10 p-3 bg-gray-50 rounded-xl border-none outline-none focus:ring-2 focus:ring-emerald-500/20 font-bold text-gray-700"
                            value={formData.departmentId} onChange={e => setFormData({...formData, departmentId: e.target.value})}>
                            <option value="">Select Department</option>
                            {departments.map(d => <option key={d._id} value={d._id}>{d.name}</option>)}
                        </select>
                    ) : (
                        <input disabled className="w-full pl-10 p-3 bg-gray-100 rounded-xl border-none font-bold text-gray-500 cursor-not-allowed"
                            value={currentUser.department?.name || 'My Department'} />
                    )}
                </div>
            </div>

            {/* 1. NAME & TYPE */}
            <div className="grid grid-cols-2 gap-4">
              <div>
                <label className="text-xs font-bold text-gray-500 uppercase mb-1 block">Program Name <span className="text-red-500">*</span></label>
                <div className="relative">
                   <Type className="absolute left-3 top-3 text-gray-400" size={16} />
                   <input required className="w-full pl-10 p-3 bg-gray-50 rounded-xl border-none outline-none focus:ring-2 focus:ring-emerald-500/20 font-bold text-gray-700" placeholder="e.g. AI Workshop" 
                      value={formData.name} onChange={e => setFormData({...formData, name: e.target.value})} />
                </div>
              </div>
              <div>
                <label className="text-xs font-bold text-gray-500 uppercase mb-1 block">Type <span className="text-red-500">*</span></label>
                <select className="w-full p-3 bg-gray-50 rounded-xl border-none outline-none focus:ring-2 focus:ring-emerald-500/20 font-bold text-gray-700"
                  value={formData.type} onChange={e => setFormData({...formData, type: e.target.value})}>
                  <option value="Training">Training</option>
                  <option value="Event">Event</option>
                  <option value="Project">Project</option>
                  <option value="Pitch-IT">Pitch-IT</option>
                </select>
              </div>
            </div>

            {/* 2. FREQUENCY */}
            <div className="bg-gray-50 p-4 rounded-xl border border-gray-100">
               <label className="text-xs font-bold text-gray-500 uppercase mb-2 block">Frequency <span className="text-red-500">*</span></label>
               <div className="flex bg-white rounded-lg p-1 mb-3 border border-gray-200">
                  <button type="button" onClick={() => { setFreqMode('number'); setFormData({...formData, frequency: '1'}) }} className={`flex-1 py-1.5 text-xs font-bold rounded-md flex items-center justify-center gap-2 ${freqMode === 'number' ? 'bg-emerald-100 text-emerald-700' : 'text-gray-400'}`}><Hash size={14}/> Numeric</button>
                  <button type="button" onClick={() => { setFreqMode('recurring'); setFormData({...formData, frequency: 'Recurring'}) }} className={`flex-1 py-1.5 text-xs font-bold rounded-md flex items-center justify-center gap-2 ${freqMode === 'recurring' ? 'bg-blue-100 text-blue-700' : 'text-gray-400'}`}><Repeat size={14}/> Recurring</button>
               </div>
               {freqMode === 'number' && (
                  <div className="relative">
                    <Hash className="absolute left-3 top-3 text-emerald-500" size={16} />
                    <input type="number" min="1" required className="w-full pl-10 p-3 bg-white rounded-xl border border-gray-200 font-bold" value={formData.frequency} onChange={e => setFormData({...formData, frequency: e.target.value})} />
                  </div>
               )}
            </div>

            {/* 3. VENUE & ATTENDEES */}
            <div className="grid grid-cols-2 gap-4">
               <div>
                   <label className="text-xs font-bold text-gray-500 uppercase mb-1 block">Venue / Location</label>
                   <div className="relative">
                      <MapPin className="absolute left-3 top-3 text-gray-400" size={16}/>
                      <input className="w-full pl-10 p-3 bg-gray-50 rounded-xl text-sm font-bold" placeholder="e.g. Main Hall" value={formData.venue} onChange={e => setFormData({...formData, venue: e.target.value})} />
                   </div>
               </div>
               <div>
                   <label className="text-xs font-bold text-gray-500 uppercase mb-1 block">Expected Attendees</label>
                   <div className="relative">
                      <User className="absolute left-3 top-3 text-gray-400" size={16}/>
                      <input type="number" className="w-full pl-10 p-3 bg-gray-50 rounded-xl text-sm font-bold" placeholder="0" value={formData.participantsCount} onChange={e => setFormData({...formData, participantsCount: e.target.value})} />
                   </div>
               </div>
            </div>

            {/* 4. TYPE SPECIFIC EXTRAS */}
            {formData.type === 'Training' && (
               <div>
                  <label className="text-xs font-bold text-gray-500 uppercase mb-1 block">Course Title</label>
                  <input className="w-full p-3 bg-gray-50 rounded-xl text-sm" placeholder="e.g. Intro to Python" value={formData.courseTitle || ''} onChange={e => setFormData({...formData, courseTitle: e.target.value})} />
               </div>
            )}
            {formData.type === 'Pitch-IT' && (
               <div>
                  <label className="text-xs font-bold text-gray-500 uppercase mb-1 block">Startups Count</label>
                  <input type="number" className="w-full p-3 bg-gray-50 rounded-xl text-sm" placeholder="0" value={formData.startupsCount || ''} onChange={e => setFormData({...formData, startupsCount: e.target.value})} />
               </div>
            )}
            
            {/* 5. DATE & BUDGET */}
            <div className="grid grid-cols-2 gap-4">
              <div>
                 <label className="text-xs font-bold text-gray-500 uppercase mb-1 block">Date <span className="text-red-500">*</span></label>
                 <div className="relative">
                    <Calendar className="absolute left-3 top-3 text-gray-400" size={16} />
                    <input type="date" required className="w-full pl-10 p-3 bg-gray-50 rounded-xl font-bold text-gray-700" value={formData.date} onChange={e => setFormData({...formData, date: e.target.value})} />
                 </div>
              </div>
              <div>
                 <label className="text-xs font-bold text-gray-500 uppercase mb-1 block">Budget (₦)</label>
                 <div className="relative">
                    <DollarSign className="absolute left-3 top-3 text-gray-400" size={16} />
                    <input type="number" className="w-full pl-10 p-3 bg-gray-50 rounded-xl font-bold text-gray-700" placeholder="0.00" value={formData.cost} onChange={e => setFormData({...formData, cost: e.target.value})} />
                 </div>
              </div>
            </div>

            {/* 6. FILES */}
            <div className="grid grid-cols-2 gap-4">
               <div>
                  <label className="text-xs font-bold text-gray-500 uppercase mb-1 block">Flyer / Image</label>
                  <div className={`relative border-2 border-dashed border-gray-200 rounded-xl p-4 text-center hover:bg-gray-50 transition-colors ${formData.flyer ? 'bg-emerald-50 border-emerald-200' : ''}`}>
                     <input type="file" accept="image/*" onChange={(e) => handleFileUpload(e, 'flyer')} className="absolute inset-0 opacity-0 cursor-pointer" />
                     <ImageIcon size={20} className={`mx-auto mb-1 ${formData.flyer ? 'text-emerald-500' : 'text-gray-300'}`} />
                     <span className="text-[10px] font-bold text-gray-400">{formData.flyer ? 'Image Uploaded' : 'Upload Image'}</span>
                  </div>
               </div>
               <div>
                  <label className="text-xs font-bold text-gray-500 uppercase mb-1 block">Proposal Doc</label>
                  <div className={`relative border-2 border-dashed border-gray-200 rounded-xl p-4 text-center hover:bg-gray-50 transition-colors ${formData.proposal ? 'bg-blue-50 border-blue-200' : ''}`}>
                     <input type="file" accept=".pdf,.doc,.docx" onChange={(e) => handleFileUpload(e, 'proposal')} className="absolute inset-0 opacity-0 cursor-pointer" />
                     <File size={20} className={`mx-auto mb-1 ${formData.proposal ? 'text-blue-500' : 'text-gray-300'}`} />
                     <span className="text-[10px] font-bold text-gray-400">{formData.proposal ? 'Doc Uploaded' : 'Upload PDF'}</span>
                  </div>
               </div>
            </div>

            {/* 7. DESCRIPTION */}
            <div>
               <label className="text-xs font-bold text-gray-500 uppercase mb-1 block">Description</label>
               <div className="relative">
                  <FileText className="absolute left-3 top-3 text-gray-400" size={16} />
                  <textarea rows="3" className="w-full pl-10 p-3 bg-gray-50 rounded-xl text-sm text-gray-700 resize-none" placeholder="Details..." value={formData.description} onChange={e => setFormData({...formData, description: e.target.value})}></textarea>
               </div>
            </div>

          </form>
        </div>

        <div className="p-6 border-t border-gray-100 bg-gray-50">
           <button form="programForm" disabled={loading || uploading} className="w-full py-3 bg-emerald-600 hover:bg-emerald-700 text-white font-bold rounded-xl shadow-lg disabled:opacity-70 flex justify-center items-center gap-2">
              {uploading ? 'Uploading Files...' : loading ? <Loader2 className="animate-spin" size={20}/> : 'Submit Request'}
           </button>
        </div>

      </div>
    </div>
  );
};

export default AddProgramModal;