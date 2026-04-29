import React, { useState } from 'react';
import axios from '../api';

const AICreditStore = ({ onPurchase }) => {
  const [loading, setLoading] = useState(false);
  const [message, setMessage] = useState('');

  const handleBuy = async () => {
    setLoading(true);
    setMessage('');
    try {
      await axios.post('/payments/buy-credits/');
      setMessage('Credits purchased successfully!');
      if (onPurchase) onPurchase();
    } catch (err) {
      console.error('Purchase failed', err);
      setMessage(err.response?.data?.error || 'Failed to purchase credits');
    } finally {
      setLoading(false);
    }
  };

  return (
    <section className="mt-12 bg-gradient-to-br from-slate-900 to-slate-950 p-1 rounded-[2.5rem] shadow-2xl relative overflow-hidden group">
        <div className="absolute inset-0 bg-gradient-to-br from-emerald-500/10 to-blue-500/10 opacity-50 group-hover:opacity-100 transition-opacity duration-700"></div>
        
        <div className="relative bg-[#0a1110]/90 backdrop-blur-xl rounded-[2.4rem] p-10 flex flex-col md:flex-row items-center justify-between gap-8">
            <div className="flex-1 text-center md:text-left">
                <div className="inline-flex items-center gap-2 px-3 py-1 rounded-full bg-blue-500/10 border border-blue-500/20 mb-4">
                    <span className="w-2 h-2 bg-blue-400 rounded-full animate-pulse"></span>
                    <span className="text-blue-400 text-[10px] font-black uppercase tracking-widest">Premium AI Engine</span>
                </div>
                <h3 className="text-3xl font-black text-white mb-3 tracking-tight">Boost your career with AI</h3>
                <p className="text-slate-400 text-sm font-medium max-w-md">
                    Unlock advanced job matching, deep CV analysis, and smart response generation. 
                    Get <span className="text-blue-400 font-bold">10 AI Credits</span> for just <span className="text-emerald-400 font-black">$10</span>.
                </p>
            </div>

            <div className="flex flex-col items-center gap-4">
                <div className="text-center mb-2">
                    <p className="text-slate-500 text-[10px] font-black uppercase tracking-widest mb-1">Price per Pack</p>
                    <div className="text-4xl font-black text-white">$10.00</div>
                </div>
                <button
                    onClick={handleBuy}
                    disabled={loading}
                    className="group relative px-10 py-4 bg-white text-slate-950 font-black rounded-2xl overflow-hidden transition-all hover:scale-105 active:scale-95 disabled:opacity-50"
                >
                    <div className="absolute inset-0 bg-gradient-to-r from-blue-400 to-emerald-400 opacity-0 group-hover:opacity-100 transition-opacity"></div>
                    <span className="relative z-10 group-hover:text-white transition-colors">
                        {loading ? 'Processing...' : 'Buy 10 Credits Now'}
                    </span>
                </button>
            </div>
        </div>

        {message && (
            <div className={`mt-4 mx-10 mb-10 p-4 rounded-2xl text-center text-xs font-bold ${
                message.includes('success') ? 'bg-emerald-500/10 text-emerald-400' : 'bg-red-500/10 text-red-400'
            }`}>
                {message}
            </div>
        )}
    </section>
  );
};

export default AICreditStore;
