import { useState, useEffect, useRef } from 'react';
import { useNavigate } from 'react-router-dom';
import API from '../services/api';
import { Share2, Copy, Check, Calendar as CalendarIcon } from 'lucide-react';
import { motion } from 'framer-motion'; 

// --- COMPONENTS ---
import Departments from '../components/DepartmentList'; 
import AddDepartmentModal from '../components/AddDepartmentModal';
import StaffList from '../components/StaffList'; 
import AddStaffModal from '../components/AddStaffModal'; 
import ProgramRequests from '../components/ProgramRequests'; 
import GlobalReports from '../components/GlobalReports';
import BroadcastCenter from '../components/BroadcastCenter';
import CompleteProfileModal from '../components/CompleteProfileModal'; 
import SystemSettings from './SystemSettings';

// --- NEW ANALYTICS COMPONENTS ---
import ImpactChart from '../components/ImpactChart';
import DepartmentChart from '../components/DepartmentChart';
import ExpandableChartCard from '../components/ExpandableChartCard';

// --- ASSETS & ICONS ---
import logo from '../assets/logo.png'; 
import { 
  LayoutDashboard, Building2, Users, Settings, LogOut, Activity, Plus, Camera, Search, Bell, FileText, Briefcase, X, Save, User, Mail, BadgeCheck, Edit3, ArrowLeft, Menu, CheckCircle, Clock, AlertCircle, FileCheck, Megaphone, BarChart2, TrendingUp, PieChart as PieIcon,
  Globe, Layers, ArrowRightLeft 
} from 'lucide-react';

// --- RECHARTS ---
import { 
  BarChart, Bar, XAxis, YAxis, CartesianGrid, Tooltip as RechartsTooltip, ResponsiveContainer, 
  PieChart, Pie, Cell, Legend, AreaChart, Area, Sector
} from 'recharts';

// --- CONFIGURATION ---
// CHANGE THIS TO YOUR BACKEND URL IF IT IS DIFFERENT
const BACKEND_URL = "http://localhost:5000"; 

const BrandColors = {
  primary: "bg-emerald-600",
  primaryHover: "hover:bg-emerald-700",
  sidebar: "bg-emerald-950", 
  lightBg: "bg-gray-50",
};

const CHART_COLORS = ['#10b981', '#3b82f6', '#f59e0b', '#ef4444', '#8b5cf6', '#ec4899', '#6366f1'];

// --- HELPER: GET IMAGE URL ---
const getProfileImage = (path) => {
    if (!path) return null;
    if (path.startsWith('blob:')) return path; // It's a local preview (immediate upload)
    if (path.startsWith('http')) return path;  // It's already a full URL (Cloudinary etc)
    return `${BACKEND_URL}${path}`; // It's a relative path from your server
};

// --- ANIMATION VARIANTS ---
const sidebarVariants = {
  hidden: { x: -50, opacity: 0 },
  visible: { 
    x: 0, 
    opacity: 1,
    transition: { 
      duration: 0.4, 
      when: "beforeChildren", 
      staggerChildren: 0.08 
    }
  }
};

const itemVariants = {
  hidden: { x: -20, opacity: 0 },
  visible: { x: 0, opacity: 1, transition: { type: "spring", stiffness: 300, damping: 24 } }
};

const ChartGlowDef = () => (
  <defs>
    <filter id="glow" height="300%" width="300%" x="-75%" y="-75%">
      <feGaussianBlur stdDeviation="6" result="coloredBlur" />
      <feMerge>
        <feMergeNode in="coloredBlur" />
        <feMergeNode in="SourceGraphic" />
      </feMerge>
    </filter>
    <linearGradient id="colorGradient" x1="0" y1="0" x2="0" y2="1">
      <stop offset="5%" stopColor="#10b981" stopOpacity={0.5}/>
      <stop offset="95%" stopColor="#10b981" stopOpacity={0}/>
    </linearGradient>
    <linearGradient id="barGradient" x1="0" y1="0" x2="0" y2="1">
      <stop offset="0%" stopColor="#10b981" stopOpacity={1}/>
      <stop offset="100%" stopColor="#34d399" stopOpacity={0.6}/>
    </linearGradient>
  </defs>
);

const CustomTechTooltip = ({ active, payload, label }) => {
    if (active && payload && payload.length) {
      return (
        <div className="bg-emerald-950/90 border border-emerald-500/50 p-3 rounded-xl shadow-2xl backdrop-blur-md min-w-[120px]">
          <p className="text-emerald-400 font-mono text-[10px] tracking-widest uppercase mb-1">{label || payload[0].name}</p>
          <div className="flex items-center gap-2">
              <div className="w-1.5 h-1.5 bg-emerald-400 rounded-full animate-pulse shadow-[0_0_8px_#34d399]"></div>
              <p className="text-white font-black text-xl tracking-tight">
                 {payload[0].value}
                 <span className="text-emerald-500/70 text-[9px] font-bold ml-1 align-top">PROGS</span>
              </p>
          </div>
        </div>
      );
    }
    return null;
};

// --- MAIN COMPONENT STARTS HERE ---
const AdminDashboard = () => {
  const navigate = useNavigate();
  
  const [user, setUser] = useState(() => {
      try { return JSON.parse(localStorage.getItem('user')); } catch (e) { return null; }
  });
  
  const [activeTab, setActiveTab] = useState('dashboard');
  const [stats, setStats] = useState(null);
  const [pieData, setPieData] = useState([]); 
  const [rawPrograms, setRawPrograms] = useState([]); 
  const [loading, setLoading] = useState(true);

  // --- CHART INTERACTIVITY STATE ---
  const [chartView, setChartView] = useState('productivity'); // 'productivity' | 'impact'
  const [chartTimeFrame, setChartTimeFrame] = useState('1Y'); 
  const [chartType, setChartType] = useState('area'); 
  const [activeChartData, setActiveChartData] = useState([]); 
  const [activeIndex, setActiveIndex] = useState(0); 

  // --- NEW: CUSTOM DATE RANGE STATE ---
  const [customRange, setCustomRange] = useState({ 
    start: new Date(new Date().getFullYear() - 1, 0, 1).toISOString().split('T')[0], // Default 1 year ago
    end: new Date().toISOString().split('T')[0] 
  });

  // UI States
  const [isSidebarOpen, setIsSidebarOpen] = useState(false);
  const [isProfileModalOpen, setIsProfileModalOpen] = useState(false);
  const [isEditing, setIsEditing] = useState(false); 
  const [searchTerm, setSearchTerm] = useState('');
  
  // Modal States
  const [isDeptModalOpen, setIsDeptModalOpen] = useState(false);
  const [isStaffModalOpen, setIsStaffModalOpen] = useState(false);
  const [showProfileComplete, setShowProfileComplete] = useState(false); 

  const [editFormData, setEditFormData] = useState({ name: '', email: '', position: '' });
  const fileInputRef = useRef(null);

  // --- INITIAL DATA FETCH ---
  const fetchDashboardData = async () => {
    try {
      const statsRes = await API.get('/dashboard/stats');
      setStats(statsRes.data);

      const chartsRes = await API.get('/dashboard/charts');
      setPieData(chartsRes.data.chart2 || []); 

      const programsRes = await API.get('/programs'); 
      setRawPrograms(Array.isArray(programsRes.data) ? programsRes.data : []);

    } catch (err) {
      console.error("Dashboard fetch error", err);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    if (!user) { navigate('/login'); return; }
    if (!user.isProfileComplete) { setShowProfileComplete(true); }
    fetchDashboardData();
  }, [user, navigate]);

  // --- SMART DATA PROCESSING (HANDLES CUSTOM FILTER) ---
  useEffect(() => {
    if (!rawPrograms.length) return;

    const now = new Date();
    let startDate, endDate;
    let granularity = 'Month'; // Default

    // 1. Determine Date Range
    if (chartTimeFrame === '1D') {
        startDate = new Date(now.getTime() - 24 * 60 * 60 * 1000);
        endDate = now;
        granularity = 'Hour';
    } else if (chartTimeFrame === '1W') {
        startDate = new Date(now.getTime() - 7 * 24 * 60 * 60 * 1000);
        endDate = now;
        granularity = 'Day';
    } else if (chartTimeFrame === '1M') {
        startDate = new Date(now.getTime() - 30 * 24 * 60 * 60 * 1000);
        endDate = now;
        granularity = 'Day';
    } else if (chartTimeFrame === '1Y') {
        startDate = new Date(now.getFullYear(), 0, 1);
        endDate = now;
        granularity = 'Month';
    } else if (chartTimeFrame === 'Custom') {
        // Use user selected dates
        startDate = new Date(customRange.start);
        endDate = new Date(customRange.end);
        // Fix end date to include the full day
        endDate.setHours(23, 59, 59, 999);

        // Smart Granularity Logic
        const diffTime = Math.abs(endDate - startDate);
        const diffDays = Math.ceil(diffTime / (1000 * 60 * 60 * 24));

        if (diffDays <= 2) granularity = 'Hour';
        else if (diffDays <= 60) granularity = 'Day';
        else if (diffDays <= 730) granularity = 'Month'; 
        else granularity = 'Year'; 
    }

    // 2. Initialize Data Map
    const dataMap = {};
    const months = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'];
    const days = ['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'];

    // Helper to generate labels between dates
    let current = new Date(startDate);
    while (current <= endDate) {
        let label = '';
        if (granularity === 'Hour') {
            label = current.toLocaleTimeString([], { hour: '2-digit' });
            current.setHours(current.getHours() + 1);
        } else if (granularity === 'Day') {
            label = chartTimeFrame === '1W' ? days[current.getDay()] : current.getDate().toString();
            // If custom and long range, combine Month/Day e.g. "Jan 12"
            if (chartTimeFrame === 'Custom') label = `${months[current.getMonth()]} ${current.getDate()}`;
            current.setDate(current.getDate() + 1);
        } else if (granularity === 'Month') {
            label = months[current.getMonth()];
            // If spanning multiple years, append year
            if (endDate.getFullYear() !== startDate.getFullYear()) {
                label = `${label} '${current.getFullYear().toString().substr(2)}`;
            }
            current.setMonth(current.getMonth() + 1);
        } else if (granularity === 'Year') {
            label = current.getFullYear().toString();
            current.setFullYear(current.getFullYear() + 1);
        }
        dataMap[label] = 0;
    }

    // 3. Fill Data
    rawPrograms.forEach(p => {
        const pDate = new Date(p.date || p.createdAt); // Use Program Date (fallback to CreatedAt)
        
        if (pDate >= startDate && pDate <= endDate) {
            let label = '';
            if (granularity === 'Hour') label = pDate.toLocaleTimeString([], { hour: '2-digit' });
            else if (granularity === 'Day') {
                label = chartTimeFrame === '1W' ? days[pDate.getDay()] : pDate.getDate().toString();
                if (chartTimeFrame === 'Custom') label = `${months[pDate.getMonth()]} ${pDate.getDate()}`;
            }
            else if (granularity === 'Month') {
                label = months[pDate.getMonth()];
                if (endDate.getFullYear() !== startDate.getFullYear()) {
                    label = `${label} '${pDate.getFullYear().toString().substr(2)}`;
                }
            }
            else if (granularity === 'Year') label = pDate.getFullYear().toString();

            if (dataMap[label] !== undefined) dataMap[label]++;
        }
    });

    const processedData = Object.keys(dataMap).map(key => ({
        name: key,
        value: dataMap[key]
    }));

    setActiveChartData(processedData);

  }, [rawPrograms, chartTimeFrame, customRange]);

  const onPieEnter = (_, index) => { setActiveIndex(index); };
  const onPieClick = (data) => { if (data && data.payload && data.payload._id) navigate(`/departments/${data.payload._id}`); };
  const handleLogout = () => { localStorage.removeItem('token'); localStorage.removeItem('user'); navigate('/login'); };
  const formatRole = (role) => role ? role.replace('_', ' ').toLowerCase().replace(/\b\w/g, c => c.toUpperCase()) : 'Admin';
  
  const openProfileModal = () => { 
      setEditFormData({ name: user?.name || '', email: user?.email || '', position: user?.position || 'Staff Member' }); 
      setIsEditing(false); 
      setIsProfileModalOpen(true); 
  };
  
  // --- UPDATED IMAGE UPLOAD HANDLER ---
  const handleImageUpload = async (e) => { 
      const file = e.target.files[0]; 
      if (!file) return; 

      // 1. Create a local preview URL immediately (Instant Feedback)
      // This allows the image to show up instantly without waiting for the server
      const previewUrl = URL.createObjectURL(file);
      const optimisticUser = { ...user, profilePicture: previewUrl };
      setUser(optimisticUser);

      const formData = new FormData(); 
      formData.append('image', file); 
      
      try { 
          const { data } = await API.post('/users/profile-image', formData, { headers: { 'Content-Type': 'multipart/form-data' } }); 
          // 2. Update with the real server path once upload finishes
          const updatedUser = { ...user, profilePicture: data.profilePicture }; 
          localStorage.setItem('user', JSON.stringify(updatedUser)); 
          setUser(updatedUser); 
      } catch (err) { 
          alert("Failed to upload image."); 
          // Revert to old user state if failed
          setUser(user);
      } 
  };

  const handleUpdateProfile = async (e) => { 
      e.preventDefault(); 
      try { 
          const { data } = await API.put('/users/profile', editFormData); 
          const updatedUser = { ...user, ...data }; 
          localStorage.setItem('user', JSON.stringify(updatedUser)); setUser(updatedUser); 
          setIsEditing(false); alert("Profile updated successfully!"); 
      } catch (err) { alert("Failed to update profile."); } 
  };

  return (
    <div className={`flex h-screen ${BrandColors.lightBg} font-sans overflow-hidden selection:bg-emerald-200`}>
      {/* SIDEBAR & HEADER (Keep exactly as before) */}
      {isSidebarOpen && <div className="fixed inset-0 bg-black/50 z-30 md:hidden backdrop-blur-sm transition-opacity" onClick={() => setIsSidebarOpen(false)}></div>}
      
      {/* --- ANIMATED SIDEBAR --- */}
      <motion.aside 
        initial="hidden"
        animate="visible"
        variants={sidebarVariants}
        className={`fixed inset-y-0 left-0 z-40 w-72 ${BrandColors.sidebar} text-white flex flex-col shadow-2xl transform transition-transform duration-300 ${isSidebarOpen ? 'translate-x-0' : '-translate-x-full'} md:relative md:translate-x-0 md:w-80`}
      >
        <div className="p-8 md:p-10 flex items-center gap-4">
          <motion.div 
            initial={{ scale: 0 }} 
            animate={{ scale: 1 }} 
            transition={{ type: "spring", stiffness: 260, damping: 20 }}
            className="w-12 h-12 md:w-14 md:h-14 flex items-center justify-center hover:rotate-12 transition-transform duration-300"
          >
             <img src={logo} alt="Dopals Logo" className="w-full h-full object-contain drop-shadow-[0_0_15px_rgba(52,211,153,0.5)]" />
          </motion.div>
          <div><h1 className="text-lg md:text-xl font-bold tracking-wide">Dopals Tech</h1><p className="text-emerald-400 text-[10px] md:text-xs tracking-wider uppercase">Admin Portal</p></div>
          <button onClick={() => setIsSidebarOpen(false)} className="md:hidden ml-auto text-emerald-400"><X size={24} /></button>
        </div>
        
        {/* --- STAGGERED NAV ITEMS --- */}
        <nav className="flex-1 px-4 md:px-6 space-y-2 mt-4 overflow-y-auto">
          <NavItem variants={itemVariants} active={activeTab === 'dashboard'} onClick={() => { setActiveTab('dashboard'); setIsSidebarOpen(false); }} icon={<LayoutDashboard size={20} />} label="Overview" />
          <NavItem variants={itemVariants} active={activeTab === 'departments'} onClick={() => { setActiveTab('departments'); setIsSidebarOpen(false); }} icon={<Building2 size={20} />} label="Departments" />
          <NavItem variants={itemVariants} active={activeTab === 'users'} onClick={() => { setActiveTab('users'); setIsSidebarOpen(false); }} icon={<Users size={20} />} label={user?.role === 'SUPER_ADMIN' ? "Staff Management" : "Staff List"} />
          <NavItem variants={itemVariants} active={activeTab === 'requests'} onClick={() => { setActiveTab('requests'); setIsSidebarOpen(false); }} icon={<FileCheck size={20} />} label="Program Requests" />
          <NavItem variants={itemVariants} active={activeTab === 'reports'} onClick={() => { setActiveTab('reports'); setIsSidebarOpen(false); }} icon={<FileText size={20} />} label="Global Reports" />
          <NavItem variants={itemVariants} active={activeTab === 'broadcast'} onClick={() => { setActiveTab('broadcast'); setIsSidebarOpen(false); }} icon={<Megaphone size={20} />} label="Broadcast Center" />
          <NavItem variants={itemVariants} active={activeTab === 'settings'} onClick={() => { setActiveTab('settings'); setIsSidebarOpen(false); }} icon={<Settings size={20} />} label="System Settings" />
        </nav>
        
        <div className="p-6 md:p-8">
          <motion.button 
            whileHover={{ scale: 1.02 }}
            whileTap={{ scale: 0.95 }}
            onClick={handleLogout} 
            className="w-full flex items-center justify-center gap-3 bg-red-500/10 text-red-200 hover:bg-red-600 hover:text-white py-3 rounded-2xl transition-all font-bold border border-red-500/20 active:scale-95 group"
          >
            <LogOut size={20} /><span>Sign Out</span>
          </motion.button>
        </div>
      </motion.aside>

      <div className="flex-1 flex flex-col relative overflow-hidden w-full h-full">
        <header className="mx-4 md:mx-8 mt-4 md:mt-6 mb-2 p-3 md:p-4 bg-white/80 backdrop-blur-md rounded-3xl shadow-sm flex justify-between items-center z-10 border border-white/50 sticky top-4 shrink-0">
          <div className="flex items-center gap-3 w-full md:w-auto">
            <button onClick={() => setIsSidebarOpen(true)} className="md:hidden p-2 text-gray-600 hover:bg-gray-100 rounded-xl"><Menu size={24} /></button>
            <span className="hidden md:flex items-center gap-2 bg-emerald-100/50 text-emerald-700 px-3 py-1 rounded-full text-xs font-bold border border-emerald-200">
                <div className="w-2 h-2 bg-emerald-500 rounded-full animate-pulse"></div> 
                {user?.department?.name || 'General'}
            </span>
            <div className="hidden md:flex items-center gap-3 bg-gray-100/50 px-4 py-2.5 rounded-full border border-gray-200 w-80 hover:bg-white hover:shadow-md transition-all">
              <Search size={18} className="text-gray-400" />
              <input type="text" placeholder="Global search..." value={searchTerm} onChange={(e) => setSearchTerm(e.target.value)} className="bg-transparent outline-none text-sm text-gray-700 w-full placeholder-gray-400" />
            </div>
          </div>
          <div className="flex items-center gap-3 md:gap-6">
            <div onClick={openProfileModal} className="flex items-center gap-2 md:gap-4 bg-white pl-2 pr-2 md:pr-6 py-1.5 rounded-full shadow-sm border border-gray-100 hover:shadow-md cursor-pointer group transition-all">
              <div className="w-9 h-9 md:w-11 md:h-11 rounded-full overflow-hidden border-2 border-emerald-100">
                {/* --- FIX: USE HELPER FUNCTION FOR IMAGE SOURCE --- */}
                {user?.profilePicture ? 
                    <img src={getProfileImage(user.profilePicture)} className="w-full h-full object-cover" alt="Profile" /> 
                    : <div className="w-full h-full bg-emerald-600 flex items-center justify-center text-white font-bold">{user?.name?.charAt(0)}</div>
                }
              </div>
              <div className="hidden md:block">
                <p className="text-sm font-bold text-gray-800 leading-tight">{user?.name}</p>
                <p className="text-[10px] text-emerald-600 font-bold uppercase mt-0.5">{formatRole(user?.role)}</p>
              </div>
            </div>
          </div>
        </header>

        {/* --- MAIN CONTENT AREA --- */}
        <main className="flex-1 h-full overflow-y-auto p-4 md:p-8 pt-4 pb-20 scroll-smooth flex flex-col">
          
          {activeTab === 'dashboard' && (
            <div className="space-y-8 animate-enter">
              <div className="relative overflow-hidden rounded-[2.5rem] bg-gradient-to-r from-emerald-800 to-green-600 shadow-xl p-8 md:p-10 text-white">
                <div className="relative z-10">
                  <h3 className="text-2xl md:text-3xl font-bold mb-2">Welcome back, {user?.name?.split(' ')[0] || 'Admin'}! 👋</h3>
                  <p className="text-emerald-100 max-w-2xl text-sm md:text-base">Here is your daily operational overview. You have <span className="font-bold underline text-white">{stats?.card6?.value || 0} pending items</span> requiring attention.</p>
                </div>
                <div className="absolute top-0 right-0 w-96 h-96 bg-white/10 rounded-full blur-3xl -mr-20 -mt-20"></div>
              </div>

              {/* STAT CARDS */}
              <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
                <StatCard title={stats?.card1?.label} value={stats?.card1?.value} icon={<Building2 size={24}/>} color="bg-blue-50 text-blue-600" />
                <StatCard title={stats?.card2?.label} value={stats?.card2?.value} icon={<Layers size={24}/>} color="bg-emerald-50 text-emerald-600" />
                <StatCard title={stats?.card3?.label} value={stats?.card3?.value} icon={<CheckCircle size={24}/>} color="bg-purple-50 text-purple-600" />
              </div>
              <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
                 <StatCard title={stats?.card4?.label} value={stats?.card4?.value} icon={<Users size={24}/>} color="bg-orange-50 text-orange-600" />
                 <StatCard title={stats?.card5?.label} value={stats?.card5?.value?.toLocaleString() || 0} icon={<Globe size={24}/>} color="bg-pink-50 text-pink-600" />
                 <StatCard title={stats?.card6?.label} value={stats?.card6?.value} icon={<AlertCircle size={24}/>} color="bg-red-50 text-red-600" warning={stats?.card6?.value > 0} />
              </div>

              {/* --- CHARTS --- */}
              <div className="space-y-8">
                
                {/* CONDITIONAL RENDER: PRODUCTIVITY vs IMPACT */}
                {chartView === 'impact' ? (
                    
                    // --- IMPACT CHART VIEW ---
                    // Note: We pass 'setChartView' to allow the user to go back
                    <ExpandableChartCard>
                        <ImpactChart onBack={() => setChartView('productivity')} />
                    </ExpandableChartCard>

                ) : (
                    
                    // --- PRODUCTIVITY & DEPARTMENT VIEW ---
                    <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 h-auto lg:h-[500px]">
                        
                        {/* 1. PRODUCTIVITY CHART (Takes 2/3 Width) */}
                        <div className="lg:col-span-8 h-[500px] lg:h-full bg-white p-8 rounded-[2rem] shadow-sm border border-gray-100 flex flex-col relative overflow-hidden group">
                            
                            {/* HEADER WITH CONTROLS */}
                            <div className="flex flex-col md:flex-row justify-between items-start md:items-center mb-8 gap-4 relative z-10">
                                <div>
                                    <h4 className="font-bold text-gray-800 text-xl flex items-center gap-2">
                                        <div className="p-2 bg-emerald-50 rounded-lg text-emerald-600"><Activity size={20}/></div>
                                        Program Productivity
                                    </h4>
                                    <p className="text-xs text-gray-400 font-bold uppercase tracking-wider mt-1 ml-11">Real-time Data Visualization</p>
                                </div>
                                
                                <div className="flex flex-wrap items-center gap-3 bg-gray-50 p-1.5 rounded-xl border border-gray-100">
                                    
                                    {/* Custom Date Inputs (Only when Custom is selected) */}
                                    {chartTimeFrame === 'Custom' && (
                                        <div className="flex items-center gap-2 px-2 animate-in fade-in slide-in-from-right-4 duration-300">
                                            <input type="date" value={customRange.start} onChange={e => setCustomRange({...customRange, start: e.target.value})} className="pl-2 pr-1 py-1 rounded-md text-xs font-bold border border-gray-200 bg-white outline-none focus:border-emerald-500" />
                                            <span className="text-gray-400 font-bold text-xs">-</span>
                                            <input type="date" value={customRange.end} onChange={e => setCustomRange({...customRange, end: e.target.value})} className="pl-2 pr-1 py-1 rounded-md text-xs font-bold border border-gray-200 bg-white outline-none focus:border-emerald-500" />
                                        </div>
                                    )}

                                    {/* Time Frame Buttons */}
                                    <div className="flex bg-white rounded-lg shadow-sm p-1 border border-gray-100">
                                        {['1D', '1W', '1M', '1Y', 'Custom'].map((tf) => (
                                            <button 
                                                key={tf}
                                                onClick={() => setChartTimeFrame(tf)}
                                                className={`px-3 py-1 rounded-md text-xs font-bold transition-all flex items-center gap-1 ${chartTimeFrame === tf ? 'bg-emerald-500 text-white shadow-md' : 'text-gray-400 hover:text-emerald-600 hover:bg-emerald-50'}`}
                                            >
                                                {tf === 'Custom' && <CalendarIcon size={12}/>} {tf}
                                            </button>
                                        ))}
                                    </div>
                                    
                                    <div className="w-px h-6 bg-gray-200 hidden sm:block"></div>
                                    
                                    {/* Chart Type Toggle */}
                                    <div className="flex bg-white rounded-lg shadow-sm p-1 border border-gray-100">
                                        <button onClick={() => setChartType('area')} className={`p-1.5 rounded-md transition-all ${chartType === 'area' ? 'bg-emerald-500 text-white shadow' : 'text-gray-400 hover:bg-gray-50'}`}><TrendingUp size={16}/></button>
                                        <button onClick={() => setChartType('bar')} className={`p-1.5 rounded-md transition-all ${chartType === 'bar' ? 'bg-emerald-500 text-white shadow' : 'text-gray-400 hover:bg-gray-50'}`}><BarChart2 size={16}/></button>
                                    </div>

                                    {/* --- IMPACT TOGGLE BUTTON (CLEAN & PROFESSIONAL) --- */}
                                    <div className="w-px h-6 bg-gray-200 hidden sm:block"></div>
                                    <button 
                                        onClick={() => setChartView('impact')}
                                        className="flex items-center gap-2 bg-white px-3 py-1.5 rounded-lg border border-gray-200 shadow-sm text-xs font-bold text-slate-500 hover:text-emerald-600 hover:border-emerald-200 transition-all active:scale-95"
                                    >
                                        <ArrowRightLeft size={14} /> Impact
                                    </button>

                                </div>
                            </div>
                            
                            {/* CHART CANVAS */}
                            <div className="flex-1 w-full min-h-0 relative z-10">
                                <ResponsiveContainer width="100%" height="100%">
                                {chartType === 'area' ? (
                                    <AreaChart data={activeChartData}>
                                        <ChartGlowDef />
                                        <CartesianGrid strokeDasharray="3 3" vertical={false} stroke="#f3f4f6" />
                                        <XAxis dataKey="name" axisLine={false} tickLine={false} tick={{fill: '#9ca3af', fontSize: 12, fontWeight: 'bold'}} dy={10} />
                                        <YAxis axisLine={false} tickLine={false} tick={{fill: '#9ca3af', fontSize: 12, fontWeight: 'bold'}} />
                                        <RechartsTooltip content={<CustomTechTooltip />} cursor={{ stroke: '#10b981', strokeWidth: 2, strokeDasharray: '5 5' }} />
                                        <Area type="linear" dataKey="value" stroke="#10b981" strokeWidth={3} fillOpacity={1} fill="url(#colorGradient)" filter="url(#glow)" animationDuration={1000} dot={{ r: 4, fill: '#10b981', stroke: '#fff', strokeWidth: 2 }} activeDot={{ r: 6, strokeWidth: 0 }} />
                                    </AreaChart>
                                ) : (
                                    <BarChart data={activeChartData} barSize={40}>
                                        <ChartGlowDef />
                                        <CartesianGrid strokeDasharray="3 3" vertical={false} stroke="#f3f4f6" />
                                        <XAxis dataKey="name" axisLine={false} tickLine={false} tick={{fill: '#9ca3af', fontSize: 12, fontWeight: 'bold'}} dy={10} />
                                        <YAxis axisLine={false} tickLine={false} tick={{fill: '#9ca3af', fontSize: 12, fontWeight: 'bold'}} />
                                        <RechartsTooltip content={<CustomTechTooltip />} cursor={{fill: '#ecfdf5', radius: 10}} />
                                        <Bar dataKey="value" fill="url(#barGradient)" radius={[8, 8, 0, 0]} animationDuration={1000} />
                                    </BarChart>
                                )}
                                </ResponsiveContainer>
                            </div>
                            <div className="absolute top-0 right-0 w-64 h-64 bg-emerald-50/50 rounded-full blur-3xl -mr-20 -mt-20 group-hover:bg-emerald-100/50 transition-colors duration-500"></div>
                        </div>

                        {/* 2. DEPARTMENT BREAKDOWN (Takes 1/3 Width) */}
                        <div className="lg:col-span-4 h-[500px] lg:h-full">
                            <ExpandableChartCard>
                                <DepartmentChart 
                                    data={pieData} 
                                    colors={CHART_COLORS} 
                                />
                            </ExpandableChartCard>
                        </div>
                    </div>
                )}
              </div>
            </div>
          )}

          {/* OTHER TABS */}
          {activeTab === 'departments' && ( 
             <div className="animate-enter">
                <div className="flex flex-col md:flex-row justify-between items-start md:items-center mb-6 gap-4">
                   <div><h2 className="text-2xl font-bold text-gray-800">Departments</h2><p className="text-gray-500 text-sm">Manage organization structure.</p></div>
                   {user?.role === 'SUPER_ADMIN' && <button onClick={() => setIsDeptModalOpen(true)} className="bg-emerald-600 text-white px-6 py-2.5 rounded-full font-bold shadow-lg hover:bg-emerald-700 transition-all flex items-center gap-2"><Plus size={18} /> Add Department</button>}
                </div>
                <Departments searchQuery={searchTerm} />
             </div>
          )}
          {activeTab === 'users' && (
              <div className="animate-enter h-full flex flex-col">
                  <div className="flex flex-col md:flex-row justify-between items-start md:items-center mb-6 gap-4 shrink-0">
                      <div><h2 className="text-2xl font-bold text-gray-800">Staff Management</h2><p className="text-gray-500 text-sm">Directory and access control.</p></div>
                      {(user?.role === 'SUPER_ADMIN' || user?.role === 'ADMIN') && (
                          <button onClick={() => setIsStaffModalOpen(true)} className="bg-emerald-600 text-white px-6 py-2.5 rounded-full font-bold shadow-lg hover:bg-emerald-700 transition-all flex items-center gap-2"><Plus size={18} /> Add Staff</button>
                      )}
                  </div>
                  <div className="flex-1 min-h-0"><StaffList searchQuery={searchTerm} currentUser={user} /></div>
              </div>
          )}
          {activeTab === 'requests' && <div className="animate-enter"><div className="mb-6"><h2 className="text-2xl font-bold text-gray-800">Program Requests</h2><p className="text-gray-500 text-sm">Approve or reject budget proposals.</p></div><ProgramRequests searchQuery={searchTerm} /></div>}
          {activeTab === 'reports' && <div className="animate-enter"><GlobalReports /></div>}
          {activeTab === 'broadcast' && <div className="animate-enter"><BroadcastCenter /></div>}
          {activeTab === 'settings' && <div className="animate-enter"><SystemSettings /></div>}
          
          <div className="mt-auto pt-10 pb-4 text-center">
            <p className="text-[10px] font-bold text-gray-400 uppercase tracking-widest opacity-60">Dopals Tech Management System © 2025</p>
            <p className="text-[9px] text-gray-300 mt-1">Version 1.2.0 • Authorized Access Only</p>
          </div>
        </main>
        
        {/* Modals */}
        <AddDepartmentModal isOpen={isDeptModalOpen} onClose={() => setIsDeptModalOpen(false)} onSuccess={() => window.location.reload()} />
        <AddStaffModal isOpen={isStaffModalOpen} onClose={() => setIsStaffModalOpen(false)} onSuccess={() => window.location.reload()} />
        {showProfileComplete && <CompleteProfileModal user={user} onClose={() => setShowProfileComplete(false)} onUpdate={(updatedUser) => setUser(updatedUser)} />}
        
        {isProfileModalOpen && (
          <div className="fixed inset-0 bg-emerald-950/40 backdrop-blur-sm z-50 flex items-center justify-center p-4 animate-enter">
              <div className="bg-white w-full max-w-lg rounded-3xl shadow-2xl overflow-hidden relative">
                <div className={`h-32 relative transition-colors duration-300 ${isEditing ? 'bg-gray-700' : 'bg-gradient-to-r from-emerald-600 to-green-500'}`}>
                  <button onClick={() => setIsProfileModalOpen(false)} className="absolute top-4 right-4 text-white/80 hover:text-white bg-black/10 p-2 rounded-full"><X size={20} /></button>
                  {isEditing && <button onClick={() => setIsEditing(false)} className="absolute top-4 left-4 text-white/80 hover:text-white bg-black/10 p-2 rounded-full flex gap-2 px-3"><ArrowLeft size={16} /> <span className="text-xs font-bold">Back</span></button>}
                  <div className="absolute -bottom-12 left-8 group cursor-pointer">
                      <div className="w-24 h-24 rounded-full border-4 border-white bg-white overflow-hidden shadow-lg relative">
                        {/* --- FIX: USE HELPER IN MODAL AS WELL --- */}
                        {user?.profilePicture ? 
                            <img src={getProfileImage(user.profilePicture)} className="w-full h-full object-cover" alt="Profile" /> 
                            : <div className="w-full h-full flex items-center justify-center text-3xl font-bold text-emerald-700 bg-emerald-100">{user?.name[0]}</div>
                        }
                        {isEditing && <div onClick={() => fileInputRef.current.click()} className="absolute inset-0 bg-black/50 flex items-center justify-center text-white opacity-0 group-hover:opacity-100 transition-opacity"><Camera size={24}/></div>}
                      </div>
                      <input type="file" ref={fileInputRef} onChange={handleImageUpload} className="hidden" />
                  </div>
                </div>
                <div className="pt-16 pb-8 px-8">
                  {!isEditing ? (
                    <div>
                        <div className="flex justify-between items-start mb-6"><div><h2 className="text-2xl font-bold text-gray-800">{user?.name}</h2><p className="text-emerald-600 font-bold text-xs uppercase mt-1">{user?.position}</p></div><button onClick={() => setIsEditing(true)} className="p-2 bg-gray-100 rounded-lg hover:bg-emerald-50 text-gray-500 hover:text-emerald-600 transition-colors"><Edit3 size={20}/></button></div>
                        <div className="space-y-3">
                           <div className="p-3 bg-gray-50 rounded-xl flex items-center gap-3"><Mail size={18} className="text-gray-400"/><div><p className="text-[10px] text-gray-400 uppercase font-bold">Email</p><p className="text-sm font-medium text-gray-700">{user?.email}</p></div></div>
                           <div className="p-3 bg-gray-50 rounded-xl flex items-center gap-3"><BadgeCheck size={18} className="text-gray-400"/><div><p className="text-[10px] text-gray-400 uppercase font-bold">Role</p><p className="text-sm font-medium text-gray-700">{formatRole(user?.role)}</p></div></div>
                        </div>
                    </div>
                  ) : (
                    <form onSubmit={handleUpdateProfile} className="space-y-4">
                       <div><label className="text-xs font-bold text-gray-500 uppercase">Full Name</label><input className="w-full p-3 bg-gray-50 rounded-xl border border-gray-200 outline-none focus:border-emerald-500 transition-all" value={editFormData.name} onChange={e => setEditFormData({...editFormData, name: e.target.value})} /></div>
                       <div><label className="text-xs font-bold text-gray-500 uppercase">Position</label><input className="w-full p-3 bg-gray-50 rounded-xl border border-gray-200 outline-none focus:border-emerald-500 transition-all" value={editFormData.position} onChange={e => setEditFormData({...editFormData, position: e.target.value})} /></div>
                       <div><label className="text-xs font-bold text-gray-500 uppercase">Email</label><input className="w-full p-3 bg-gray-50 rounded-xl border border-gray-200 outline-none focus:border-emerald-500 transition-all" value={editFormData.email} onChange={e => setEditFormData({...editFormData, email: e.target.value})} /></div>
                       <button className="w-full py-3 bg-emerald-600 text-white font-bold rounded-xl shadow-lg hover:bg-emerald-700 transition-all">Save Changes</button>
                    </form>
                  )}
                </div>
             </div>
          </div>
        )}
      </div>
    </div>
  );
};

// --- 5. ANIMATED NAV ITEM COMPONENT ---
const NavItem = ({ active, icon, label, onClick, variants }) => (
  <motion.div 
    variants={variants}
    onClick={onClick} 
    className={`flex items-center gap-3 p-3 rounded-xl cursor-pointer transition-all relative overflow-hidden group ${active ? 'bg-emerald-800/80 text-white shadow-lg translate-x-1' : 'text-emerald-100/70 hover:bg-emerald-800/50 hover:text-white'}`}
  >
    {/* Icon scales/rotates slightly on hover */}
    <motion.div whileHover={{ scale: 1.1, rotate: 5 }} transition={{ type: "spring", stiffness: 400 }}>
        {icon}
    </motion.div>
    <span className="font-semibold text-sm relative z-10">{label}</span>
    {/* Subtle Hover Glow Effect */}
    <div className="absolute inset-0 bg-white/5 opacity-0 group-hover:opacity-100 transition-opacity duration-300"></div>
  </motion.div>
);

const StatCard = ({ title, value, icon, color, warning }) => (
  <div className={`bg-white p-5 rounded-[1.5rem] shadow-sm border border-gray-50 hover:shadow-md transition-all flex items-center gap-4 ${warning ? 'border-red-200 bg-red-50/30' : ''}`}>
    <div className={`w-14 h-14 rounded-2xl flex items-center justify-center ${color}`}>{icon}</div>
    <div>
      <p className="text-gray-400 text-[10px] font-bold uppercase tracking-wider">{title}</p>
      <p className={`text-2xl font-black ${warning ? 'text-red-600' : 'text-gray-800'}`}>{value}</p>
    </div>
  </div>
);

export default AdminDashboard;