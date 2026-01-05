import { useEffect, useState } from 'react';
import { useParams } from 'react-router-dom';
import API from '../services/api'; 
import { User, Calendar, MapPin, CheckCircle, Loader2, AlertCircle, Sparkles, Building, RefreshCw, Lock } from 'lucide-react';

// --- MAKE SURE THIS PATH IS CORRECT ---
import logo from '../assets/logo.png'; 

const PublicRegistration = () => {
  const { id } = useParams(); 
  const [program, setProgram] = useState(null);
  const [loading, setLoading] = useState(true);
  const [submitting, setSubmitting] = useState(false);
  const [success, setSuccess] = useState(false);
  const [error, setError] = useState('');

  // Initial Form State
  const initialFormState = {
    fullName: '',
    email: '',
    phone: '',
    ageGroup: '',
    gender: '',
    organization: '',
    state: '',
    referralSource: '',
    consent: false
  };

  const [formData, setFormData] = useState(initialFormState);

  // Fetch Program Details
  useEffect(() => {
    const fetchProgram = async () => {
      try {
        const res = await API.get(`/public/program/${id}`);
        setProgram(res.data);
      } catch (err) {
        setError("Program not found or link expired.");
      } finally {
        setLoading(false);
      }
    };
    fetchProgram();
  }, [id]);

  const handleSubmit = async (e) => {
    e.preventDefault();
    setError('');
    
    if (!formData.email && !formData.phone) {
        setError("Please provide either an Email or Phone number.");
        return;
    }

    setSubmitting(true);
    try {
      await API.post(`/public/register/${id}`, formData);
      setSuccess(true);
    } catch (err) {
      setError(err.response?.data?.message || "Registration failed. Please try again.");
    } finally {
      setSubmitting(false);
    }
  };

  const handleRegisterAnother = () => {
    setFormData(initialFormState);
    setSuccess(false);
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  const formatDate = (dateString) => {
    if (!dateString) return 'Date TBD';
    const date = new Date(dateString);
    return isNaN(date.getTime()) 
        ? 'Date TBD' 
        : date.toLocaleDateString(undefined, { month: 'short', day: 'numeric', year: 'numeric' });
  };

  // --- BACKGROUND & IMAGE LOGIC ---
  let headerImage = 'none';
  if (program?.flyer) {
    let cleanPath = program.flyer.replace(/\\/g, '/');
    if (cleanPath.startsWith('/')) cleanPath = cleanPath.substring(1);
    
    if (cleanPath.startsWith('http')) {
        headerImage = `url('${cleanPath}')`;
    } else {
        headerImage = `url('http://localhost:5000/${cleanPath}')`;
    }
  }

  // --- LOADING STATE ---
  if (loading) return (
    <div className="min-h-screen flex flex-col items-center justify-center bg-slate-900">
        <Loader2 size={40} className="text-emerald-500 animate-spin mb-4"/>
        <p className="text-emerald-500/80 font-mono text-sm tracking-widest animate-pulse">INITIALIZING SECURE PORTAL...</p>
    </div>
  );

  // --- ERROR STATE (e.g. 404) ---
  if (error && !program) return (
    <div className="min-h-screen flex flex-col items-center justify-center bg-slate-50 p-4">
        <div className="bg-white p-8 rounded-3xl shadow-xl text-center max-w-md w-full border border-red-100">
            <div className="w-16 h-16 bg-red-50 text-red-500 rounded-full flex items-center justify-center mx-auto mb-4">
                <AlertCircle size={32}/>
            </div>
            <h3 className="text-xl font-bold text-slate-800 mb-2">Access Error</h3>
            <p className="text-slate-500">{error}</p>
        </div>
    </div>
  );

  // --- CLOSED REGISTRATION CHECK (NEW LOGIC) ---
  const isRegistrationClosed = program && (
      program.registrationOpen === false || 
      (program.registrationDeadline && new Date() > new Date(program.registrationDeadline))
  );

  if (isRegistrationClosed) {
      return (
        <div className="min-h-screen flex flex-col items-center justify-center bg-slate-50 p-4 font-sans relative overflow-hidden">
            {/* Background for Closed State */}
            <div className="absolute inset-0 bg-slate-900 z-0"></div>
            
            <div className="bg-white p-10 rounded-[2rem] shadow-2xl text-center max-w-md w-full relative z-10 animate-pop-in">
                <div className="w-20 h-20 bg-slate-100 text-slate-400 rounded-full flex items-center justify-center mx-auto mb-6">
                    <Lock size={36}/>
                </div>
                <h2 className="text-2xl font-black text-slate-800 mb-2">Registration Closed</h2>
                <p className="text-slate-500 mb-6 leading-relaxed">
                    Registration for <strong className="text-slate-800">{program.name}</strong> is currently closed.
                    {program.registrationDeadline && new Date() > new Date(program.registrationDeadline) && (
                        <span className="block mt-2 text-xs font-mono text-slate-400">
                            (Deadline passed on {new Date(program.registrationDeadline).toLocaleDateString()})
                        </span>
                    )}
                </p>
                <div className="p-4 bg-slate-50 rounded-xl border border-slate-100 text-sm text-slate-400">
                    If you believe this is an error, please contact the program administrator.
                </div>
            </div>
            <style>{`
                @keyframes pop-in { 0% { opacity: 0; transform: scale(0.95); } 100% { opacity: 1; transform: scale(1); } }
                .animate-pop-in { animation: pop-in 0.5s cubic-bezier(0.16, 1, 0.3, 1) forwards; }
            `}</style>
        </div>
      );
  }

  // --- MAIN REGISTRATION FORM ---
  return (
    <div className="min-h-screen flex flex-col relative overflow-hidden font-sans bg-slate-900 selection:bg-emerald-500/30 selection:text-emerald-200">
      
      {/* --- ANIMATED BACKGROUND --- */}
      <div className="absolute inset-0 z-0">
         <div className="absolute inset-0 bg-gradient-to-br from-slate-900 via-slate-800 to-slate-900"></div>
         <div className="absolute top-[-50%] left-[-50%] w-[200%] h-[200%] opacity-30 animate-slow-spin bg-[conic-gradient(from_0deg,transparent_0deg,rgba(16,185,129,0.1)_180deg,transparent_360deg)]"></div>
         <div className="absolute top-0 left-0 w-full h-full bg-[radial-gradient(circle_at_50%_50%,rgba(16,185,129,0.05),transparent_70%)]"></div>
      </div>

      {/* --- ORGANIZATION HEADER (FIXED LOGO) --- */}
      <header className="relative z-20 w-full px-6 py-6 flex justify-center md:justify-start items-center">
          <div className="flex items-center gap-3 bg-white/5 backdrop-blur-md px-5 py-2.5 rounded-full border border-white/10 shadow-xl hover:bg-white/10 transition-all cursor-default">
              
              {/* LOGO IMAGE CONTAINER */}
              <div className="w-8 h-8 rounded-lg flex items-center justify-center overflow-hidden bg-white/10 border border-white/10">
                 <img src={logo} alt="Organization Logo" className="w-full h-full object-contain" />
              </div>

              <div>
                  <h1 className="text-white font-bold text-sm tracking-wide leading-none">Dopals Tech</h1>
                  <p className="text-[10px] text-emerald-400 font-medium tracking-wider uppercase mt-0.5">Secure Registration Portal</p>
              </div>
          </div>
      </header>

      {/* --- MAIN CONTENT --- */}
      <main className="flex-1 flex items-center justify-center p-4 relative z-10 pb-20">
        
        {success ? (
            <div className="bg-white/10 backdrop-blur-xl border border-white/20 max-w-md w-full p-10 rounded-[2.5rem] shadow-2xl text-center animate-pop-in relative overflow-hidden">
                <div className="absolute inset-0 bg-gradient-to-b from-emerald-500/10 to-transparent pointer-events-none"></div>
                
                <div className="w-24 h-24 bg-gradient-to-br from-emerald-400 to-green-600 rounded-full flex items-center justify-center mx-auto mb-8 shadow-lg shadow-emerald-500/30 animate-bounce-subtle relative z-10">
                    <CheckCircle size={48} className="text-white"/>
                </div>
                
                <h2 className="text-3xl font-black text-white mb-4 tracking-tight relative z-10">You're In! 🎉</h2>
                <p className="text-emerald-100 mb-8 leading-relaxed relative z-10">
                    You have successfully registered for <br/>
                    <span className="font-bold text-white text-lg block mt-2 drop-shadow-md">{program?.name}</span>
                </p>
                
                <div className="space-y-4 relative z-10">
                    <div className="p-4 bg-black/20 rounded-2xl border border-white/5">
                        <p className="text-[10px] text-emerald-400 font-bold uppercase tracking-widest">Confirmation Sent</p>
                        <p className="text-sm text-slate-300 mt-1">Please check your email for your ticket.</p>
                    </div>

                    <button 
                        onClick={handleRegisterAnother}
                        className="w-full py-4 bg-white text-slate-900 font-bold rounded-xl shadow-[0_0_20px_rgba(255,255,255,0.3)] hover:bg-emerald-50 hover:scale-[1.02] transition-all flex items-center justify-center gap-2 mt-6 active:scale-95 group"
                    >
                        <RefreshCw size={18} className="group-hover:rotate-180 transition-transform duration-500"/> Register Another Person
                    </button>
                </div>
            </div>
        ) : (
        
            <div className="w-full max-w-lg animate-slide-up">
                
                {/* PROGRAM CARD HEADER */}
                <div className="bg-white rounded-[2rem] shadow-2xl overflow-hidden border border-slate-200/50 mb-6 relative group">
                     {/* Image Header */}
                    <div className="h-48 relative overflow-hidden">
                        {program?.flyer ? (
                            <div className="absolute inset-0 bg-cover bg-center transition-transform duration-700 group-hover:scale-105" style={{ backgroundImage: headerImage }}>
                                <div className="absolute inset-0 bg-gradient-to-t from-slate-900/90 via-slate-900/40 to-transparent"></div>
                            </div>
                        ) : (
                            <div className="absolute inset-0 bg-gradient-to-r from-emerald-800 to-teal-900">
                                <div className="absolute inset-0 opacity-20 bg-[radial-gradient(circle_at_center,_var(--tw-gradient-stops))] from-white to-transparent"></div>
                            </div>
                        )}
                        
                        <div className="absolute bottom-0 left-0 w-full p-8">
                            <div className="flex items-center gap-2 mb-3">
                                <span className="px-3 py-1 rounded-full bg-emerald-500 text-white text-[10px] font-bold uppercase tracking-wider shadow-lg">{program.type}</span>
                                {program.status === 'Active' && <span className="px-2 py-1 rounded-full bg-white/20 backdrop-blur-md text-white text-[10px] font-bold border border-white/20 flex items-center gap-1"><span className="w-1.5 h-1.5 rounded-full bg-green-400 animate-pulse"></span> Open</span>}
                            </div>
                            <h1 className="text-3xl font-black text-white leading-tight drop-shadow-md">{program.name}</h1>
                        </div>
                    </div>

                    {/* Meta Data */}
                    <div className="px-8 py-6 bg-white flex flex-wrap gap-6 border-b border-slate-100">
                        <div className="flex items-center gap-3">
                            <div className="w-10 h-10 rounded-full bg-emerald-50 flex items-center justify-center text-emerald-600 shadow-sm border border-emerald-100"><Calendar size={18}/></div>
                            <div>
                                <p className="text-[10px] text-slate-400 font-bold uppercase tracking-wide">Date</p>
                                <p className="text-sm font-bold text-slate-800">{formatDate(program.date)}</p>
                            </div>
                        </div>
                        <div className="flex items-center gap-3">
                            <div className="w-10 h-10 rounded-full bg-blue-50 flex items-center justify-center text-blue-600 shadow-sm border border-blue-100"><MapPin size={18}/></div>
                            <div>
                                <p className="text-[10px] text-slate-400 font-bold uppercase tracking-wide">Location</p>
                                <p className="text-sm font-bold text-slate-800 max-w-[150px] truncate">{program.venue || 'TBD'}</p>
                            </div>
                        </div>
                    </div>
                </div>

                {/* FORM */}
                <div className="bg-white/95 backdrop-blur-xl rounded-[2rem] p-8 shadow-2xl border border-white/50 relative overflow-hidden">
                    <div className="absolute top-0 left-0 w-full h-1 bg-gradient-to-r from-emerald-500 via-green-400 to-emerald-500"></div>
                    
                    <h2 className="text-xl font-bold text-slate-800 mb-6 flex items-center gap-2">
                        <User className="text-emerald-500" size={24}/> Participant Details
                    </h2>

                    <form onSubmit={handleSubmit} className="space-y-5">
                        
                        <div className="space-y-5">
                            <div className="relative group">
                                <label className="text-xs font-bold text-slate-400 uppercase ml-1 mb-1.5 block group-focus-within:text-emerald-600 transition-colors">Full Name</label>
                                <input required className="w-full pl-4 p-4 bg-slate-50 border border-slate-200 rounded-xl font-semibold text-slate-700 focus:bg-white focus:border-emerald-500 focus:ring-4 focus:ring-emerald-500/10 outline-none transition-all placeholder:text-slate-300" 
                                    placeholder="Enter your full name"
                                    value={formData.fullName}
                                    onChange={e => setFormData({...formData, fullName: e.target.value})}
                                />
                            </div>

                            <div className="grid grid-cols-1 md:grid-cols-2 gap-5">
                                <div className="relative group">
                                    <label className="text-xs font-bold text-slate-400 uppercase ml-1 mb-1.5 block group-focus-within:text-emerald-600 transition-colors">Email Address</label>
                                    <input type="email" className="w-full pl-4 p-4 bg-slate-50 border border-slate-200 rounded-xl font-semibold text-slate-700 focus:bg-white focus:border-emerald-500 focus:ring-4 focus:ring-emerald-500/10 outline-none transition-all placeholder:text-slate-300" 
                                        placeholder="john@example.com"
                                        value={formData.email}
                                        onChange={e => setFormData({...formData, email: e.target.value})}
                                    />
                                </div>
                                <div className="relative group">
                                    <label className="text-xs font-bold text-slate-400 uppercase ml-1 mb-1.5 block group-focus-within:text-emerald-600 transition-colors">Phone Number</label>
                                    <input type="tel" className="w-full pl-4 p-4 bg-slate-50 border border-slate-200 rounded-xl font-semibold text-slate-700 focus:bg-white focus:border-emerald-500 focus:ring-4 focus:ring-emerald-500/10 outline-none transition-all placeholder:text-slate-300" 
                                        placeholder="080 1234 5678"
                                        value={formData.phone}
                                        onChange={e => setFormData({...formData, phone: e.target.value})}
                                    />
                                </div>
                            </div>

                            {/* Additional Fields Collapsible or Grid */}
                            <div className="p-5 bg-slate-50/50 rounded-2xl border border-slate-100 grid grid-cols-1 md:grid-cols-2 gap-5">
                                 <div>
                                    <label className="text-[10px] font-bold text-slate-400 uppercase ml-1 mb-1 block">Gender</label>
                                    <select className="w-full p-3 bg-white border border-slate-200 rounded-lg text-sm font-semibold text-slate-700 focus:border-emerald-500 outline-none"
                                        value={formData.gender}
                                        onChange={e => setFormData({...formData, gender: e.target.value})}
                                    >
                                        <option value="">Select</option>
                                        <option value="Male">Male</option>
                                        <option value="Female">Female</option>
                                    </select>
                                </div>
                                <div>
                                    <label className="text-[10px] font-bold text-slate-400 uppercase ml-1 mb-1 block">State</label>
                                    <input className="w-full p-3 bg-white border border-slate-200 rounded-lg text-sm font-semibold text-slate-700 focus:border-emerald-500 outline-none" 
                                        placeholder="e.g. Lagos"
                                        value={formData.state}
                                        onChange={e => setFormData({...formData, state: e.target.value})}
                                    />
                                </div>
                                <div className="md:col-span-2">
                                    <label className="text-[10px] font-bold text-slate-400 uppercase ml-1 mb-1 block">Organization / School</label>
                                    <div className="relative">
                                        <Building size={14} className="absolute left-3 top-3.5 text-slate-300"/>
                                        <input className="w-full pl-9 p-3 bg-white border border-slate-200 rounded-lg text-sm font-semibold text-slate-700 focus:border-emerald-500 outline-none" 
                                            placeholder="Where do you work or study?"
                                            value={formData.organization}
                                            onChange={e => setFormData({...formData, organization: e.target.value})}
                                        />
                                    </div>
                                </div>
                                <div>
                                    <label className="text-[10px] font-bold text-slate-400 uppercase ml-1 mb-1 block">Age Group</label>
                                    <select className="w-full p-3 bg-white border border-slate-200 rounded-lg text-sm font-semibold text-slate-700 focus:border-emerald-500 outline-none"
                                        value={formData.ageGroup}
                                        onChange={e => setFormData({...formData, ageGroup: e.target.value})}
                                    >
                                        <option value="">Select</option>
                                        <option value="Under 18">Under 18</option>
                                        <option value="18-25">18 - 25</option>
                                        <option value="26-35">26 - 35</option>
                                        <option value="36-50">36 - 50</option>
                                        <option value="50+">50+</option>
                                    </select>
                                </div>
                                <div>
                                    <label className="text-[10px] font-bold text-slate-400 uppercase ml-1 mb-1 block">Referral</label>
                                    <select className="w-full p-3 bg-white border border-slate-200 rounded-lg text-sm font-semibold text-slate-700 focus:border-emerald-500 outline-none"
                                        value={formData.referralSource}
                                        onChange={e => setFormData({...formData, referralSource: e.target.value})}
                                    >
                                        <option value="">Select</option>
                                        <option value="WhatsApp">WhatsApp</option>
                                        <option value="Facebook/Instagram">Social Media</option>
                                        <option value="Friend/Colleague">Friend</option>
                                        <option value="Flyer/Poster">Flyer</option>
                                        <option value="Other">Other</option>
                                    </select>
                                </div>
                            </div>
                        </div>

                        <div className="pt-2">
                            <label className="flex items-start gap-3 cursor-pointer group p-2 rounded-xl hover:bg-slate-50 transition-colors">
                                <div className="relative flex items-center mt-0.5">
                                    <input required type="checkbox" className="peer w-5 h-5 cursor-pointer appearance-none rounded-md border-2 border-slate-300 checked:border-emerald-500 checked:bg-emerald-500 transition-all"
                                        checked={formData.consent}
                                        onChange={e => setFormData({...formData, consent: e.target.checked})}
                                    />
                                    <CheckCircle size={12} className="absolute left-1 top-1 text-white opacity-0 peer-checked:opacity-100 transition-opacity pointer-events-none"/>
                                </div>
                                <span className="text-xs text-slate-500 leading-snug font-medium group-hover:text-slate-700 transition-colors">
                                    I agree to the <span className="underline decoration-slate-300 underline-offset-2">terms of service</span> and consent to sharing my details for this event.
                                </span>
                            </label>
                        </div>

                        <button disabled={submitting} className="w-full bg-gradient-to-r from-emerald-600 to-green-500 hover:from-emerald-500 hover:to-green-400 text-white font-bold py-4 rounded-xl shadow-lg shadow-emerald-500/30 transform hover:-translate-y-1 active:translate-y-0 transition-all flex justify-center items-center gap-2 mt-2 text-lg group">
                            {submitting ? <Loader2 className="animate-spin"/> : <><Sparkles size={20} className="group-hover:rotate-12 transition-transform"/> Secure My Spot</>}
                        </button>
                    </form>
                </div>
                
                <p className="text-center text-slate-500/40 text-[10px] font-bold uppercase tracking-widest mt-8 mb-4">
                    Powered by Dopals Tech Systems © 2026
                </p>

            </div>
        )}
      </main>

      <style>{`
        @keyframes slow-spin { 0% { transform: rotate(0deg); } 100% { transform: rotate(360deg); } }
        @keyframes pulse-slow { 0%, 100% { opacity: 1; } 50% { opacity: 0.8; } }
        @keyframes pop-in { 0% { opacity: 0; transform: scale(0.95); } 100% { opacity: 1; transform: scale(1); } }
        @keyframes slide-up { 0% { opacity: 0; transform: translateY(30px); } 100% { opacity: 1; transform: translateY(0); } }
        .animate-slow-spin { animation: slow-spin 20s linear infinite; }
        .animate-pulse-slow { animation: pulse-slow 3s ease-in-out infinite; }
        .animate-pop-in { animation: pop-in 0.6s cubic-bezier(0.16, 1, 0.3, 1) forwards; }
        .animate-slide-up { animation: slide-up 0.8s cubic-bezier(0.16, 1, 0.3, 1) forwards; }
      `}</style>
    </div>
  );
};

export default PublicRegistration;