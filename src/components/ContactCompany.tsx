import React from 'react';
import { Phone } from 'lucide-react';
import { motion } from 'motion/react';
import { cn } from '../lib/utils';

export function ContactCompany({ className }: { className?: string }) {
  return (
    <motion.div 
      initial={{ opacity: 0, y: 10 }}
      animate={{ opacity: 1, y: 0 }}
      className={cn(
        "flex flex-col items-center justify-center p-8 rounded-2xl",
        "bg-[#1a1a1a] border border-white/5",
        className
      )}
    >
      <h3 className="text-xl font-bold mb-2">Company Support</h3>
      <p className="text-slate-600 dark:text-gray-300 mb-6 text-center">Questions? Contact our team directly.</p>
      
      <div className="flex flex-col items-center gap-4 w-full">
        <a 
          href="tel:7838237523"
          className="flex items-center justify-center gap-2 w-full bg-primary hover:bg-primary-hover text-black font-bold py-3 rounded-xl transition-all shadow-[0_0_20px_rgba(255,107,0,0.2)]"
        >
          <Phone size={16} />
          7838237523
        </a>
      </div>
    </motion.div>
  );
}
