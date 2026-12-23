import React from 'react';
import { Link } from 'react-router-dom';
import { CheckCircle, Phone, ArrowRight } from 'lucide-react';
import { motion } from 'motion/react';

export default function ApplySuccess() {
  return (
    <div className="flex-grow flex flex-col items-center justify-center p-4 bg-theme-main min-h-screen relative overflow-hidden transition-colors">
      <div className="absolute inset-0 industrial-grid opacity-20 dark:opacity-30 pointer-events-none -z-10 mix-blend-overlay"></div>
      
      <motion.div 
        initial={{ opacity: 0, scale: 0.9, y: 20 }}
        animate={{ opacity: 1, scale: 1, y: 0 }}
        className="max-w-xl w-full bg-theme-surface rounded-3xl p-8 sm:p-12 border border-theme shadow-2xl text-center relative overflow-hidden transition-colors"
      >
        <div className="absolute top-0 right-0 w-64 h-64 bg-green-500/10 blur-[100px] rounded-full pointer-events-none"></div>

        <div className="w-24 h-24 bg-green-500/20 border border-green-500/50 text-green-600 dark:text-green-500 rounded-[2rem] flex items-center justify-center mx-auto mb-8 shadow-[0_0_30px_rgba(34,197,94,0.3)] relative z-10">
          <CheckCircle size={48} />
        </div>
        
        <h1 className="text-3xl sm:text-5xl font-black mb-4 tracking-tighter uppercase relative z-10 text-theme-main">Request Received</h1>
        <p className="text-lg text-theme-muted mb-10 font-medium relative z-10">
          Your application was successfully recorded. Please call the company to confirm.
        </p>

        <div className="bg-theme-surface-alt p-6 sm:p-8 rounded-3xl mb-10 border border-primary/20 shadow-inner relative z-10 group overflow-hidden transition-colors">
          <div className="absolute -right-10 -bottom-10 w-32 h-32 bg-primary/20 blur-[50px] rounded-full group-hover:bg-primary/40 transition-colors"></div>
          
          <p className="text-primary font-bold uppercase tracking-widest text-xs mb-3">Priority Contact</p>
          <div className="text-3xl sm:text-5xl font-black text-theme-main tracking-widest flex items-center justify-center gap-4 mb-8">
            7838237523
          </div>
          
          <a 
            href="tel:7838237523"
            className="flex justify-center items-center py-5 px-8 rounded-xl bg-primary hover:bg-primary-hover text-black font-black tracking-widest shadow-lg dark:shadow-[0_0_30px_rgba(255,107,0,0.3)] hover:shadow-xl dark:hover:shadow-[0_0_40px_rgba(255,107,0,0.5)] hover:scale-105 transition-all text-lg w-full gap-3 uppercase"
          >
            <Phone className="fill-black" size={24} />
            CALL NOW
          </a>
        </div>

        <Link 
          to="/my-work"
          className="inline-flex items-center gap-2 font-bold text-theme-muted hover:text-theme-main uppercase tracking-widest text-sm transition-colors group relative z-10"
        >
          VIEW MY WORK <ArrowRight size={16} className="group-hover:translate-x-1 transition-transform" />
        </Link>
      </motion.div>
    </div>
  );
}
