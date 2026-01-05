import { useState, useEffect, useMemo } from 'react';
import API from '../services/api';
import { 
  DollarSign, FileText, Printer, BarChart2, PieChart as PieIcon, ArrowRight, Filter
} from 'lucide-react';
import { 
  BarChart, Bar, XAxis, YAxis, CartesianGrid, Tooltip as RechartsTooltip, ResponsiveContainer, Cell, PieChart, Pie, Legend 
} from 'recharts';

const CHART_COLORS = ['#10b981', '#3b82f6', '#f59e0b', '#ef4444', '#8b5cf6', '#ec4899', '#6366f1'];

const GlobalReports = () => {
  const [programs, setPrograms] = useState([]);
  const [departments, setDepartments] = useState([]); 
  const [loading, setLoading] = useState(true);
  
  // --- FILTERS STATE ---
  const [dateRange, setDateRange] = useState({
      start: new Date(new Date().getFullYear(), new Date().getMonth(), 1).toISOString().split('T')[0],
      end: new Date().toISOString().split('T')[0]
  });
  const [selectedDept, setSelectedDept] = useState('ALL'); 

  const [chartMetric, setChartMetric] = useState('APPROVED'); // APPROVED, REQUESTED

  // Fetch Data
  useEffect(() => {
    const fetchData = async () => {
      try {
        const [progRes, deptRes] = await Promise.all([
            API.get('/programs'),
            API.get('/departments')
        ]);
        setPrograms(progRes.data || []);
        setDepartments(deptRes.data || []);
      } catch (error) {
        console.error("Failed to fetch report data", error);
      } finally {
        setLoading(false);
      }
    };
    fetchData();
  }, []);

  // --- 1. FILTERING LOGIC ---
  const filteredPrograms = useMemo(() => {
    if (!programs.length) return [];

    const start = new Date(dateRange.start);
    const end = new Date(dateRange.end);
    end.setHours(23, 59, 59, 999); 

    return programs.filter(p => {
        const pDate = new Date(p.createdAt || p.date);
        
        // 1. Date Check
        const inDate = pDate >= start && pDate <= end;
        
        // 2. Department Check
        const progDeptId = p.department?._id || p.department; 
        const inDept = selectedDept === 'ALL' || progDeptId === selectedDept;

        return inDate && inDept;
    });
  }, [programs, dateRange, selectedDept]);

  // --- 2. FINANCIAL CALCULATIONS (FIXED: Using p.cost) ---
  const stats = useMemo(() => {
      // Sum 'cost' for all programs in range
      const totalRequested = filteredPrograms.reduce((sum, p) => sum + (p.cost || 0), 0);
      
      // Sum 'cost' ONLY for Approved/Completed programs
      const totalApproved = filteredPrograms
          .filter(p => {
              const s = (p.status || '').toLowerCase();
              return s === 'approved' || s === 'completed';
          })
          .reduce((sum, p) => sum + (p.cost || 0), 0);
      
      return { totalRequested, totalApproved };
  }, [filteredPrograms]);

  // --- 3. CHART DATA PROCESSING ---
  const chartData = useMemo(() => {
      const map = {};

      filteredPrograms.forEach(p => {
          const deptName = p.department?.name || 'Unassigned';
          if (!map[deptName]) map[deptName] = { name: deptName, approved: 0, requested: 0 };
          
          // Fix: Use p.cost
          map[deptName].requested += (p.cost || 0);

          const s = (p.status || '').toLowerCase();
          if (s === 'approved' || s === 'completed') {
              map[deptName].approved += (p.cost || 0);
          }
      });

      return Object.values(map).sort((a, b) => b[chartMetric.toLowerCase()] - a[chartMetric.toLowerCase()]);
  }, [filteredPrograms, chartMetric]);

  // --- HELPER: Get Selected Department Name ---
  const getSelectedDeptName = () => {
      if (selectedDept === 'ALL') return 'All Departments';
      const dept = departments.find(d => d._id === selectedDept);
      return dept ? dept.name : 'Selected Department';
  };

  const formatNaira = (amount) => {
      return new Intl.NumberFormat('en-NG', { style: 'currency', currency: 'NGN' }).format(amount);
  };

  const handlePrint = () => {
      window.print();
  };

  if (loading) return <div className="p-10 text-center text-gray-400">Loading Financial Data...</div>;

  return (
    <div className="space-y-8 animate-enter pb-20">
      
      {/* --- HEADER & FILTERS --- */}
      <div className="bg-white p-6 rounded-3xl shadow-sm border border-gray-100 flex flex-col xl:flex-row justify-between items-start xl:items-center gap-6">
          <div>
              <h2 className="text-2xl font-bold text-gray-800">Global Audit Reports</h2>
              <p className="text-gray-500 text-sm">Financial breakdown for <span className="font-bold text-emerald-600">{getSelectedDeptName()}</span>.</p>
          </div>
          
          <div className="flex flex-col md:flex-row gap-4 w-full xl:w-auto">
              
              {/* DEPARTMENT TOGGLE */}
              <div className="relative group">
                  <div className="absolute left-3 top-3 text-gray-400 pointer-events-none">
                      <Filter size={16}/>
                  </div>
                  <select 
                      value={selectedDept}
                      onChange={(e) => setSelectedDept(e.target.value)}
                      className="pl-10 pr-10 py-2.5 bg-gray-50 border border-gray-200 rounded-xl text-sm font-bold text-gray-700 outline-none focus:border-emerald-500 focus:ring-2 focus:ring-emerald-100 transition-all appearance-none cursor-pointer w-full md:w-64"
                  >
                      <option value="ALL">All Departments</option>
                      {departments.map(dept => (
                          <option key={dept._id} value={dept._id}>{dept.name}</option>
                      ))}
                  </select>
                  <div className="absolute right-4 top-4 pointer-events-none">
                      <div className="w-0 h-0 border-l-[4px] border-l-transparent border-r-[4px] border-r-transparent border-t-[5px] border-t-gray-400"></div>
                  </div>
              </div>

              {/* DATE RANGE PICKER */}
              <div className="flex items-center gap-2 bg-gray-50 p-1 rounded-xl border border-gray-200">
                  <div className="relative">
                      <span className="absolute top-0.5 left-3 text-[8px] font-bold text-gray-400 uppercase">From</span>
                      <input 
                          type="date" 
                          value={dateRange.start}
                          onChange={(e) => setDateRange({...dateRange, start: e.target.value})}
                          className="pl-3 pr-1 pt-3.5 pb-0.5 bg-transparent text-xs font-bold text-gray-700 outline-none cursor-pointer w-28"
                      />
                  </div>
                  <ArrowRight size={12} className="text-gray-300"/>
                  <div className="relative">
                      <span className="absolute top-0.5 left-3 text-[8px] font-bold text-gray-400 uppercase">To</span>
                      <input 
                          type="date" 
                          value={dateRange.end}
                          onChange={(e) => setDateRange({...dateRange, end: e.target.value})}
                          className="pl-3 pr-1 pt-3.5 pb-0.5 bg-transparent text-xs font-bold text-gray-700 outline-none cursor-pointer w-28"
                      />
                  </div>
              </div>

          </div>
      </div>

      {/* --- SUMMARY CARDS --- */}
      <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
          
          {/* CARD 1: TOTAL REQUESTED */}
          <div className="bg-white p-8 rounded-3xl shadow-sm border border-gray-100 relative overflow-hidden group">
              <div className="flex justify-between items-start mb-6 relative z-10">
                  <div className="p-4 bg-blue-50 text-blue-600 rounded-2xl"><FileText size={28}/></div>
                  <span className="text-xs font-bold bg-blue-100 text-blue-700 px-3 py-1.5 rounded-lg">
                      {selectedDept === 'ALL' ? 'Total Requests' : 'Dept Requests'}
                  </span>
              </div>
              <p className="text-gray-400 text-xs font-bold uppercase tracking-wider relative z-10">Total Requested Volume</p>
              <h3 className="text-4xl font-black text-gray-800 mt-2 relative z-10">{formatNaira(stats.totalRequested)}</h3>
              <div className="absolute -bottom-8 -right-8 w-48 h-48 bg-blue-50 rounded-full group-hover:scale-110 transition-transform duration-500"></div>
          </div>

          {/* CARD 2: TOTAL APPROVED */}
          <div className="bg-emerald-600 p-8 rounded-3xl shadow-lg border border-emerald-500 relative overflow-hidden text-white group">
              <div className="flex justify-between items-start mb-6 relative z-10">
                  <div className="p-4 bg-white/20 text-white rounded-2xl backdrop-blur-md"><DollarSign size={28}/></div>
                  <span className="text-xs font-bold bg-emerald-500/40 text-emerald-50 px-3 py-1.5 rounded-lg border border-emerald-400/30">
                      Approved Budget
                  </span>
              </div>
              <p className="text-emerald-100/80 text-xs font-bold uppercase tracking-wider relative z-10">Total Approved Value</p>
              <h3 className="text-4xl font-black text-white mt-2 relative z-10">{formatNaira(stats.totalApproved)}</h3>
              <div className="absolute top-0 right-0 w-64 h-64 bg-white/10 rounded-full blur-3xl -mr-16 -mt-16"></div>
          </div>

      </div>

      {/* --- CHART SECTION --- */}
      {/* Hide comparison charts if single department selected, OR show them but they will only have 1 bar */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-8">
          
          {/* MAIN BAR CHART */}
          <div className="lg:col-span-2 bg-white p-8 rounded-[2rem] shadow-sm border border-gray-100">
              <div className="flex flex-col sm:flex-row justify-between items-start sm:items-center mb-8 gap-4">
                  <div>
                      <h3 className="text-lg font-bold text-gray-800 flex items-center gap-2"><BarChart2 size={20} className="text-emerald-600"/> Spending Analysis</h3>
                      <p className="text-xs text-gray-400 uppercase font-bold mt-1">
                          {selectedDept === 'ALL' ? 'Comparing all departments' : `Analysis for ${getSelectedDeptName()}`}
                      </p>
                  </div>
                  
                  <div className="flex bg-gray-50 p-1 rounded-xl border border-gray-200">
                      <button onClick={() => setChartMetric('APPROVED')} className={`px-4 py-2 text-[10px] font-bold rounded-lg transition-all ${chartMetric === 'APPROVED' ? 'bg-white text-emerald-600 shadow-sm' : 'text-gray-400 hover:text-gray-600'}`}>Approved</button>
                      <button onClick={() => setChartMetric('REQUESTED')} className={`px-4 py-2 text-[10px] font-bold rounded-lg transition-all ${chartMetric === 'REQUESTED' ? 'bg-white text-blue-600 shadow-sm' : 'text-gray-400 hover:text-gray-600'}`}>Requested</button>
                  </div>
              </div>

              <div className="h-80 w-full">
                  <ResponsiveContainer width="100%" height="100%">
                      <BarChart data={chartData} barSize={selectedDept === 'ALL' ? 40 : 100}>
                          <CartesianGrid strokeDasharray="3 3" vertical={false} stroke="#f3f4f6" />
                          <XAxis dataKey="name" axisLine={false} tickLine={false} tick={{fill: '#9ca3af', fontSize: 10, fontWeight: 'bold'}} dy={10} interval={0} />
                          <YAxis axisLine={false} tickLine={false} tick={{fill: '#9ca3af', fontSize: 10}} tickFormatter={(val) => `₦${val/1000}k`} />
                          <RechartsTooltip 
                              cursor={{fill: '#ecfdf5', radius: 8}}
                              contentStyle={{borderRadius: '12px', border: 'none', boxShadow: '0 10px 15px -3px rgba(0, 0, 0, 0.1)'}}
                              formatter={(value) => formatNaira(value)}
                          />
                          <Bar 
                              dataKey={chartMetric.toLowerCase()} 
                              fill={chartMetric === 'APPROVED' ? '#10b981' : '#3b82f6'} 
                              radius={[6, 6, 0, 0]}
                              animationDuration={1000}
                          >
                              {chartData.map((entry, index) => (
                                  <Cell key={`cell-${index}`} fill={chartMetric === 'APPROVED' ? CHART_COLORS[index % CHART_COLORS.length] : '#3b82f6'} />
                              ))}
                          </Bar>
                      </BarChart>
                  </ResponsiveContainer>
              </div>
          </div>

          {/* PIE CHART (Only useful if ALL selected, otherwise it's 100%) */}
          <div className="bg-white p-8 rounded-[2rem] shadow-sm border border-gray-100 flex flex-col">
              <h3 className="text-lg font-bold text-gray-800 mb-2 flex items-center gap-2"><PieIcon size={20} className="text-purple-500"/> Allocation Share</h3>
              <p className="text-xs text-gray-400 uppercase font-bold mb-6">Percentage Distribution</p>
              
              <div className="flex-1 min-h-[250px] relative">
                  <ResponsiveContainer width="100%" height="100%">
                      <PieChart>
                          <Pie
                              data={chartData}
                              cx="50%"
                              cy="50%"
                              innerRadius={60}
                              outerRadius={80}
                              paddingAngle={5}
                              dataKey={chartMetric.toLowerCase()}
                          >
                              {chartData.map((entry, index) => (
                                  <Cell key={`cell-${index}`} fill={CHART_COLORS[index % CHART_COLORS.length]} />
                              ))}
                          </Pie>
                          <RechartsTooltip formatter={(value) => formatNaira(value)} />
                          <Legend verticalAlign="bottom" height={36} iconType="circle" wrapperStyle={{fontSize: '10px', fontWeight: 'bold'}}/>
                      </PieChart>
                  </ResponsiveContainer>
                  
                  <div className="absolute inset-0 flex items-center justify-center pointer-events-none">
                      <div className="text-center">
                          <p className="text-[10px] text-gray-400 font-bold uppercase">Total</p>
                          <p className="text-sm font-black text-gray-800">{chartData.length}</p>
                          <p className="text-[9px] text-gray-300 font-bold">DEPTS</p>
                      </div>
                  </div>
              </div>
          </div>

      </div>

      {/* PRINT BUTTON */}
      <div className="flex justify-end pt-4">
          <button onClick={handlePrint} className="bg-gray-800 text-white px-6 py-3 rounded-xl font-bold flex items-center gap-2 hover:bg-black transition-all shadow-lg active:scale-95">
              <Printer size={18}/> Print Report
          </button>
      </div>

    </div>
  );
};

export default GlobalReports;