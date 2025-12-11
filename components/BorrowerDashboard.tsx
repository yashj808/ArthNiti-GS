import React, { useEffect, useState } from 'react';
import { BorrowerProfile, LoanOffer, InsuranceRecommendation, MTSResult, BehaviouralResult, VerificationResult, LoanApplication } from '../types';
import { runFullAnalysisPipeline } from '../services/geminiService';
import { BarChart, Bar, XAxis, Tooltip, ResponsiveContainer, Cell } from 'recharts';
import { ShieldCheck, TrendingUp, AlertTriangle, IndianRupee, Umbrella, CheckCircle, Activity, Loader2, Circle, ScrollText, CalendarCheck, Lock, X } from 'lucide-react';
import VoiceAssistant from './VoiceAssistant';

interface BorrowerDashboardProps {
  profile: BorrowerProfile;
  offers: LoanOffer[]; // Fallback offers
  onApplyLoan: (offer: LoanOffer, emi: number) => void;
  existingApplications: LoanApplication[];
}

const LOADING_STEPS = [
  "Verifying KYC & Identity",
  "Cross-verifying Income",
  "Analyzing Behavioural Patterns",
  "Generating MTS Score",
  "Matching Loan Offers"
];

const BorrowerDashboard: React.FC<BorrowerDashboardProps> = ({ profile, offers: initialOffers, onApplyLoan, existingApplications }) => {
  const [data, setData] = useState<any>(null);
  const [loading, setLoading] = useState(true);
  const [loadingStep, setLoadingStep] = useState(0);
  const [speakTrigger, setSpeakTrigger] = useState(false);
  const [spokenText, setSpokenText] = useState("");

  // Application Flow State
  const [selectedOffer, setSelectedOffer] = useState<LoanOffer | null>(null);
  const [applyStep, setApplyStep] = useState<'IDLE' | 'LEGAL' | 'REPAYMENT' | 'SUCCESS'>('IDLE');
  const [legalConsents, setLegalConsents] = useState({ kfs: false, esign: false });

  useEffect(() => {
    const runAgents = async () => {
      // Only run if we don't have data yet
      if (data) return; 

      setLoading(true);
      setLoadingStep(0);

      if (profile.consentGiven) {
        // Start timer to advance steps every 1 second (total 5 seconds for 5 steps)
        const stepInterval = setInterval(() => {
            setLoadingStep(prev => {
                if (prev < LOADING_STEPS.length) return prev + 1;
                return prev;
            });
        }, 1000);

        // Run the actual analysis
        const results = await runFullAnalysisPipeline(profile);
        
        // Wait for the animation to complete (min 5 seconds)
        await new Promise(resolve => setTimeout(resolve, 5000));
        
        clearInterval(stepInterval);
        setLoadingStep(LOADING_STEPS.length);

        setData(results);

        // Construct voice message from agent outputs
        const score = results.mts?.score || 300;
        const loanCount = results.loans?.length || 0;
        const welcomeMsg = profile.language === 'hi' 
          ? `नमस्ते ${profile.name}. आपका अर्थ-नीति स्कोर ${score} है। हमने आपके लिए ${loanCount} ऋण प्रस्ताव ढूंढे हैं।`
          : `Hello ${profile.name}. Your ArthNiti score is ${score}. We found ${loanCount} loan offers for you.`;
        
        setSpokenText(welcomeMsg);
        setSpeakTrigger(true);
      }
      setLoading(false);
    };

    runAgents();
  }, [profile, data]);

  // Aggregate data for chart
  const chartData = [
    { name: 'Credits', amount: profile.transactions.filter(t => t.type === 'CREDIT').reduce((acc, t) => acc + t.amount, 0) },
    { name: 'Debits', amount: profile.transactions.filter(t => t.type === 'DEBIT').reduce((acc, t) => acc + t.amount, 0) },
  ];

  // Helper to calculate EMI
  const calculateEMI = (principal: number, rate: number, months: number) => {
    const r = rate / 12 / 100;
    const emi = principal * r * Math.pow(1 + r, months) / (Math.pow(1 + r, months) - 1);
    return Math.round(emi);
  };

  const handleApplyClick = (offer: LoanOffer) => {
    setSelectedOffer(offer);
    setApplyStep('LEGAL');
    setLegalConsents({ kfs: false, esign: false });
  };

  const submitApplication = () => {
    if (selectedOffer) {
      const emi = calculateEMI(selectedOffer.amount, selectedOffer.interestRate, selectedOffer.tenureMonths);
      onApplyLoan(selectedOffer, emi);
      setApplyStep('SUCCESS');
    }
  };

  // --- Render Loading Screen ---
  if (loading) {
    return (
      <div className="flex flex-col items-center justify-center h-full p-8 min-h-[60vh]">
        <div className="relative mb-8">
            <div className="w-12 h-12 rounded-full border-2 border-emerald-100"></div>
            <div className="absolute top-0 left-0 w-12 h-12 rounded-full border-t-2 border-emerald-500 animate-spin"></div>
        </div>
        <h3 className="text-xl font-bold text-gray-800 mb-8">ArthNiti AI Agents Working...</h3>
        <div className="flex flex-col items-start space-y-4 w-72">
          {LOADING_STEPS.map((step, index) => {
            const isCompleted = index < loadingStep;
            const isCurrent = index === loadingStep;
            return (
              <div key={index} className={`flex items-center transition-opacity duration-500 ${isCompleted || isCurrent ? 'opacity-100' : 'opacity-40'}`}>
                <div className="mr-3">
                    {isCompleted ? <CheckCircle size={20} className="text-emerald-500" /> : isCurrent ? <Loader2 size={20} className="text-emerald-600 animate-spin" /> : <Circle size={20} className="text-gray-300" />}
                </div>
                <span className={`text-sm font-medium ${isCompleted ? 'text-gray-700' : 'text-gray-500'}`}>{step}</span>
              </div>
            );
          })}
        </div>
      </div>
    );
  }

  const mts: MTSResult = data?.mts;
  const behavioural: BehaviouralResult = data?.behavioural;
  const verification: VerificationResult = data?.verification;
  const insurance: InsuranceRecommendation[] = data?.insurance || [];
  const loanOffers: LoanOffer[] = data?.loans && data.loans.length > 0 ? data.loans : initialOffers;

  // --- Application Modal Content ---
  const renderApplicationModal = () => {
    if (!selectedOffer || applyStep === 'IDLE') return null;

    const emi = calculateEMI(selectedOffer.amount, selectedOffer.interestRate, selectedOffer.tenureMonths);
    const totalRepayment = emi * selectedOffer.tenureMonths;

    return (
      <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/60 backdrop-blur-sm animate-in fade-in">
        <div className="bg-white rounded-2xl w-full max-w-md shadow-2xl overflow-hidden flex flex-col max-h-[90vh]">
          
          {/* Header */}
          <div className="bg-emerald-600 p-4 text-white flex justify-between items-center">
             <h3 className="font-bold text-lg">
                {applyStep === 'LEGAL' && 'Legal & Compliance'}
                {applyStep === 'REPAYMENT' && 'Repayment Plan'}
                {applyStep === 'SUCCESS' && 'Application Submitted'}
             </h3>
             {applyStep !== 'SUCCESS' && (
               <button onClick={() => setApplyStep('IDLE')} className="hover:bg-emerald-700 p-1 rounded"><X size={20}/></button>
             )}
          </div>

          {/* Body */}
          <div className="p-6 overflow-y-auto">
            {applyStep === 'LEGAL' && (
              <div className="space-y-4">
                <div className="flex items-start gap-3 p-3 bg-blue-50 text-blue-800 rounded-lg text-sm">
                  <ScrollText className="shrink-0 mt-0.5" size={18}/>
                  <p>In accordance with RBI guidelines, please review the Key Fact Statement (KFS) before proceeding.</p>
                </div>
                
                <div className="border rounded-lg p-4 text-sm space-y-2 bg-gray-50">
                  <div className="flex justify-between"><span>Lender:</span> <span className="font-semibold">{selectedOffer.lenderName}</span></div>
                  <div className="flex justify-between"><span>Loan Amount:</span> <span className="font-semibold">₹{selectedOffer.amount.toLocaleString()}</span></div>
                  <div className="flex justify-between"><span>Annual Interest (APR):</span> <span className="font-semibold">{selectedOffer.interestRate}%</span></div>
                  <div className="flex justify-between"><span>Processing Fee:</span> <span className="font-semibold">₹0 (Waived)</span></div>
                  <div className="flex justify-between text-red-600"><span>Penal Charges:</span> <span className="font-semibold">2% per month on overdue</span></div>
                </div>

                <div className="space-y-3 mt-4">
                  <label className="flex items-start gap-3 cursor-pointer">
                    <input type="checkbox" className="mt-1 w-4 h-4 accent-emerald-600" checked={legalConsents.kfs} onChange={(e) => setLegalConsents({...legalConsents, kfs: e.target.checked})} />
                    <span className="text-sm text-gray-700">I have read and understood the Key Fact Statement (KFS).</span>
                  </label>
                  <label className="flex items-start gap-3 cursor-pointer">
                    <input type="checkbox" className="mt-1 w-4 h-4 accent-emerald-600" checked={legalConsents.esign} onChange={(e) => setLegalConsents({...legalConsents, esign: e.target.checked})} />
                    <span className="text-sm text-gray-700">I agree to Terms & Conditions and digitally sign this application using Aadhaar e-Sign.</span>
                  </label>
                </div>
              </div>
            )}

            {applyStep === 'REPAYMENT' && (
               <div className="space-y-5">
                 <div className="text-center">
                    <div className="text-gray-500 text-sm mb-1">Monthly EMI</div>
                    <div className="text-3xl font-bold text-gray-900">₹{emi.toLocaleString()}</div>
                    <div className="text-emerald-600 text-sm font-medium mt-1">for {selectedOffer.tenureMonths} months</div>
                 </div>

                 <div className="bg-gray-50 rounded-xl p-4 space-y-3">
                    <div className="flex justify-between text-sm">
                      <span className="text-gray-500">Total Principal</span>
                      <span className="font-medium">₹{selectedOffer.amount.toLocaleString()}</span>
                    </div>
                    <div className="flex justify-between text-sm">
                      <span className="text-gray-500">Total Interest</span>
                      <span className="font-medium">₹{(totalRepayment - selectedOffer.amount).toLocaleString()}</span>
                    </div>
                    <div className="border-t pt-2 flex justify-between text-sm font-bold text-gray-900">
                      <span>Total Repayment</span>
                      <span>₹{totalRepayment.toLocaleString()}</span>
                    </div>
                 </div>

                 <div className="flex items-center gap-3 p-3 border border-emerald-200 bg-emerald-50 rounded-lg">
                    <div className="bg-white p-2 rounded-full text-emerald-600"><CalendarCheck size={20}/></div>
                    <div>
                      <h4 className="text-sm font-bold text-emerald-900">Auto-Debit (e-NACH)</h4>
                      <p className="text-xs text-emerald-700">EMI will be deducted automatically on 5th of every month.</p>
                    </div>
                 </div>
               </div>
            )}

            {applyStep === 'SUCCESS' && (
              <div className="text-center py-6">
                <div className="bg-green-100 w-20 h-20 rounded-full flex items-center justify-center mx-auto mb-4">
                  <CheckCircle size={40} className="text-green-600" />
                </div>
                <h2 className="text-xl font-bold text-gray-900 mb-2">Application Submitted!</h2>
                <p className="text-gray-600 text-sm">
                  Your request has been sent to <span className="font-semibold text-gray-800">{selectedOffer.lenderName}</span>.
                  You will be notified once approved.
                </p>
              </div>
            )}
          </div>

          {/* Footer */}
          <div className="p-4 border-t bg-gray-50">
             {applyStep === 'LEGAL' && (
               <button 
                disabled={!legalConsents.kfs || !legalConsents.esign}
                onClick={() => setApplyStep('REPAYMENT')}
                className="w-full bg-slate-900 text-white py-3 rounded-xl font-bold disabled:opacity-50 disabled:cursor-not-allowed hover:bg-slate-800 transition"
               >
                 Proceed to Repayment
               </button>
             )}
             {applyStep === 'REPAYMENT' && (
               <button 
                onClick={submitApplication}
                className="w-full bg-emerald-600 text-white py-3 rounded-xl font-bold hover:bg-emerald-700 shadow-lg shadow-emerald-200 transition"
               >
                 <span className="flex items-center justify-center gap-2">
                   <Lock size={16}/> Confirm & Submit
                 </span>
               </button>
             )}
             {applyStep === 'SUCCESS' && (
               <button 
                onClick={() => { setApplyStep('IDLE'); setSelectedOffer(null); }}
                className="w-full bg-gray-900 text-white py-3 rounded-xl font-bold hover:bg-gray-800 transition"
               >
                 Back to Dashboard
               </button>
             )}
          </div>
        </div>
      </div>
    );
  };

  return (
    <div className="space-y-6 pb-20 animate-in fade-in slide-in-from-bottom-4 duration-700 relative">
      <VoiceAssistant 
        textToSpeak={spokenText} 
        triggerSpeak={speakTrigger} 
        onSpeakComplete={() => setSpeakTrigger(false)}
        languageCode={profile.language}
      />

      {renderApplicationModal()}

      {/* Top Status Bar */}
      <div className="flex flex-wrap gap-3">
        <div className={`flex items-center px-3 py-1 rounded-full text-xs font-medium border ${verification?.isIncomeVerified ? 'bg-emerald-50 text-emerald-700 border-emerald-200' : 'bg-amber-50 text-amber-700 border-amber-200'}`}>
           <ShieldCheck size={14} className="mr-1.5"/>
           {verification?.isIncomeVerified ? 'Income Verified' : 'Verification Pending'}
        </div>
        <div className="flex items-center px-3 py-1 rounded-full text-xs font-medium border bg-blue-50 text-blue-700 border-blue-200">
           <Activity size={14} className="mr-1.5"/>
           Prediction: ₹{behavioural?.predictedDailyEarning || 0}/day
        </div>
      </div>

      {/* MTS Score Card */}
      <div className="bg-gradient-to-br from-emerald-600 to-teal-800 rounded-2xl p-6 text-white shadow-xl relative overflow-hidden">
        <div className="relative z-10 flex justify-between items-start">
          <div>
            <h2 className="text-emerald-100 text-sm font-medium uppercase tracking-wider">Money Trust Score</h2>
            <div className="flex items-baseline mt-2">
              <span className="text-6xl font-bold">{mts?.score || 300}</span>
              <span className="ml-3 text-emerald-200 text-lg font-medium border border-emerald-400/30 px-2 py-0.5 rounded">
                {mts?.riskTier || 'N/A'}
              </span>
            </div>
            <p className="text-emerald-50 text-sm mt-3 max-w-md opacity-90 leading-relaxed">
              {mts?.explanation || "Score calculation in progress."}
            </p>
          </div>
          <div className="bg-white/10 p-3 rounded-full backdrop-blur-sm">
             <ShieldCheck size={40} className="text-white" />
          </div>
        </div>
        {/* Background Pattern */}
        <div className="absolute -right-10 -bottom-10 opacity-10">
           <ShieldCheck size={200} />
        </div>
      </div>

      {/* Behavioural & Income Grid */}
      <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
        <div className="bg-white p-5 rounded-xl shadow-sm border border-gray-100">
          <h3 className="font-semibold text-gray-800 mb-4 flex items-center">
            <TrendingUp size={18} className="mr-2 text-blue-500" /> Cashflow Analytics
          </h3>
          <div className="h-40 w-full mb-2">
            <ResponsiveContainer width="100%" height="100%">
              <BarChart data={chartData}>
                <XAxis dataKey="name" fontSize={12} tickLine={false} axisLine={false} />
                <Tooltip cursor={{fill: 'transparent'}} />
                <Bar dataKey="amount" radius={[4, 4, 0, 0]}>
                  {chartData.map((entry, index) => (
                    <Cell key={`cell-${index}`} fill={index === 0 ? '#10b981' : '#ef4444'} />
                  ))}
                </Bar>
              </BarChart>
            </ResponsiveContainer>
          </div>
          <div className="bg-gray-50 p-3 rounded-lg text-xs text-gray-600 flex justify-between">
             <span>Stability: <strong>{behavioural?.incomeStability}</strong></span>
             <span>Seasonality: <strong>{behavioural?.seasonalityCheck}</strong></span>
          </div>
        </div>

        {/* Insurance Protection Agent */}
        <div className="bg-white p-5 rounded-xl shadow-sm border border-gray-100">
          <h3 className="font-semibold text-gray-800 mb-4 flex items-center">
            <Umbrella size={18} className="mr-2 text-purple-500" /> Protection Plan
          </h3>
          <div className="space-y-3">
            {insurance.map((plan, idx) => (
              <div key={idx} className="flex items-start p-3 bg-purple-50 rounded-lg border border-purple-100">
                <div className="flex-1">
                  <h4 className="text-sm font-bold text-purple-900">{plan.planName}</h4>
                  <p className="text-xs text-purple-700 mt-1">{plan.reason}</p>
                </div>
                <div className="text-xs font-bold text-purple-800 bg-white px-2 py-1 rounded shadow-sm">
                  ₹{plan.estimatedPremium}/mo
                </div>
              </div>
            ))}
            {insurance.length === 0 && <p className="text-sm text-gray-400">No insurance recommendations yet.</p>}
          </div>
        </div>
      </div>

      {/* Active Applications Section */}
      {existingApplications.length > 0 && (
        <div>
          <h3 className="text-xl font-bold text-gray-800 mb-4 flex items-center">
             <Activity size={24} className="mr-2 text-blue-600" /> 
             My Applications
          </h3>
          <div className="space-y-3">
             {existingApplications.map(app => (
               <div key={app.id} className="bg-white p-4 rounded-xl border border-gray-200 flex justify-between items-center">
                  <div>
                    <div className="font-bold text-gray-900">{app.offer.lenderName}</div>
                    <div className="text-sm text-gray-500">Amount: ₹{app.offer.amount.toLocaleString()} • EMI: ₹{app.emiAmount.toLocaleString()}</div>
                  </div>
                  <div>
                    {app.status === 'PENDING_LENDER_ACTION' && <span className="bg-yellow-100 text-yellow-800 text-xs px-3 py-1 rounded-full font-bold">Pending Approval</span>}
                    {app.status === 'APPROVED' && <span className="bg-green-100 text-green-800 text-xs px-3 py-1 rounded-full font-bold">Approved</span>}
                    {app.status === 'REJECTED' && <span className="bg-red-100 text-red-800 text-xs px-3 py-1 rounded-full font-bold">Rejected</span>}
                  </div>
               </div>
             ))}
          </div>
        </div>
      )}

      {/* Loan Offers Agent */}
      <div>
        <h3 className="text-xl font-bold text-gray-800 mb-4 flex items-center">
          <IndianRupee size={24} className="mr-2 text-emerald-600" /> 
          Tailored Loan Offers
        </h3>
        <div className="space-y-3">
          {loanOffers.map((offer) => {
            const hasApplied = existingApplications.some(app => app.offer.id === offer.id);
            return (
            <div key={offer.id} className="bg-white p-5 rounded-xl border border-gray-200 shadow-sm flex flex-col sm:flex-row sm:justify-between sm:items-center gap-4 transition hover:shadow-md hover:border-emerald-300 group">
              <div>
                <div className="flex items-center gap-2 mb-1">
                    <span className="text-xs font-bold bg-gray-100 text-gray-600 px-2 py-0.5 rounded">{offer.lenderName}</span>
                    {offer.probability === 'HIGH' && <span className="text-[10px] font-bold bg-green-100 text-green-700 px-2 py-0.5 rounded-full">High Approval Chance</span>}
                </div>
                <div className="text-2xl font-bold text-gray-900 flex items-center">
                  <span className="text-lg mr-0.5">₹</span>
                  {offer.amount.toLocaleString('en-IN')}
                </div>
                <div className="text-sm text-gray-500 mt-1">
                  Interest: <span className="text-gray-900 font-medium">{offer.interestRate}%</span> • Tenure: <span className="text-gray-900 font-medium">{offer.tenureMonths} mo</span>
                </div>
              </div>
              <button 
                onClick={() => !hasApplied && handleApplyClick(offer)}
                disabled={hasApplied}
                className={`w-full sm:w-auto px-6 py-3 rounded-lg text-sm font-bold shadow-lg transition-transform transform active:scale-95 ${hasApplied ? 'bg-gray-200 text-gray-500 cursor-not-allowed shadow-none' : 'bg-emerald-600 text-white hover:bg-emerald-700 shadow-emerald-200'}`}
              >
                {hasApplied ? 'Applied' : 'Apply Now'}
              </button>
            </div>
          )})}
        </div>
      </div>

      {/* Recovery Agent Notice (Hidden if Low Risk) */}
      {data?.recovery?.riskLevel !== 'LOW' && (
        <div className="bg-amber-50 border border-amber-200 p-4 rounded-xl flex items-start">
           <AlertTriangle className="text-amber-600 mr-3 shrink-0" size={20} />
           <div>
              <h4 className="text-sm font-bold text-amber-800">Financial Health Alert</h4>
              <p className="text-sm text-amber-700 mt-1">{data?.recovery?.nudgeMessage}</p>
           </div>
        </div>
      )}
    </div>
  );
};

export default BorrowerDashboard;
