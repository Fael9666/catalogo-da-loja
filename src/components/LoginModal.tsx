import React, { useState } from 'react';
import { motion, AnimatePresence } from 'motion/react';
import { X, Lock, User } from 'lucide-react';

interface LoginModalProps {
  isOpen: boolean;
  onClose: () => void;
  onLogin: (user: string, pass: string) => void;
}

export default function LoginModal({ isOpen, onClose, onLogin }: LoginModalProps) {
  const [user, setUser] = useState('');
  const [pass, setPass] = useState('');
  const [error, setError] = useState('');

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (user === 'variedadesvintecinco' && pass === '71937193') {
      onLogin(user, pass);
      onClose();
    } else {
      setError('Credenciais inválidas');
    }
  };

  return (
    <AnimatePresence>
      {isOpen && (
        <div className="fixed inset-0 z-[100] flex items-center justify-center p-6">
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            onClick={onClose}
            className="absolute inset-0 bg-black/80 backdrop-blur-sm"
          />
          <motion.div
            initial={{ scale: 0.9, opacity: 0, y: 20 }}
            animate={{ scale: 1, opacity: 1, y: 0 }}
            exit={{ scale: 0.9, opacity: 0, y: 20 }}
            className="relative w-full max-w-sm bg-[#111] border border-white/10 p-8 shadow-2xl"
          >
            <button
              onClick={onClose}
              className="absolute top-4 right-4 text-zinc-500 hover:text-white"
            >
              <X size={20} />
            </button>

            <div className="flex flex-col items-center gap-4 mb-8">
              <div className="w-12 h-12 bg-cyan-500/10 border border-cyan-500/30 flex items-center justify-center text-cyan-400">
                <Lock size={24} />
              </div>
              <h2 className="text-xl font-serif italic uppercase tracking-wider text-white">Acesso Restrito</h2>
            </div>

            <form onSubmit={handleSubmit} className="space-y-4">
              <div className="space-y-1">
                <label className="text-[10px] font-mono uppercase text-zinc-500 tracking-widest">Identificador</label>
                <div className="relative">
                  <User className="absolute left-3 top-1/2 -translate-y-1/2 text-zinc-600" size={14} />
                  <input
                    type="text"
                    value={user}
                    onChange={(e) => setUser(e.target.value)}
                    className="w-full bg-zinc-900 border border-white/5 py-2 pl-10 pr-4 text-sm text-white focus:border-cyan-500/50 outline-none transition-all font-mono"
                    placeholder="User ID"
                  />
                </div>
              </div>

              <div className="space-y-1">
                <label className="text-[10px] font-mono uppercase text-zinc-500 tracking-widest">Código de Acesso</label>
                <div className="relative">
                  <Lock className="absolute left-3 top-1/2 -translate-y-1/2 text-zinc-600" size={14} />
                  <input
                    type="password"
                    value={pass}
                    onChange={(e) => setPass(e.target.value)}
                    className="w-full bg-zinc-900 border border-white/5 py-2 pl-10 pr-4 text-sm text-white focus:border-cyan-500/50 outline-none transition-all font-mono"
                    placeholder="••••••••"
                  />
                </div>
              </div>

              {error && (
                <p className="text-[10px] font-mono text-red-500 uppercase tracking-tighter">{error}</p>
              )}

              <button
                type="submit"
                className="w-full bg-white text-black py-3 text-[11px] font-bold uppercase tracking-[0.3em] hover:bg-cyan-400 transition-colors mt-6"
              >
                Autorizar_Acesso
              </button>
            </form>
          </motion.div>
        </div>
      )}
    </AnimatePresence>
  );
}
