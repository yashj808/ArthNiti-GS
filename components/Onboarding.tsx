import React, { useState } from 'react';
import { Smartphone, CheckCircle, Lock } from 'lucide-react';
import { LANGUAGES } from '../constants';

interface OnboardingProps {
  onComplete: (lang: string) => void;
}

const Onboarding: React.FC<OnboardingProps> = ({ onComplete }) => {
  const [step, setStep] = useState(1);
  const [selectedLang, setSelectedLang] = useState('en');

  const handleConsent = () => {
    // Simulate AA connection delay
    setTimeout(() => {
        setStep(2);
        setTimeout(() => {
            onComplete(selectedLang);
        }, 1500);
    }, 1000);
  };

  return (
    <div className="flex flex-col h-full justify-center items-center p-6 text-center">
      <div className="mb-8 bg-emerald-100 p-4 rounded-full">
        <Smartphone size={48} className="text-emerald-600" />
      </div>
      
      {step === 1 ? (
        <>
          <h1 className="text-2xl font-bold text-gray-900 mb-2">Welcome to ArthNiti</h1>
          <p className="text-gray-600 mb-8 max-w-xs">
            Unlock credit using your UPI and bill payment history. Safe, secure, and approved by RBI Account Aggregator.
          </p>

          <div className="w-full max-w-xs mb-6 text-left">
            <label className="block text-sm font-medium text-gray-700 mb-2">Select Language / भाषा</label>
            <div className="grid grid-cols-3 gap-2">
              {LANGUAGES.map((lang) => (
                <button
                  key={lang.code}
                  onClick={() => setSelectedLang(lang.code)}
                  className={`p-2 rounded border text-sm ${
                    selectedLang === lang.code 
                      ? 'bg-emerald-600 text-white border-emerald-600' 
                      : 'bg-white text-gray-600 border-gray-300'
                  }`}
                >
                  {lang.name}
                </button>
              ))}
            </div>
          </div>

          <button 
            onClick={handleConsent}
            className="w-full max-w-xs bg-slate-900 text-white py-3 rounded-xl font-semibold shadow-lg hover:bg-slate-800 transition flex items-center justify-center"
          >
            <Lock size={18} className="mr-2" />
            Connect Securely
          </button>
          
          <p className="text-xs text-gray-400 mt-4">
            By clicking connect, you agree to fetch financial data via Sahamati AA ecosystem.
          </p>
        </>
      ) : (
        <div className="animate-pulse flex flex-col items-center">
            <CheckCircle size={64} className="text-emerald-500 mb-4" />
            <h2 className="text-xl font-semibold text-gray-800">Verifying Consent...</h2>
            <p className="text-sm text-gray-500">Fetching UPI transactions securely</p>
        </div>
      )}
    </div>
  );
};

export default Onboarding;
