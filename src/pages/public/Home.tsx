import React, { useRef, useState } from 'react';
import { Link } from 'react-router-dom';
import { motion } from 'motion/react';
import { ParticleLogoHeroBg } from '../../components/ParticleLogoHeroBg';
import { EditorialSections } from '../../components/EditorialSections';
import { FinalBrandStrip } from '../../components/FinalBrandStrip';

export default function Home() {
  const heroSectionRef = useRef<HTMLElement | null>(null);
  const [isDragging, setIsDragging] = useState(false);

  return (
    <div className="flex flex-col flex-grow">
      {/* Preserved Original Hero Section */}
      <section
        ref={heroSectionRef}
        className={`relative w-full min-h-[560px] lg:min-h-[680px] flex items-center overflow-hidden bg-[#050505] ${
          isDragging ? 'cursor-grabbing select-none' : 'cursor-grab'
        }`}
      >
        {/* Interactive 3D Particle R Logo Background */}
        <div className="absolute inset-0 z-0 overflow-hidden pointer-events-none">
          <ParticleLogoHeroBg
            sectionRef={heroSectionRef}
            onDragChange={setIsDragging}
          />
          <div className="absolute inset-0 bg-gradient-to-r from-[#050505]/75 via-[#050505]/25 to-transparent pointer-events-none" />
        </div>

        <div className="w-full max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-12 lg:py-24 flex flex-col lg:flex-row items-center gap-16 relative z-10">
          {/* Left Side: Content */}
          <div className="flex-1 w-full flex flex-col items-start z-10 pt-10 lg:pt-0">
            <motion.div
              initial={{ opacity: 0, x: -30 }}
              animate={{ opacity: 1, x: 0 }}
              transition={{ duration: 0.6 }}
            >
              <h1 className="text-6xl sm:text-7xl lg:text-8xl font-black tracking-tighter text-white leading-[1.1] mb-8">
                WORK.<br />
                <span className="text-primary relative inline-block">
                  CLOSER.
                  <motion.div
                    className="absolute -bottom-2 left-0 right-0 h-2 bg-primary"
                    initial={{ scaleX: 0 }}
                    animate={{ scaleX: 1 }}
                    transition={{ delay: 0.5, duration: 0.6 }}
                  />
                </span>
                <br />
                FASTER.
              </h1>

              <p className="text-xl text-slate-300 mb-10 max-w-lg font-medium leading-relaxed">
                Discover piece-based work available around your area.
              </p>

              <Link
                to="/work"
                className="inline-flex items-center justify-center gap-3 px-10 py-5 text-lg font-black tracking-widest uppercase rounded-xl bg-primary text-black hover:bg-primary-hover shadow-[0_0_30px_rgba(255,107,0,0.3)] hover:shadow-[0_0_40px_rgba(255,107,0,0.5)] transition-all hover:-translate-y-1 w-full sm:w-auto"
              >
                FIND WORK NEAR ME
              </Link>
            </motion.div>
          </div>
          <div className="hidden lg:block flex-1 pointer-events-none" />
        </div>
      </section>

      {/* Below-Hero Redesigned Editorial Experience */}
      <div className="w-full bg-[#F1F0EC] dark:bg-[#141418] text-[#080808] dark:text-[#F1F0EC] pt-12 sm:pt-16 border-t border-[#080808]/15 dark:border-white/15 transition-colors">
        <EditorialSections />
        <FinalBrandStrip />
      </div>
    </div>
  );
}
