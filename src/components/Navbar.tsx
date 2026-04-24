import React, { useState, useRef, useEffect } from 'react';
import { motion, AnimatePresence } from 'motion/react';
import { Search, User } from 'lucide-react';

interface NavbarProps {
  cartCount: number;
  onOpenLogin: () => void;
  isAdmin: boolean;
  currentPage: 'home' | 'categories';
  onNavigate: (page: 'home' | 'categories') => void;
}

export default function Navbar({ cartCount, onOpenLogin, isAdmin, currentPage, onNavigate }: NavbarProps) {
  const [showContact, setShowContact] = useState(false);
  const [showAlreadyLogged, setShowAlreadyLogged] = useState(false);
  const timeoutRef = useRef<NodeJS.Timeout | null>(null);

  const handleMouseEnter = () => {
    if (timeoutRef.current) {
      clearTimeout(timeoutRef.current);
    }
    setShowContact(true);
  };

  const handleMouseLeave = () => {
    timeoutRef.current = setTimeout(() => {
      setShowContact(false);
    }, 500);
  };

  useEffect(() => {
    return () => {
      if (timeoutRef.current) clearTimeout(timeoutRef.current);
    };
  }, []);

  return (
    <nav className="relative z-50 bg-[#0a0a0a]/90 backdrop-blur-md border-b border-white/10 px-4 md:px-10 py-4 flex flex-row justify-between items-center gap-6">
      <div className="flex flex-row items-center gap-6 md:gap-8 shrink-0">
        <div className="relative flex items-baseline gap-3 shrink-0">
          <h1 
            className="text-4xl md:text-6xl font-serif italic tracking-widest text-white uppercase cursor-default select-none cursor-pointer"
            data-text="Catálogo"
            onClick={() => onNavigate('home')}
          >
            Catálogo
          </h1>
        </div>

        {/* Novo Menu Horizontal (Sempre Visível) */}
        <div className="flex flex-row items-center gap-4 sm:gap-8 font-mono text-lg sm:text-xl tracking-widest uppercase shrink-0">
          <button 
            onClick={() => onNavigate('home')} 
            className={`transition-colors font-bold whitespace-nowrap outline-none ${currentPage === 'home' ? 'text-[#3b82f6]' : 'text-[#a1a1aa] hover:text-[#ffffff]'}`}
          >
            Inicio
          </button>
          <button 
            onClick={() => onNavigate('categories')} 
            className={`transition-colors font-bold whitespace-nowrap outline-none ${currentPage === 'categories' ? 'text-[#3b82f6]' : 'text-[#a1a1aa] hover:text-[#ffffff]'}`}
          >
            Categoria
          </button>
          
          <div 
            className="relative py-0 sm:py-4"
            onMouseEnter={handleMouseEnter}
            onMouseLeave={handleMouseLeave}
          >
            <button 
              onClick={() => showContact ? handleMouseLeave() : handleMouseEnter()}
              className="text-[#a1a1aa] hover:text-[#ffffff] transition-colors whitespace-nowrap cursor-pointer outline-none uppercase tracking-widest font-bold"
            >
              Contato
            </button>
            
            {/* Caixinha Preta (React Render via Estado, Forte contra bugs mobile) */}
            <AnimatePresence>
              {showContact && (
                <motion.div 
                  initial={{ opacity: 0, y: 10 }}
                  animate={{ opacity: 1, y: 0 }}
                  exit={{ opacity: 0, y: -5 }}
                  className="absolute top-full left-1/2 -translate-x-1/2 mt-2 z-[999999] pointer-events-auto"
                >
                  <div className="bg-[#050505] border border-white/20 p-8 shadow-[0_30px_60px_rgba(0,0,0,1)] flex flex-col justify-center min-w-[320px] sm:min-w-[340px] text-[16px] font-mono rounded-lg">
                    <span className="uppercase tracking-[0.3em] text-white mb-8 border-b border-white/20 pb-4 text-center text-[18px] font-black drop-shadow-md">Nossas Redes</span>
                    <div className="flex flex-col gap-8">
                      <div className="flex items-center justify-between">
                        <span className="!text-[#22c55e] font-black text-xl drop-shadow-[0_0_8px_rgba(34,197,94,0.6)]" style={{ color: '#22c55e' }}>Whats:</span>
                        <a href="https://wa.me/5516920052805" target="_blank" rel="noopener noreferrer" className="bg-green-500/20 px-4 py-3 rounded text-green-400 hover:bg-green-500 hover:text-white font-black transition-all w-[120px] text-center text-lg" style={{ outline: '2px solid #22c55e50' }}>Acessar</a>
                      </div>
                      <div className="flex items-center justify-between">
                        <span className="!text-[#ec4899] font-black text-xl drop-shadow-[0_0_8px_rgba(236,72,153,0.6)]" style={{ color: '#ec4899' }}>Insta:</span>
                        <a href="https://www.instagram.com/variedadesvintecinco?igsh=am85MDJ0bjRzb2lm" target="_blank" rel="noopener noreferrer" className="bg-pink-500/20 px-4 py-3 rounded text-pink-400 hover:bg-pink-500 hover:text-white font-black transition-all w-[120px] text-center text-lg" style={{ outline: '2px solid #ec489950' }}>Acessar</a>
                      </div>
                    </div>
                  </div>
                </motion.div>
              )}
            </AnimatePresence>
          </div>
        </div>
      </div>

      <div className="flex flex-row items-center gap-6 text-[#e0e0e0] shrink-0">
        <div className="flex items-center gap-6 md:gap-8">
          <button className="hover:text-cyan-400 transition-colors">
            <Search size={32} />
          </button>
          <button 
            onClick={() => {
              if (isAdmin) {
                setShowAlreadyLogged(true);
                setTimeout(() => setShowAlreadyLogged(false), 2000);
              } else {
                onOpenLogin();
              }
            }}
            className="transition-all"
            style={{ 
              color: isAdmin ? '#3b82f6' : '#e0e0e0',
              filter: isAdmin ? 'drop-shadow(0 0 10px rgba(59,130,246,0.8))' : 'none'
            }}
          >
            <User size={32} />
          </button>
        </div>
      </div>

      {/* Mensagem central "JA LOGADO" */}
      <AnimatePresence>
        {showAlreadyLogged && (
          <motion.div
            initial={{ opacity: 0, scale: 0.8 }}
            animate={{ opacity: 1, scale: 1 }}
            exit={{ opacity: 0, scale: 0.8 }}
            className="fixed inset-0 z-[10000] flex items-center justify-center pointer-events-none"
          >
            <div className="bg-[#1d4ed8] text-white px-8 py-5 rounded font-black tracking-widest uppercase text-2xl shadow-[0_0_50px_rgba(29,78,216,0.8)] border border-blue-400">
              JÁ LOGADO
            </div>
          </motion.div>
        )}
      </AnimatePresence>
    </nav>
  );
}
