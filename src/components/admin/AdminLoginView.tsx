import React, { useState } from 'react';
import { useAdminAuth } from '../../context/AdminAuthContext';
import { Lock, Mail, Key, ShieldCheck, ArrowRight, X, Eye, EyeOff } from 'lucide-react';
import { motion } from 'motion/react';
import { OlivaLogo } from '../OlivaLogo';

interface AdminLoginViewProps {
  onSuccess?: () => void;
  onClose?: () => void;
}

export const AdminLoginView: React.FC<AdminLoginViewProps> = ({ onSuccess, onClose }) => {
  const { login } = useAdminAuth();
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [loading, setLoading] = useState(false);

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);
    setLoading(true);

    setTimeout(() => {
      const result = login(email, password);
      setLoading(false);
      if (result.success) {
        onSuccess?.();
      } else {
        setError(result.message);
      }
    }, 200);
  };

  return (
    <div className="w-full max-w-md mx-auto bg-[#FAF7F2] rounded-3xl p-6 sm:p-8 border border-[#3B2219]/15 shadow-2xl relative overflow-hidden">
      {/* Background Court Texture Accent */}
      <div className="absolute top-0 right-0 w-32 h-32 bg-[#3D4A2B]/10 rounded-full blur-2xl pointer-events-none -mr-10 -mt-10" />

      {/* Close button if in modal */}
      {onClose && (
        <button
          type="button"
          onClick={onClose}
          className="absolute top-4 right-4 p-2 text-[#3B2219]/50 hover:text-[#3B2219] hover:bg-[#3B2219]/10 rounded-full transition-colors cursor-pointer"
        >
          <X className="w-5 h-5" />
        </button>
      )}

      {/* Authentic Brand Emblem & Title */}
      <div className="flex flex-col items-center text-center mb-6">
        <div className="mb-2">
          <OlivaLogo size="md" alt="Oliva Coffee" />
        </div>
        <div className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-[#3B2219]/5 border border-[#3B2219]/10 mt-1 mb-1">
          <Lock className="w-3 h-3 text-[#D4AF37]" />
          <span className="font-geo font-bold text-[10px] text-[#3B2219] uppercase tracking-widest">
            Protected Admin Portal
          </span>
        </div>
        <p className="font-geo text-xs text-[#3B2219]/70 mt-1 max-w-xs">
          Enter authorized administrative credentials to access menu configuration and store settings.
        </p>
      </div>

      {error && (
        <motion.div
          initial={{ opacity: 0, y: -6 }}
          animate={{ opacity: 1, y: 0 }}
          className="mb-4 p-3 rounded-xl bg-red-50 border border-red-200 text-red-700 text-xs font-geo flex items-center gap-2"
        >
          <span className="w-2 h-2 rounded-full bg-red-500 shrink-0" />
          <span>{error}</span>
        </motion.div>
      )}

      {/* Form */}
      <form onSubmit={handleSubmit} className="space-y-4">
        <div>
          <label className="block font-geo font-bold text-xs uppercase tracking-wider text-[#3B2219] mb-1.5">
            Admin Email
          </label>
          <div className="relative">
            <div className="absolute inset-y-0 left-0 pl-3.5 flex items-center pointer-events-none text-[#3B2219]/40">
              <Mail className="w-4 h-4" />
            </div>
            <input
              type="email"
              required
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              placeholder="admin@oliva.cafe"
              autoComplete="username"
              className="w-full pl-10 pr-4 py-2.5 bg-white rounded-xl border border-[#3B2219]/15 text-[#3B2219] placeholder-[#3B2219]/35 font-geo text-sm focus:outline-hidden focus:ring-2 focus:ring-[#3B2219] focus:border-transparent transition-all shadow-2xs"
            />
          </div>
        </div>

        <div>
          <label className="block font-geo font-bold text-xs uppercase tracking-wider text-[#3B2219] mb-1.5">
            Admin Password
          </label>
          <div className="relative">
            <div className="absolute inset-y-0 left-0 pl-3.5 flex items-center pointer-events-none text-[#3B2219]/40">
              <Key className="w-4 h-4" />
            </div>
            <input
              type={showPassword ? 'text' : 'password'}
              required
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              placeholder="••••••••"
              autoComplete="current-password"
              className="w-full pl-10 pr-11 py-2.5 bg-white rounded-xl border border-[#3B2219]/15 text-[#3B2219] placeholder-[#3B2219]/35 font-geo text-sm focus:outline-hidden focus:ring-2 focus:ring-[#3B2219] focus:border-transparent transition-all shadow-2xs"
            />
            <button
              type="button"
              onClick={() => setShowPassword(!showPassword)}
              className="absolute inset-y-0 right-0 pr-3.5 flex items-center text-[#3B2219]/40 hover:text-[#3B2219] cursor-pointer"
            >
              {showPassword ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
            </button>
          </div>
        </div>

        {/* Sign In Button */}
        <button
          type="submit"
          disabled={loading}
          className="w-full py-3 px-4 bg-[#3B2219] hover:bg-[#27140e] text-white rounded-xl font-geo font-black text-xs uppercase tracking-widest flex items-center justify-center gap-2 shadow-md hover:shadow-lg transition-all cursor-pointer hover:scale-[1.01] active:scale-[0.99] disabled:opacity-70 mt-3"
        >
          {loading ? (
            <span>Authenticating...</span>
          ) : (
            <>
              <ShieldCheck className="w-4 h-4 text-[#D4AF37]" />
              <span>Sign In to Dashboard</span>
              <ArrowRight className="w-4 h-4 ml-auto" />
            </>
          )}
        </button>
      </form>
    </div>
  );
};
