import { useState } from 'react';
import { X, FileText, DollarSign } from 'lucide-react';
import API from '../services/api';

const CompleteProgramModal = ({ isOpen, onClose, program, onSuccess }) => {
  const [formData, setFormData] = useState({ finalReport: '', amountDisbursed: '' });
  const [loading, setLoading] = useState(false);

  if (!isOpen || !program) return null;

  const handleSubmit = async (e) => {
    e.preventDefault();
    setLoading(true);
    try {
      // This hits the endpoint: PUT /programs/:id/complete
      await API.put(`/programs/${program._id}/complete`, {
        finalReport: formData.finalReport,
        amountDisbursed: Number(formData.amountDisbursed)
      });
      onSuccess(); // Refresh the parent list
      onClose();
      setFormData({ finalReport: '', amountDisbursed: '' }); // Reset form
    } catch (err) {
      alert(err.response?.data?.message || "Failed to complete program");
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="fixed inset-0 bg-black/60 backdrop-blur-sm z-50 flex items-center justify-center p-4 animate-enter">
      <div className="bg-white w-full max-w-md rounded-3xl shadow-2xl overflow-hidden">
        
        {/* HEADER */}
        <div className="p-6 border-b border-gray-100 flex justify-between items-center bg-gray-50">
          <div>
             <h2 className="text-xl font-bold text-gray-800">Finalize Program</h2>
             <p className="text-xs text-gray-500 font-bold uppercase tracking-wide">{program.name}</p>
          </div>
          <button onClick={onClose} className="p-2 bg-white rounded-full text-gray-400 hover:text-red-500 hover:bg-red-50 transition-colors shadow-sm">
            <X size={20} />
          </button>
        </div>

        {/* FORM */}
        <form onSubmit={handleSubmit} className="p-6 space-y-4">
          
          {/* 1. Actual Cost */}
          <div>
             <label className="text-xs font-bold text-gray-500 uppercase mb-1 block">Total Amount Disbursed (₦)</label>
             <div className="relative">
                <DollarSign className="absolute left-3 top-3 text-purple-500" size={16} />
                <input 
                  type="number" required 
                  className="w-full pl-10 p-3 bg-purple-50 rounded-xl border-none outline-none focus:ring-2 focus:ring-purple-500/20 font-bold text-purple-700" 
                  placeholder="0.00"
                  value={formData.amountDisbursed}
                  onChange={e => setFormData({...formData, amountDisbursed: e.target.value})}
                />
             </div>
             <p className="text-[10px] text-gray-400 mt-1 pl-1">
               Original Budget: <span className="font-bold">₦{program.cost?.toLocaleString()}</span>
             </p>
          </div>

          {/* 2. Final Report */}
          <div>
             <label className="text-xs font-bold text-gray-500 uppercase mb-1 block">Final Report / Outcome</label>
             <div className="relative">
                <FileText className="absolute left-3 top-3 text-gray-400" size={16} />
                <textarea 
                  required rows="4" 
                  className="w-full pl-10 p-3 bg-gray-50 rounded-xl border-none outline-none focus:ring-2 focus:ring-emerald-500/20 text-sm text-gray-700 resize-none" 
                  placeholder="Summarize the achievements, attendance, and outcome..."
                  value={formData.finalReport}
                  onChange={e => setFormData({...formData, finalReport: e.target.value})}
                ></textarea>
             </div>
          </div>

          <button 
             disabled={loading}
             className="w-full py-3 bg-gray-900 text-white font-bold rounded-xl shadow-lg hover:bg-black transition-all disabled:opacity-70"
          >
             {loading ? 'Closing Program...' : 'Mark as Completed'}
          </button>
        </form>
      </div>
    </div>
  );
};

export default CompleteProgramModal;