import React, { useState } from 'react';
import { UserRole, BorrowerProfile, LoanApplication, LoanOffer } from './types';
import { MOCK_BORROWER, MOCK_OFFERS } from './constants';
import Onboarding from './components/Onboarding';
import BorrowerDashboard from './components/BorrowerDashboard';
import LenderPortal from './components/LenderPortal';
import { LayoutDashboard, Users, Settings, LogOut } from 'lucide-react';

const App: React.FC = () => {
  // State management for simplified routing
  const [role, setRole] = useState<UserRole | null>(null);
  const [borrowerProfile, setBorrowerProfile] = useState<BorrowerProfile>(MOCK_BORROWER);
  const [loanApplications, setLoanApplications] = useState<LoanApplication[]>([]);

  const handleOnboardingComplete = (lang: string) => {
    setBorrowerProfile(prev => ({ ...prev, consentGiven: true, language: lang }));
    setRole(UserRole.BORROWER);
  };

  const handleApplyLoan = (offer: LoanOffer, emi: number) => {
    const newApplication: LoanApplication = {
      id: `app_${Date.now()}`,
      borrowerId: borrowerProfile.id,
      borrowerName: borrowerProfile.name,
      offer: offer,
      status: 'PENDING_LENDER_ACTION',
      appliedAt: new Date().toISOString(),
      emiAmount: emi
    };
    setLoanApplications(prev => [...prev, newApplication]);
  };

  const handleUpdateApplicationStatus = (appId: string, status: 'APPROVED' | 'REJECTED') => {
    setLoanApplications(prev => prev.map(app => 
      app.id === appId ? { ...app, status } : app
    ));
  };

  const Navbar = () => (
    <nav className="fixed bottom-0 left-0 w-full bg-white border-t border-gray-200 py-3 px-6 flex justify-between items-center z-40 md:top-0 md:bottom-auto md:h-16 md:px-10">
      <div className="text-xl font-bold text-emerald-700 flex items-center">
        ArthNiti
      </div>
      
      {/* Desktop Menu */}
      <div className="hidden md:flex space-x-8">
        <button 
            onClick={() => setRole(UserRole.BORROWER)}
            className={`${role === UserRole.BORROWER ? 'text-emerald-600' : 'text-gray-500'} font-medium`}>
            Borrower
        </button>
        <button 
            onClick={() => setRole(UserRole.LENDER)}
            className={`${role === UserRole.LENDER ? 'text-emerald-600' : 'text-gray-500'} font-medium`}>
            Lender
            {loanApplications.filter(a => a.status === 'PENDING_LENDER_ACTION').length > 0 && (
              <span className="ml-2 bg-red-500 text-white text-xs px-2 py-0.5 rounded-full">
                {loanApplications.filter(a => a.status === 'PENDING_LENDER_ACTION').length}
              </span>
            )}
        </button>
      </div>

      {/* Mobile Icons */}
      <div className="flex md:hidden w-full justify-between max-w-xs mx-auto">
        <button onClick={() => setRole(UserRole.BORROWER)} className={`flex flex-col items-center ${role === UserRole.BORROWER ? 'text-emerald-600' : 'text-gray-400'}`}>
          <LayoutDashboard size={24} />
          <span className="text-[10px] mt-1">Home</span>
        </button>
        <button onClick={() => setRole(UserRole.LENDER)} className={`relative flex flex-col items-center ${role === UserRole.LENDER ? 'text-emerald-600' : 'text-gray-400'}`}>
          <Users size={24} />
          <span className="text-[10px] mt-1">Lender</span>
          {loanApplications.filter(a => a.status === 'PENDING_LENDER_ACTION').length > 0 && (
              <span className="absolute top-0 right-2 w-2 h-2 bg-red-500 rounded-full"></span>
          )}
        </button>
        <button className="flex flex-col items-center text-gray-400">
          <Settings size={24} />
          <span className="text-[10px] mt-1">Settings</span>
        </button>
      </div>
      
      <button 
        onClick={() => { setRole(null); setBorrowerProfile(prev => ({ ...prev, consentGiven: false })); }}
        className="hidden md:block text-gray-500 hover:text-red-500">
        <LogOut size={20} />
      </button>
    </nav>
  );

  return (
    <div className="min-h-screen bg-gray-50 text-gray-900 font-sans">
      {!role ? (
        <div className="h-screen w-full bg-white">
            <Onboarding onComplete={handleOnboardingComplete} />
            
            {/* Dev bypass for Lender view */}
            <div className="absolute top-4 right-4">
                <button onClick={() => setRole(UserRole.LENDER)} className="text-xs text-gray-300 hover:text-gray-500">
                    Dev: Lender View
                </button>
            </div>
        </div>
      ) : (
        <>
          <main className="max-w-4xl mx-auto p-4 pt-6 md:pt-24 pb-24">
            {role === UserRole.BORROWER && (
              <BorrowerDashboard 
                profile={borrowerProfile} 
                offers={MOCK_OFFERS}
                onApplyLoan={handleApplyLoan}
                existingApplications={loanApplications}
              />
            )}
            {role === UserRole.LENDER && (
              <LenderPortal 
                borrower={borrowerProfile} 
                applications={loanApplications}
                onUpdateStatus={handleUpdateApplicationStatus}
              />
            )}
          </main>
          <Navbar />
        </>
      )}
    </div>
  );
};

export default App;
