import React from 'react';
import { ShieldCheck, Award, CheckCircle } from 'lucide-react';

export interface CEngStampConfig {
  engineerName: string;
  licenseNumber: string;
  institution: string;
  jurisdiction: string;
  stampColor: 'navy' | 'crimson' | 'emerald' | 'gold';
  digitalSignatureText: string;
}

interface CEngDigitalStampProps {
  config: CEngStampConfig;
  verificationCode?: string;
  dateStr?: string;
  size?: 'sm' | 'md' | 'lg';
}

export const CEngDigitalStamp: React.FC<CEngDigitalStampProps> = ({
  config,
  verificationCode = `VERIFIED-${Math.floor(100000 + Math.random() * 900000)}`,
  dateStr = new Date().toLocaleDateString('en-US', { year: 'numeric', month: 'short', day: '2-digit' }),
  size = 'md',
}) => {
  const colorStyles = {
    navy: {
      border: '#1e3a8a',
      text: '#1e3a8a',
      bg: 'bg-blue-50/90',
      svgStroke: '#1e3a8a',
      badgeBg: 'bg-blue-900 text-white',
    },
    crimson: {
      border: '#9f1239',
      text: '#9f1239',
      bg: 'bg-rose-50/90',
      svgStroke: '#9f1239',
      badgeBg: 'bg-rose-900 text-white',
    },
    emerald: {
      border: '#065f46',
      text: '#065f46',
      bg: 'bg-emerald-50/90',
      svgStroke: '#065f46',
      badgeBg: 'bg-emerald-900 text-white',
    },
    gold: {
      border: '#854d0e',
      text: '#854d0e',
      bg: 'bg-amber-50/90',
      svgStroke: '#854d0e',
      badgeBg: 'bg-amber-900 text-white',
    },
  };

  const style = colorStyles[config.stampColor] || colorStyles.navy;

  const dimensionClasses = {
    sm: 'w-48 h-48 text-[9px]',
    md: 'w-64 h-64 text-[10px]',
    lg: 'w-72 h-72 text-xs',
  };

  return (
    <div className={`relative inline-flex flex-col items-center justify-center p-3 rounded-2xl ${style.bg} border-2 border-dashed border-slate-300 dark:border-slate-700 shadow-lg select-none`}>
      {/* Outer Circle Stamp Container */}
      <div className={`relative rounded-full flex flex-col items-center justify-center text-center p-4 border-4 border-double ${dimensionClasses[size]}`} style={{ borderColor: style.border }}>
        {/* Decorative Circular Outer Border Ring */}
        <div className="absolute inset-1 rounded-full border-2 border-dotted opacity-60" style={{ borderColor: style.border }} />

        {/* Top Header Ring Title */}
        <div className="font-extrabold uppercase tracking-widest text-[9px] mb-1 font-mono" style={{ color: style.text }}>
          ★ CHARTERED ENGINEER ★
        </div>

        <div className="text-[8px] font-bold uppercase tracking-wider opacity-80 font-sans mb-1" style={{ color: style.text }}>
          {config.institution || 'INSTITUTION OF CIVIL ENGINEERS'}
        </div>

        {/* Center Divider Line */}
        <div className="w-16 h-0.5 my-1" style={{ backgroundColor: style.border }} />

        {/* Engineer Name & License */}
        <div className="font-black text-xs uppercase tracking-tight font-serif px-2 leading-tight my-0.5" style={{ color: style.text }}>
          {config.engineerName || 'EUR ING JOHN DOE, CENG'}
        </div>

        <div className="font-mono font-bold text-[9px] bg-white/80 px-2 py-0.5 rounded border my-1 shadow-2xs" style={{ color: style.text, borderColor: style.border }}>
          REG. NO: {config.licenseNumber || 'CEng #892014'}
        </div>

        {/* Digital Signature Simulated Script */}
        <div className="font-serif italic font-bold text-sm transform -rotate-6 my-0.5" style={{ color: style.text }}>
          {config.digitalSignatureText || config.engineerName || 'Verified Signature'}
        </div>

        {/* Jurisdiction & Date */}
        <div className="text-[8px] font-bold uppercase tracking-wider font-mono opacity-90 mt-0.5" style={{ color: style.text }}>
          {config.jurisdiction || 'UNITED KINGDOM & GLOBAL'}
        </div>

        <div className="text-[8px] font-mono opacity-75 mt-0.5" style={{ color: style.text }}>
          DATE: {dateStr}
        </div>

        {/* Center Divider Line */}
        <div className="w-16 h-0.5 my-1" style={{ backgroundColor: style.border }} />

        {/* Bottom Ring Title */}
        <div className="font-black uppercase tracking-widest text-[8px] font-mono mt-0.5" style={{ color: style.text }}>
          OFFICIAL DIGITAL SEAL
        </div>
      </div>

      {/* Verification Security Badge Tag */}
      <div className={`mt-2 px-3 py-1 rounded-full font-mono font-bold text-[10px] flex items-center gap-1.5 shadow-sm ${style.badgeBg}`}>
        <ShieldCheck className="w-3.5 h-3.5 text-emerald-400" />
        <span>SECURE ID: {verificationCode}</span>
      </div>
    </div>
  );
};
