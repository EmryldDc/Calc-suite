import React, { useState } from 'react';
import { CEngDigitalStamp, CEngStampConfig } from './CEngDigitalStamp';
import {
  Award,
  CreditCard,
  CheckCircle2,
  Sparkles,
  X,
  ShieldCheck,
  Zap,
  DollarSign,
  PlusCircle,
  FileCheck2,
  ChevronRight,
  Settings,
  Layers,
  Lock,
} from 'lucide-react';

interface StampedCreditsModalProps {
  isOpen: boolean;
  onClose: () => void;
  credits: number;
  onAddCredits: (amount: number) => void;
  stampConfig: CEngStampConfig;
  onUpdateStampConfig: (config: CEngStampConfig) => void;
}

export const StampedCreditsModal: React.FC<StampedCreditsModalProps> = ({
  isOpen,
  onClose,
  credits,
  onAddCredits,
  stampConfig,
  onUpdateStampConfig,}) => {
  const [activeTab, setActiveTab] = useState<'purchase' | 'customize'>('purchase');
  const [selectedTier, setSelectedTier] = useState<number>(3); // Default 3 credits intro pack ($21)
  const [isProcessingPayment, setIsProcessingPayment] = useState(false);
  const [paymentSuccess, setPaymentSuccess] = useState(false);

  // Price helper based on user tiers
  const getTierPrice = (tier: number) => {
    if (tier === 1) return 7; // Individual credit: $7
    if (tier === 3) return 15; // First 3 pack: 3 credits @ $5/each = $15
    if (tier === 12) return 120; // Professional pack: 12 credits @ $10/each = $120
    return tier * 7;
  };

  // Card payment form state
  const [cardNumber, setCardNumber] = useState('4242 •••• •••• 4242');
  const [cardExpiry, setCardExpiry] = useState('12/28');
  const [cardCvc, setCardCvc] = useState('888');

  // Stamp Config Edit state
  const [formConfig, setFormConfig] = useState<CEngStampConfig>(stampConfig);

  if (!isOpen) return null;

  const handleBuyCredits = (amount: number) => {
    setIsProcessingPayment(true);
    setTimeout(() => {
      onAddCredits(amount);
      setIsProcessingPayment(false);
      setPaymentSuccess(true);
      setTimeout(() => {
        setPaymentSuccess(false);
      }, 3000);
    }, 1200);
  };

  const handleSaveStamp = (e: React.FormEvent) => {
    e.preventDefault();
    onUpdateStampConfig(formConfig);
    alert('Chartered Engineer Stamp details saved successfully!');
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-950/80 backdrop-blur-sm animate-fadeIn">
      <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-3xl shadow-2xl w-full max-w-3xl overflow-hidden flex flex-col max-h-[90vh]">
        {/* Modal Header */}
        <div className="bg-gradient-to-r from-slate-900 via-indigo-950 to-slate-900 text-white p-5 px-6 flex items-center justify-between border-b border-indigo-900/50 shrink-0">
          <div className="flex items-center gap-3">
            <div className="p-2.5 rounded-2xl bg-gradient-to-tr from-amber-500 to-indigo-600 text-white shadow-lg">
              <Award className="w-6 h-6" />
            </div>
            <div>
              <div className="flex items-center gap-2">
                <h3 className="text-base font-extrabold text-white tracking-wide">
                  Chartered Engineer (C.Eng) Stamped Reports & Credits
                </h3>
                <span className="text-[10px] font-mono font-bold uppercase bg-amber-500/20 text-amber-300 border border-amber-500/40 px-2 py-0.5 rounded-full">
                  Verified Seal
                </span>
              </div>
              <p className="text-xs text-slate-300 flex items-center gap-2">
                <span>Certified Calculation Sign-Offs</span>
                <span className="text-emerald-400 font-mono font-bold">
                  • Balance: {credits} Credit{credits !== 1 ? 's' : ''}
                </span>
              </p>
            </div>
          </div>

          <button
            onClick={onClose}
            className="p-2 rounded-xl text-slate-400 hover:text-white hover:bg-slate-800 transition cursor-pointer"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Tab Switcher Bar */}
        <div className="flex items-center border-b border-slate-200 dark:border-slate-800 bg-slate-50 dark:bg-slate-950/50 p-1.5 px-6 shrink-0 gap-2">
          <button
            onClick={() => setActiveTab('purchase')}
            className={`flex-1 py-2 rounded-xl text-xs font-bold transition flex items-center justify-center gap-2 cursor-pointer ${
              activeTab === 'purchase'
                ? 'bg-indigo-600 text-white shadow-md'
                : 'text-slate-600 dark:text-slate-400 hover:text-slate-900 dark:hover:text-slate-100'
            }`}
          >
            <CreditCard className="w-4 h-4" />
            <span>Buy Stamped PDF Credits ({credits} Available)</span>
          </button>

          <button
            onClick={() => setActiveTab('customize')}
            className={`flex-1 py-2 rounded-xl text-xs font-bold transition flex items-center justify-center gap-2 cursor-pointer ${
              activeTab === 'customize'
                ? 'bg-indigo-600 text-white shadow-md'
                : 'text-slate-600 dark:text-slate-400 hover:text-slate-900 dark:hover:text-slate-100'
            }`}
          >
            <Settings className="w-4 h-4" />
            <span>Configure C.Eng Digital Seal & Stamp</span>
          </button>
        </div>

        {/* Modal Body */}
        <div className="p-6 overflow-y-auto space-y-6 flex-1">
          {paymentSuccess && (
            <div className="p-4 rounded-2xl bg-emerald-500/15 border border-emerald-500/40 text-emerald-800 dark:text-emerald-300 flex items-center gap-3 animate-slideDown">
              <CheckCircle2 className="w-6 h-6 text-emerald-500 shrink-0" />
              <div>
                <h4 className="font-bold text-xs">Payment Successful! Credits Added.</h4>
                <p className="text-[11px] opacity-90">
                  Your balance has been updated. You can now generate certified C.Eng stamped reports.
                </p>
              </div>
            </div>
          )}

          {activeTab === 'purchase' ? (
            <div className="space-y-6">
              {/* Credit Pricing Tiers Grid */}
              <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
                {/* Tier 1: Individual Stamp ($7) */}
                <div
                  onClick={() => setSelectedTier(1)}
                  className={`p-4 rounded-2xl border-2 transition cursor-pointer flex flex-col justify-between space-y-3 relative ${
                    selectedTier === 1
                      ? 'border-indigo-600 bg-indigo-50/50 dark:bg-indigo-950/40 ring-2 ring-indigo-500/30'
                      : 'border-slate-200 dark:border-slate-800 hover:border-slate-300 dark:hover:border-slate-700 bg-white dark:bg-slate-900'
                  }`}
                >
                  <div className="space-y-1">
                    <span className="text-[10px] font-mono font-bold uppercase text-slate-400">
                      Individual
                    </span>
                    <h4 className="text-sm font-extrabold text-slate-900 dark:text-slate-100">
                      1 Stamped Credit
                    </h4>
                    <p className="text-[11px] text-slate-500 dark:text-slate-400">
                      Single official C.Eng certified structural report sign-off.
                    </p>
                  </div>

                  <div className="pt-2 border-t border-slate-200 dark:border-slate-800 flex items-baseline gap-1">
                    <span className="text-2xl font-black text-slate-900 dark:text-slate-100">$7</span>
                    <span className="text-[11px] text-slate-400 font-mono">/ credit</span>
                  </div>
                </div>

                {/* Tier 2: Intro 3-Pack (First 3 @ $5/ea = $15) */}
                <div
                  onClick={() => setSelectedTier(3)}
                  className={`p-4 rounded-2xl border-2 transition cursor-pointer flex flex-col justify-between space-y-3 relative ${
                    selectedTier === 3
                      ? 'border-amber-500 bg-amber-50/40 dark:bg-amber-950/30 ring-2 ring-amber-500/40'
                      : 'border-slate-200 dark:border-slate-800 hover:border-slate-300 dark:hover:border-slate-700 bg-white dark:bg-slate-900'
                  }`}
                >
                  <span className="absolute -top-3 right-4 text-[9px] font-black uppercase tracking-wider bg-gradient-to-r from-amber-500 to-orange-500 text-white px-2.5 py-0.5 rounded-full shadow-md">
                    INTRO OFFER - $5/CREDIT
                  </span>

                  <div className="space-y-1">
                    <span className="text-[10px] font-mono font-bold uppercase text-amber-600 dark:text-amber-400">
                      First 3 Pack
                    </span>
                    <h4 className="text-sm font-extrabold text-slate-900 dark:text-slate-100">
                      3 Stamped Credits
                    </h4>
                    <p className="text-[11px] text-slate-500 dark:text-slate-400">
                      Introductory rate for first 3 calculations ($5 each).
                    </p>
                  </div>

                  <div className="pt-2 border-t border-slate-200 dark:border-slate-800 flex items-baseline gap-1">
                    <span className="text-2xl font-black text-slate-900 dark:text-slate-100">$15</span>
                    <span className="text-[11px] text-slate-400 font-mono">($5.00 / report)</span>
                  </div>
                </div>

                {/* Tier 3: Professional Pack (12 Credits @ $10/ea = $120) */}
                <div
                  onClick={() => setSelectedTier(12)}
                  className={`p-4 rounded-2xl border-2 transition cursor-pointer flex flex-col justify-between space-y-3 relative ${
                    selectedTier === 12
                      ? 'border-indigo-600 bg-indigo-50/50 dark:bg-indigo-950/40 ring-2 ring-indigo-500/30'
                      : 'border-slate-200 dark:border-slate-800 hover:border-slate-300 dark:hover:border-slate-700 bg-white dark:bg-slate-900'
                  }`}
                >
                  <span className="absolute -top-3 right-4 text-[9px] font-black uppercase tracking-wider bg-gradient-to-r from-indigo-600 to-violet-600 text-white px-2.5 py-0.5 rounded-full shadow-md">
                    PROFESSIONAL PACK — 12 CREDITS
                  </span>

                  <div className="space-y-1">
                    <span className="text-[10px] font-mono font-bold uppercase text-indigo-500">
                      Professional Firm
                    </span>
                    <h4 className="text-sm font-extrabold text-slate-900 dark:text-slate-100">
                      12 Stamped Credits
                    </h4>
                    <p className="text-[11px] text-slate-500 dark:text-slate-400">
                      Bulk package for active engineering practices ($10 each).
                    </p>
                  </div>

                  <div className="pt-2 border-t border-slate-200 dark:border-slate-800 flex items-baseline gap-1">
                    <span className="text-2xl font-black text-slate-900 dark:text-slate-100">$120</span>
                    <span className="text-[11px] text-slate-400 font-mono">($10.00 / report)</span>
                  </div>
                </div>
              </div>

              {/* Checkout Form Box */}
              <div className="p-5 rounded-2xl bg-slate-50 dark:bg-slate-800/60 border border-slate-200 dark:border-slate-800 space-y-4">
                <div className="flex items-center justify-between border-b border-slate-200 dark:border-slate-700 pb-3">
                  <div className="flex items-center gap-2 text-xs font-bold text-slate-900 dark:text-slate-100">
                    <CreditCard className="w-4 h-4 text-indigo-500" />
                    <span>Secure Checkout — Add {selectedTier} Report Credits</span>
                  </div>
                  <span className="text-xs font-black text-indigo-600 dark:text-indigo-400 font-mono">
                    Total: ${getTierPrice(selectedTier)}.00
                  </span>
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                  <div className="sm:col-span-2 space-y-1">
                    <label className="text-[10px] font-bold uppercase text-slate-500">Card Number</label>
                    <input
                      type="text"
                      value={cardNumber}
                      onChange={(e) => setCardNumber(e.target.value)}
                      className="w-full bg-white dark:bg-slate-900 border border-slate-300 dark:border-slate-700 rounded-xl p-2.5 text-xs font-mono text-slate-900 dark:text-slate-100"
                    />
                  </div>
                  <div className="space-y-1">
                    <label className="text-[10px] font-bold uppercase text-slate-500">Expiry / CVC</label>
                    <div className="flex gap-2">
                      <input
                        type="text"
                        value={cardExpiry}
                        onChange={(e) => setCardExpiry(e.target.value)}
                        className="w-1/2 bg-white dark:bg-slate-900 border border-slate-300 dark:border-slate-700 rounded-xl p-2.5 text-xs font-mono text-slate-900 dark:text-slate-100 text-center"
                      />
                      <input
                        type="text"
                        value={cardCvc}
                        onChange={(e) => setCardCvc(e.target.value)}
                        className="w-1/2 bg-white dark:bg-slate-900 border border-slate-300 dark:border-slate-700 rounded-xl p-2.5 text-xs font-mono text-slate-900 dark:text-slate-100 text-center"
                      />
                    </div>
                  </div>
                </div>

                <div className="flex flex-wrap items-center justify-between gap-3 pt-2">
                  <div className="flex items-center gap-1.5 text-[11px] text-slate-500">
                    <Lock className="w-3.5 h-3.5 text-emerald-500" />
                    <span>256-bit SSL Encrypted & Instant Credit Top-Up</span>
                  </div>

                  <div className="flex items-center gap-2">
                    <button
                      onClick={() => handleBuyCredits(selectedTier)}
                      disabled={isProcessingPayment}
                      className="px-5 py-2.5 rounded-xl bg-gradient-to-r from-indigo-600 to-purple-600 hover:from-indigo-700 hover:to-purple-700 text-white font-bold text-xs transition shadow-md disabled:opacity-50 flex items-center gap-2 cursor-pointer"
                    >
                      {isProcessingPayment ? (
                        <>
                          <Zap className="w-4 h-4 animate-spin" />
                          <span>Processing Payment...</span>
                        </>
                      ) : (
                        <>
                          <ShieldCheck className="w-4 h-4" />
                          <span>Pay ${selectedTier === 1 ? '15' : selectedTier === 5 ? '49' : '149'} & Top Up</span>
                        </>
                      )}
                    </button>

                    <button
                      onClick={() => onAddCredits(3)}
                      className="px-3 py-2.5 rounded-xl bg-slate-200 dark:bg-slate-700 hover:bg-slate-300 dark:hover:bg-slate-600 text-slate-700 dark:text-slate-200 font-bold text-[11px] transition cursor-pointer"
                      title="Add 3 Demo Credits for testing"
                    >
                      +3 Demo Credits
                    </button>
                  </div>
                </div>
              </div>
            </div>
          ) : (
            <div className="grid grid-cols-1 md:grid-cols-2 gap-6 items-start">
              {/* Form Controls */}
              <form onSubmit={handleSaveStamp} className="space-y-4">
                <h4 className="text-xs font-bold uppercase tracking-wider text-slate-500">
                  Seal & Stamp Registration Form
                </h4>

                <div className="space-y-1">
                  <label className="text-[11px] font-bold text-slate-700 dark:text-slate-300">
                    Chartered / PE Engineer Full Name
                  </label>
                  <input
                    type="text"
                    value={formConfig.engineerName}
                    onChange={(e) => setFormConfig({ ...formConfig, engineerName: e.target.value })}
                    className="w-full bg-slate-50 dark:bg-slate-800 border border-slate-300 dark:border-slate-700 rounded-xl p-2.5 text-xs text-slate-900 dark:text-slate-100 font-semibold"
                    required
                  />
                </div>

                <div className="space-y-1">
                  <label className="text-[11px] font-bold text-slate-700 dark:text-slate-300">
                    License / Registration Number
                  </label>
                  <input
                    type="text"
                    value={formConfig.licenseNumber}
                    onChange={(e) => setFormConfig({ ...formConfig, licenseNumber: e.target.value })}
                    className="w-full bg-slate-50 dark:bg-slate-800 border border-slate-300 dark:border-slate-700 rounded-xl p-2.5 text-xs text-slate-900 dark:text-slate-100 font-mono"
                    required
                  />
                </div>

                <div className="space-y-1">
                  <label className="text-[11px] font-bold text-slate-700 dark:text-slate-300">
                    Engineering Institution / Board
                  </label>
                  <input
                    type="text"
                    value={formConfig.institution}
                    onChange={(e) => setFormConfig({ ...formConfig, institution: e.target.value })}
                    className="w-full bg-slate-50 dark:bg-slate-800 border border-slate-300 dark:border-slate-700 rounded-xl p-2.5 text-xs text-slate-900 dark:text-slate-100"
                    required
                  />
                </div>

                <div className="grid grid-cols-2 gap-3">
                  <div className="space-y-1">
                    <label className="text-[11px] font-bold text-slate-700 dark:text-slate-300">
                      Jurisdiction
                    </label>
                    <input
                      type="text"
                      value={formConfig.jurisdiction}
                      onChange={(e) => setFormConfig({ ...formConfig, jurisdiction: e.target.value })}
                      className="w-full bg-slate-50 dark:bg-slate-800 border border-slate-300 dark:border-slate-700 rounded-xl p-2.5 text-xs text-slate-900 dark:text-slate-100"
                    />
                  </div>

                  <div className="space-y-1">
                    <label className="text-[11px] font-bold text-slate-700 dark:text-slate-300">
                      Stamp Ink Color
                    </label>
                    <select
                      value={formConfig.stampColor}
                      onChange={(e) =>
                        setFormConfig({
                          ...formConfig,
                          stampColor: e.target.value as any,
                        })
                      }
                      className="w-full bg-slate-50 dark:bg-slate-800 border border-slate-300 dark:border-slate-700 rounded-xl p-2.5 text-xs text-slate-900 dark:text-slate-100 font-bold"
                    >
                      <option value="navy">Navy Blue</option>
                      <option value="crimson">Crimson Red</option>
                      <option value="emerald">Emerald Green</option>
                      <option value="gold">Royal Gold</option>
                    </select>
                  </div>
                </div>

                <div className="space-y-1">
                  <label className="text-[11px] font-bold text-slate-700 dark:text-slate-300">
                    Digital Signature Script
                  </label>
                  <input
                    type="text"
                    value={formConfig.digitalSignatureText}
                    onChange={(e) => setFormConfig({ ...formConfig, digitalSignatureText: e.target.value })}
                    className="w-full bg-slate-50 dark:bg-slate-800 border border-slate-300 dark:border-slate-700 rounded-xl p-2.5 text-xs text-slate-900 dark:text-slate-100 font-serif italic font-bold"
                  />
                </div>

                <button
                  type="submit"
                  className="w-full py-2.5 rounded-xl bg-indigo-600 hover:bg-indigo-700 text-white font-bold text-xs transition shadow-md cursor-pointer flex items-center justify-center gap-2"
                >
                  <CheckCircle2 className="w-4 h-4" />
                  <span>Save Stamp Credentials</span>
                </button>
              </form>

              {/* Stamp Live Preview Column */}
              <div className="p-5 rounded-2xl bg-slate-100 dark:bg-slate-950/80 border border-slate-200 dark:border-slate-800 flex flex-col items-center justify-center space-y-4">
                <h4 className="text-xs font-bold uppercase tracking-wider text-slate-500 font-mono">
                  Live C.Eng Digital Seal Preview
                </h4>

                <CEngDigitalStamp config={formConfig} size="md" />

                <p className="text-[11px] text-slate-500 text-center italic max-w-xs leading-snug">
                  This official digital seal will be automatically embedded into exported calculation report PDFs upon spending 1 report credit.
                </p>
              </div>
            </div>
          )}
        </div>
      </div>
    </div>
  );
};
