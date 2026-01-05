import { useState } from 'react';
import API from '../services/api';
import { User, Phone, MapPin, Calendar, FileText, CheckCircle, Heart, Linkedin, X, ChevronRight, AlertTriangle } from 'lucide-react';

const CompleteProfileModal = ({ user, onClose, onUpdate }) => {
  if (user?.isProfileComplete) return null;

  const [step, setStep] = useState(1);
  const [loading, setLoading] = useState(false);

  // Form State
  const [formData, setFormData] = useState({
    // Step 1: Personal
    phone: user?.phone || '',
    gender: user?.gender || '',
    dob: user?.dob ? new Date(user.dob).toISOString().split('T')[0] : '',
    address: user?.address || '',
    nin: user?.nin || '',
    // Step 2: Emergency
    emergencyName: user?.emergencyContact?.name || '',
    emergencyRel: user?.emergencyContact?.relationship || '',
    emergencyPhone: user?.emergencyContact?.phone || '',
    // Step 3: Professional
    bio: user?.bio || '',
    linkedin: user?.linkedin || ''
  });

  const validateStep = (currentStep) => {
      if (currentStep === 1) {
          return formData.phone && formData.gender && formData.dob && formData.address && formData.nin;
      }
      if (currentStep === 2) {
          return formData.emergencyName && formData.emergencyRel && formData.emergencyPhone;
      }
      return true;
  };

  const handleSubmit = async () => {
    setLoading(true);
    try {
      // Construct payload matching backend structure
      const payload = {
          ...formData,
          emergencyContact: {
              name: formData.emergencyName,
              relationship: formData.emergencyRel,
              phone: formData.emergencyPhone
          },
          isProfileComplete: true
      };

      const { data } = await API.put('/users/profile', payload);
      
      const updatedUser = { ...user, ...data };
      localStorage.setItem('user', JSON.stringify(updatedUser));
      onUpdate(updatedUser);
      onClose(); 
      alert("Profile completed! Check your email.");
    } catch (err) {
      alert("Failed to save profile.");
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="fixed inset-0 bg-emerald-950/80 backdrop-blur-md z-50 flex items-center justify-center p-4 animate-enter">
      <div className="bg-white w-full max-w-2xl rounded-3xl shadow-2xl overflow-hidden flex flex-col max-h-[90vh]">
        
        {/* Progress Header */}
        <div className="bg-gray-50 p-6 border-b border-gray-100 flex justify-between items-center">
           <div>
              <h2 className="text-xl font-bold text-gray-800">Setup Your Profile</h2>
              <p className="text-xs text-gray-400">Step {step} of 3</p>
           </div>
           <div className="flex gap-2">
               {[1,2,3].map(s => (
                   <div key={s} className={`h-2 w-8 rounded-full transition-all ${step >= s ? 'bg-emerald-500' : 'bg-gray-200'}`}></div>
               ))}
           </div>
        </div>

        {/* Wizard Body */}
        <div className="p-8 overflow-y-auto flex-1">
           
           {/* STEP 1: PERSONAL */}
           {step === 1 && (
               <div className="space-y-4 animate-enter">
                   <h3 className="text-lg font-bold text-emerald-800 flex items-center gap-2"><User size={20}/> Personal Details</h3>
                   <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                       <Input label="Phone Number" value={formData.phone} onChange={e=>setFormData({...formData, phone: e.target.value})} placeholder="+234..." icon={<Phone size={14}/>} />
                       <Select label="Gender" value={formData.gender} onChange={e=>setFormData({...formData, gender: e.target.value})} options={['Male','Female']} />
                       <Input label="Date of Birth" type="date" value={formData.dob} onChange={e=>setFormData({...formData, dob: e.target.value})} icon={<Calendar size={14}/>} />
                       <Input label="NIN (National ID)" value={formData.nin} onChange={e=>setFormData({...formData, nin: e.target.value})} placeholder="11-digit ID" icon={<FileText size={14}/>} />
                       <div className="md:col-span-2">
                           <label className="text-xs font-bold text-gray-400 uppercase">Home Address</label>
                           <textarea className="w-full p-3 rounded-xl border border-gray-200 focus:border-emerald-500 outline-none resize-none h-20" value={formData.address} onChange={e=>setFormData({...formData, address: e.target.value})}></textarea>
                       </div>
                   </div>
               </div>
           )}

           {/* STEP 2: EMERGENCY */}
           {step === 2 && (
               <div className="space-y-4 animate-enter">
                   <h3 className="text-lg font-bold text-red-600 flex items-center gap-2"><Heart size={20}/> Emergency Contact</h3>
                   <div className="bg-red-50 p-4 rounded-xl text-red-800 text-sm flex gap-2 items-center mb-4">
                       <AlertTriangle size={16}/> This is required for your safety in case of workplace emergencies.
                   </div>
                   <Input label="Contact Name" value={formData.emergencyName} onChange={e=>setFormData({...formData, emergencyName: e.target.value})} placeholder="e.g. Mrs. Sarah Doe" />
                   <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                       <Input label="Relationship" value={formData.emergencyRel} onChange={e=>setFormData({...formData, emergencyRel: e.target.value})} placeholder="e.g. Spouse, Father" />
                       <Input label="Emergency Phone" value={formData.emergencyPhone} onChange={e=>setFormData({...formData, emergencyPhone: e.target.value})} placeholder="+234..." icon={<Phone size={14}/>} />
                   </div>
               </div>
           )}

           {/* STEP 3: PROFESSIONAL */}
           {step === 3 && (
               <div className="space-y-4 animate-enter">
                   <h3 className="text-lg font-bold text-blue-600 flex items-center gap-2"><Linkedin size={20}/> Professional Info</h3>
                   <p className="text-sm text-gray-500">Optional: Help the team get to know you better.</p>
                   
                   <Input label="LinkedIn URL (Optional)" value={formData.linkedin} onChange={e=>setFormData({...formData, linkedin: e.target.value})} placeholder="https://linkedin.com/in/..." />
                   <div>
                       <label className="text-xs font-bold text-gray-400 uppercase">Short Bio (Optional)</label>
                       <textarea className="w-full p-3 rounded-xl border border-gray-200 focus:border-emerald-500 outline-none resize-none h-24" placeholder="Tell us about yourself..." value={formData.bio} onChange={e=>setFormData({...formData, bio: e.target.value})}></textarea>
                   </div>
               </div>
           )}

        </div>

        {/* Footer Actions */}
        <div className="p-6 border-t border-gray-100 bg-gray-50 flex justify-end gap-3">
            {step > 1 && <button onClick={() => setStep(step - 1)} className="px-6 py-2 text-gray-500 font-bold hover:bg-gray-200 rounded-xl transition-colors">Back</button>}
            
            {step < 3 ? (
                <button 
                    onClick={() => validateStep(step) ? setStep(step + 1) : alert("Please fill all required fields.")} 
                    className="px-6 py-2 bg-emerald-600 text-white font-bold rounded-xl shadow-lg hover:bg-emerald-700 flex items-center gap-2"
                >
                    Next Step <ChevronRight size={16}/>
                </button>
            ) : (
                <button 
                    onClick={handleSubmit} 
                    disabled={loading}
                    className="px-8 py-2 bg-emerald-600 text-white font-bold rounded-xl shadow-lg hover:bg-emerald-700 flex items-center gap-2"
                >
                    {loading ? 'Saving...' : <><CheckCircle size={16}/> Finish & Save</>}
                </button>
            )}
        </div>

      </div>
    </div>
  );
};

// Simple UI Helpers
const Input = ({ label, value, onChange, type="text", placeholder, icon }) => (
    <div>
        <label className="text-xs font-bold text-gray-400 uppercase flex items-center gap-1">{icon} {label}</label>
        <input type={type} className="w-full p-3 rounded-xl border border-gray-200 focus:border-emerald-500 outline-none transition-all mt-1" value={value} onChange={onChange} placeholder={placeholder} />
    </div>
);
const Select = ({ label, value, onChange, options }) => (
    <div>
        <label className="text-xs font-bold text-gray-400 uppercase">{label}</label>
        <select className="w-full p-3 rounded-xl border border-gray-200 focus:border-emerald-500 outline-none transition-all mt-1 bg-white" value={value} onChange={onChange}>
            <option value="">Select...</option>
            {options.map(o => <option key={o} value={o}>{o}</option>)}
        </select>
    </div>
);

export default CompleteProfileModal;