import React from 'react';
import { motion } from 'motion/react';
import { Sparkles } from 'lucide-react';

const LoadingScreen: React.FC = () => {
  return (
    <div className="fixed inset-0 z-[100] bg-black flex flex-col items-center justify-center overflow-hidden">
      {/* Background Atmosphere */}
      <div className="absolute inset-0 pointer-events-none">
        <div className="absolute top-1/2 left-1/2 -translate-x-1/2 -translate-y-1/2 w-[600px] h-[600px] bg-gold/5 blur-[120px] rounded-full animate-pulse-glow" />
        <div className="absolute top-1/4 left-1/4 w-[300px] h-[300px] bg-gold/10 blur-[100px] rounded-full animate-float" />
        <div className="absolute bottom-1/4 right-1/4 w-[300px] h-[300px] bg-gold/10 blur-[100px] rounded-full animate-float" style={{ animationDelay: '-5s' }} />
      </div>

      <div className="relative z-10 flex flex-col items-center">
        {/* Logo Animation */}
        <motion.div
          initial={{ scale: 0.8, opacity: 0 }}
          animate={{ scale: 1, opacity: 1 }}
          transition={{ duration: 0.8, ease: "easeOut" }}
          className="relative mb-8"
        >
          <div className="w-24 h-24 bg-gold/10 rounded-full flex items-center justify-center border border-gold/30 relative z-10">
            <Sparkles className="text-gold w-12 h-12" />
          </div>
          {/* Outer Ring */}
          <motion.div
            animate={{ rotate: 360 }}
            transition={{ duration: 8, repeat: Infinity, ease: "linear" }}
            className="absolute inset-[-10px] border border-gold/20 rounded-full border-dashed"
          />
          <motion.div
            animate={{ rotate: -360 }}
            transition={{ duration: 12, repeat: Infinity, ease: "linear" }}
            className="absolute inset-[-20px] border border-gold/10 rounded-full border-dashed"
          />
        </motion.div>

        {/* Text */}
        <motion.div
          initial={{ y: 20, opacity: 0 }}
          animate={{ y: 0, opacity: 1 }}
          transition={{ delay: 0.3, duration: 0.8 }}
          className="text-center"
        >
          <h1 className="text-4xl font-black text-gold tracking-tighter uppercase mb-2">AuraLink</h1>
          <p className="text-zinc-500 font-medium uppercase tracking-[0.3em] text-[10px]">Digital Identity • Loading</p>
        </motion.div>

        {/* Progress Bar */}
        <div className="mt-12 w-48 h-[2px] bg-white/5 rounded-full overflow-hidden relative">
          <motion.div
            initial={{ x: "-100%" }}
            animate={{ x: "100%" }}
            transition={{ duration: 1.5, repeat: Infinity, ease: "easeInOut" }}
            className="absolute inset-0 bg-gradient-to-r from-transparent via-gold to-transparent w-full h-full"
          />
        </div>
      </div>

      {/* Footer Detail */}
      <motion.div
        initial={{ opacity: 0 }}
        animate={{ opacity: 0.3 }}
        transition={{ delay: 1, duration: 2 }}
        className="absolute bottom-12 text-[10px] text-zinc-600 uppercase tracking-widest font-bold"
      >
        © noiseysilent industries 2026
      </motion.div>
    </div>
  );
};

export default LoadingScreen;
