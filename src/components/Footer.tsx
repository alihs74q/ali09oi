import React from 'react';
import { OlivaLogo } from './OlivaLogo';
import { ShieldCheck } from 'lucide-react';

export const Footer: React.FC = () => {
  return (
    <footer className="w-full bg-[#FAF7F2] border-t border-[#3B2219]/10 py-10 px-6 sm:px-12 text-[#3B2219]">
      <div className="max-w-7xl mx-auto flex flex-col sm:flex-row items-center justify-between gap-6">
        <div className="flex flex-col sm:flex-row items-center gap-3">
          <OlivaLogo size="sm" alt="Oliva Coffee" />
          <span className="font-geo text-xs text-[#3B2219]/50 font-normal ml-0 sm:ml-2">
            © {new Date().getFullYear()} Oliva Coffee — From Court to Cup. All rights reserved.
          </span>
        </div>

        <div className="flex items-center gap-5 sm:gap-6 font-geo text-xs font-bold uppercase tracking-wider text-[#3B2219]/70 flex-wrap justify-center">
          <a href="#hero-section" className="hover:text-[#A77958] transition-colors">
            Home
          </a>
          <a href="#menu-section" className="hover:text-[#A77958] transition-colors">
            Menu
          </a>
          <a href="#promotional-banner" className="hover:text-[#A77958] transition-colors">
            New Edition
          </a>
          <a
            href="#admin"
            className="hover:text-[#3B2219] flex items-center gap-1.5 px-2.5 py-1 rounded-lg bg-[#3B2219]/5 hover:bg-[#3B2219]/10 transition-colors text-[11px]"
            title="Open Oliva Cafe Admin Dashboard"
          >
            <ShieldCheck className="w-3.5 h-3.5 text-[#D4AF37]" />
            <span>Admin</span>
          </a>
        </div>
      </div>
    </footer>
  );
};
