import React, { useState, useMemo, useEffect } from 'react';
import { BorrowerProfile, RecoveryAlert, VerificationResult, LoanApplication } from '../types';
import { Search, Filter, UserCheck, AlertCircle, X, ChevronDown, Activity, ShieldAlert, Check, Ban, MapPin, Briefcase, FileText, ArrowLeft, ShieldCheck, TrendingUp } from 'lucide-react';
import { runRecoveryAgent, runVerificationAgent } from '../services/geminiService';

interface LenderPortalProps {
  borrower: BorrowerProfile; 
  applications: LoanApplication[];
  onUpdateStatus: (appId: string, status: 'APPROVED' | 'REJECTED') => void;
}

const LenderPortal: React.FC<LenderPortalProps> = ({ borrower, applications, onUpdateStatus }) => {
  // Enhanced mock data to demonstrate filtering capabilities
  const initialApplicants = useMemo(() => [
    { ...borrower, id: 'b1', score: 750, risk: 'LOW', loanAmount: 50000 }, // This matches the active user
    { ...borrower, id: 'b2', name: 'Suresh Patil', phone: '+91 98220 12345', location: 'Nashik, MH', workType: 'Small Business Owner', score: 620, risk: 'MEDIUM', loanAmount: 25000, documents: [{type: 'Aadhaar', status: 'VERIFIED'}, {type: 'PAN', status: 'PENDING'}] },
    { ...borrower, id: 'b3', name: 'Anita Desai', phone: '+91 99887 76655', location: 'Mumbai, MH', workType: 'Home Chef', score: 810, risk: 'LOW', loanAmount: 100000, documents: [{type: 'Aadhaar', status: 'VERIFIED'}, {type: 'PAN', status: 'VERIFIED'}] },
    { ...borrower, id: 'b4', name: 'Ramesh Pawar', phone: '+91 88776 65544', location: 'Pune, MH', workType: 'Auto Driver', score: 580, risk: 'HIGH', loanAmount: 15000, documents: [{type: 'Aadhaar', status: 'VERIFIED'}, {type: 'PAN', status: 'VERIFIED'}] },
    { ...borrower, id: 'b5', name: 'Sunita Rao', phone: '+91 77665 54433', location: 'Nagpur, MH', workType: 'Weaver', score: 690, risk: 'MEDIUM', loanAmount: 40000, documents: [{type: 'Aadhaar', status: 'VERIFIED'}, {type: 'PAN', status: 'VERIFIED'}] },
  ], [borrower]);

  const [applicants, setApplicants] = useState(initialApplicants);
  const [searchTerm, setSearchTerm] = useState('');
  const [riskFilter, setRiskFilter] = useState<'ALL' | 'LOW' | 'MEDIUM' | 'HIGH'>('ALL');
  const [minScore, setMinScore] = useState<number>(0);
  const [showFilters, setShowFilters] = useState(false);
  const [agentInsights, setAgentInsights] = useState<{[key: string]: {recovery: RecoveryAlert | null, verification: VerificationResult | null}}>({});
  
  // Navigation State
  const [selectedApplicantId, setSelectedApplicantId] = useState<string | null>(null);

  // Simulate Agent runs for the first applicant (the active mock borrower)
  useEffect(() => {
    const fetchAgentInsights = async () => {
        if(borrower.transactions) {
            const [recovery, verification] = await Promise.all([
                runRecoveryAgent(borrower.transactions),
                runVerificationAgent(borrower.transactions)
            ]);
            setAgentInsights(prev => ({
                ...prev,
                'b1': { recovery, verification }
            }));
        }
    };
    fetchAgentInsights();
  }, [borrower]);

  // Filter Logic
  const filteredApplicants = applicants.filter(app => {
    const matchesSearch = app.name.toLowerCase().includes(searchTerm.toLowerCase()) || 
                          app.phone.includes(searchTerm) ||
                          app.score.toString().includes(searchTerm);
    const matchesRisk = riskFilter === 'ALL' || app.risk === riskFilter;
    const matchesScore = minScore === 0 || app.score >= minScore;

    return matchesSearch && matchesRisk && matchesScore;
  });

  // Find linked application for an applicant
  const getLinkedApplication = (applicantId: string) => {
    return applications.find(a => a.borrowerId === applicantId && a.status === 'PENDING_LENDER_ACTION');
  };

  // --- DETAIL VIEW COMPONENT ---
  const renderDetailView = () => {
    const applicant = applicants.find(a => a.id === selectedApplicantId);
    if (!applicant) return null;

    const linkedApp = getLinkedApplication(applicant.id);
    const insight = agentInsights[applicant.id];

    return (
      <div className="animate-in fade-in slide-in-from-right duration-300">
        {/* Header */}
        <div className="flex items-center mb-6">
          <button 
            onClick={() => setSelectedApplicantId(null)} 
            className="mr-4 p-2 rounded-full hover:bg-gray-100 transition"
          >
            <ArrowLeft size={20} className="text-gray-600"/>
          </button>
          <div>
            <h2 className="text-2xl font-bold text-slate-900">{applicant.name}</h2>
            <div className="flex items-center text-sm text-gray-500">
              <span className="bg-gray-100 px-2 py-0.5 rounded text-gray-700 font-mono mr-2">{applicant.id}</span>
              <span>{applicant.phone}</span>
            </div>
          </div>
          <div className="ml-auto flex items-center gap-3">
             <div className="text-right">
                <div className="text-sm text-gray-500">MTS Score</div>
                <div className={`text-2xl font-bold ${
                    applicant.score >= 700 ? 'text-emerald-600' : 'text-amber-600'
                }`}>{applicant.score}</div>
             </div>
             <div className={`px-4 py-2 rounded-lg font-bold text-sm ${
                applicant.risk === 'LOW' ? 'bg-emerald-100 text-emerald-800' : 
                applicant.risk === 'MEDIUM' ? 'bg-amber-100 text-amber-800' : 'bg-red-100 text-red-800'
             }`}>
                {applicant.risk} RISK
             </div>
          </div>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
          {/* LEFT COLUMN: Profile & Docs */}
          <div className="space-y-6">
            {/* Profile Card */}
            <div className="bg-white p-5 rounded-xl shadow-sm border border-gray-200">
              <h3 className="text-sm font-bold text-gray-500 uppercase tracking-wider mb-4">Applicant Profile</h3>
              <div className="space-y-4">
                <div className="flex items-start gap-3">
                   <div className="bg-blue-50 p-2 rounded-lg text-blue-600"><MapPin size={20}/></div>
                   <div>
                     <div className="text-sm font-medium text-gray-900">Location</div>
                     <div className="text-sm text-gray-500">{applicant.location || 'Unknown'}</div>
                   </div>
                </div>
                <div className="flex items-start gap-3">
                   <div className="bg-purple-50 p-2 rounded-lg text-purple-600"><Briefcase size={20}/></div>
                   <div>
                     <div className="text-sm font-medium text-gray-900">Work Type</div>
                     <div className="text-sm text-gray-500">{applicant.workType || 'Unorganized Sector'}</div>
                   </div>
                </div>
                <div className="flex items-start gap-3">
                   <div className="bg-emerald-50 p-2 rounded-lg text-emerald-600"><Activity size={20}/></div>
                   <div>
                     <div className="text-sm font-medium text-gray-900">Active Since</div>
                     <div className="text-sm text-gray-500">Oct 2023 (ArthNiti)</div>
                   </div>
                </div>
              </div>
            </div>

            {/* Documents Card */}
            <div className="bg-white p-5 rounded-xl shadow-sm border border-gray-200">
              <h3 className="text-sm font-bold text-gray-500 uppercase tracking-wider mb-4">Submitted Documents</h3>
              <div className="space-y-3">
                {applicant.documents?.map((doc: any, idx: number) => (
                  <div key={idx} className="flex justify-between items-center p-2 bg-gray-50 rounded border border-gray-100">
                    <div className="flex items-center gap-2">
                      <FileText size={16} className="text-gray-400"/>
                      <span className="text-sm font-medium text-gray-700">{doc.type}</span>
                    </div>
                    {doc.status === 'VERIFIED' ? (
                       <span className="text-[10px] bg-green-100 text-green-700 px-2 py-0.5 rounded-full font-bold flex items-center">
                         <Check size={10} className="mr-1"/> Verified
                       </span>
                    ) : (
                       <span className="text-[10px] bg-yellow-100 text-yellow-700 px-2 py-0.5 rounded-full font-bold">Pending</span>
                    )}
                  </div>
                ))}
                {(!applicant.documents || applicant.documents.length === 0) && (
                   <div className="text-sm text-gray-400 italic">No documents uploaded.</div>
                )}
              </div>
            </div>
          </div>

          {/* RIGHT COLUMN: Risk & Action */}
          <div className="md:col-span-2 space-y-6">
            
            {/* AI Risk Analysis */}
            <div className="bg-white p-5 rounded-xl shadow-sm border border-gray-200">
               <h3 className="text-sm font-bold text-gray-500 uppercase tracking-wider mb-4 flex items-center">
                  <ShieldCheck className="mr-2 text-emerald-600" size={18}/> 
                  ArthNiti AI Risk Analysis
               </h3>
               
               <div className="grid md:grid-cols-2 gap-4">
                  <div className={`p-4 rounded-lg border ${insight?.verification?.isIncomeVerified ? 'bg-emerald-50 border-emerald-100' : 'bg-amber-50 border-amber-100'}`}>
                     <div className="text-xs font-bold text-gray-500 mb-1">INCOME VERIFICATION</div>
                     <div className={`text-lg font-bold mb-1 ${insight?.verification?.isIncomeVerified ? 'text-emerald-700' : 'text-amber-700'}`}>
                        {insight?.verification?.isIncomeVerified ? 'Verified Income' : 'Unverified'}
                     </div>
                     <p className="text-xs text-gray-600">
                        {insight?.verification?.isIncomeVerified 
                          ? `Cross-verified via UPI & Bank data with ${insight.verification.confidenceScore}% confidence.` 
                          : 'Income sources could not be fully triangulated from available data.'}
                     </p>
                  </div>

                  <div className={`p-4 rounded-lg border ${insight?.recovery?.riskLevel === 'HIGH' ? 'bg-red-50 border-red-100' : 'bg-blue-50 border-blue-100'}`}>
                     <div className="text-xs font-bold text-gray-500 mb-1">RECOVERY RISK</div>
                     <div className={`text-lg font-bold mb-1 ${insight?.recovery?.riskLevel === 'HIGH' ? 'text-red-700' : 'text-blue-700'}`}>
                        {insight?.recovery?.riskLevel || 'Low'} Risk
                     </div>
                     <p className="text-xs text-gray-600">
                        {insight?.recovery?.riskLevel === 'HIGH' 
                           ? 'High frequency of low-balance instances detected. Warning advised.'
                           : 'Consistent repayment behaviour. No recent bounces detected.'}
                     </p>
                  </div>
               </div>
            </div>

            {/* Action / Loan Proposal Section */}
            <div className="bg-slate-900 text-white p-6 rounded-xl shadow-lg relative overflow-hidden">
               <div className="relative z-10">
                 <h3 className="text-lg font-bold mb-4 flex items-center">
                    <TrendingUp className="mr-2 text-emerald-400"/> Loan Proposal & Action
                 </h3>

                 {linkedApp ? (
                    <div className="bg-white/10 p-4 rounded-lg backdrop-blur-sm border border-white/20 mb-6">
                       <div className="grid grid-cols-3 gap-4 mb-2">
                          <div>
                            <div className="text-slate-400 text-xs">REQUESTED AMOUNT</div>
                            <div className="text-2xl font-bold">₹{linkedApp.offer.amount.toLocaleString()}</div>
                          </div>
                          <div>
                            <div className="text-slate-400 text-xs">TENURE</div>
                            <div className="text-2xl font-bold">{linkedApp.offer.tenureMonths} <span className="text-sm font-normal">mo</span></div>
                          </div>
                          <div>
                            <div className="text-slate-400 text-xs">EMI</div>
                            <div className="text-2xl font-bold">₹{linkedApp.emiAmount.toLocaleString()}</div>
                          </div>
                       </div>
                       <div className="text-xs text-slate-300">
                          Applied on: {new Date(linkedApp.appliedAt).toLocaleDateString()}
                       </div>
                    </div>
                 ) : (
                    <div className="bg-white/10 p-4 rounded-lg backdrop-blur-sm border border-white/20 mb-6 flex items-center justify-center text-slate-300 italic">
                       No pending loan application for this user.
                    </div>
                 )}

                 <div className="flex gap-4">
                    {linkedApp ? (
                        <>
                           <button 
                             onClick={() => { onUpdateStatus(linkedApp.id, 'APPROVED'); setSelectedApplicantId(null); }}
                             className="flex-1 bg-emerald-500 hover:bg-emerald-600 text-white py-3 rounded-lg font-bold shadow-lg shadow-emerald-900/50 transition transform hover:-translate-y-0.5"
                           >
                             Approve Loan
                           </button>
                           <button 
                             onClick={() => { onUpdateStatus(linkedApp.id, 'REJECTED'); setSelectedApplicantId(null); }}
                             className="flex-1 bg-transparent border border-white/30 hover:bg-white/10 text-white py-3 rounded-lg font-bold transition"
                           >
                             Reject Request
                           </button>
                        </>
                    ) : (
                        <button className="flex-1 bg-emerald-600 opacity-50 cursor-not-allowed text-white py-3 rounded-lg font-bold">
                           Propose New Loan (Coming Soon)
                        </button>
                    )}
                 </div>
               </div>
               
               {/* Background Decor */}
               <div className="absolute -right-10 -bottom-20 bg-emerald-500/20 w-64 h-64 rounded-full blur-3xl"></div>
            </div>
          </div>
        </div>
      </div>
    );
  };


  // --- MAIN LIST VIEW ---
  if (selectedApplicantId) {
    return renderDetailView();
  }

  const pendingApps = applications.filter(a => a.status === 'PENDING_LENDER_ACTION');

  return (
    <div className="space-y-6">
      <div className="flex justify-between items-center">
        <div>
            <h2 className="text-2xl font-bold text-slate-800">Lender Dashboard</h2>
            <p className="text-sm text-gray-500">AI-Powered Risk Assessment</p>
        </div>
        <button 
          onClick={() => setShowFilters(!showFilters)}
          className={`px-4 py-2 border rounded-lg flex items-center gap-2 transition-colors font-medium text-sm
            ${showFilters ? 'bg-emerald-50 border-emerald-200 text-emerald-700' : 'bg-white text-gray-600 hover:bg-gray-50'}`}
        >
          <Filter size={18}/>
          Filters
          <ChevronDown size={16} className={`transition-transform ${showFilters ? 'rotate-180' : ''}`} />
        </button>
      </div>

      {/* Pending Applications Banner */}
      {pendingApps.length > 0 && (
        <div className="bg-blue-50 border border-blue-100 rounded-xl p-5 shadow-sm animate-pulse">
            <h3 className="text-blue-900 font-bold mb-1 flex items-center">
                <AlertCircle className="mr-2" size={20}/>
                Action Required
            </h3>
            <p className="text-blue-700 text-sm">
                You have <strong>{pendingApps.length}</strong> pending loan application(s) awaiting review.
            </p>
        </div>
      )}

      <div className="space-y-4">
        {/* Search Bar */}
        <div className="bg-white p-4 rounded-lg shadow-sm border border-gray-200 flex items-center transition-all focus-within:ring-2 focus-within:ring-emerald-500/20">
          <Search className="text-gray-400 mr-2" size={20} />
          <input 
              type="text" 
              placeholder="Search applicants by name, phone or MTS..." 
              className="w-full outline-none text-gray-700 placeholder-gray-400"
              value={searchTerm}
              onChange={(e) => setSearchTerm(e.target.value)}
          />
          {searchTerm && (
            <button onClick={() => setSearchTerm('')} className="text-gray-400 hover:text-gray-600">
              <X size={16} />
            </button>
          )}
        </div>

        {/* Extended Filters Panel */}
        {showFilters && (
          <div className="bg-white p-6 rounded-xl shadow-sm border border-gray-200 grid grid-cols-1 md:grid-cols-2 gap-6 animate-in fade-in slide-in-from-top-2">
            <div>
              <label className="block text-xs font-bold text-gray-500 mb-3 uppercase tracking-wider">Risk Profile</label>
              <div className="flex flex-wrap gap-2">
                {['ALL', 'LOW', 'MEDIUM', 'HIGH'].map((risk) => (
                  <button
                    key={risk}
                    onClick={() => setRiskFilter(risk as any)}
                    className={`px-4 py-2 rounded-full text-sm font-medium transition-all ${
                      riskFilter === risk 
                        ? 'bg-slate-800 text-white shadow-md transform scale-105' 
                        : 'bg-gray-100 text-gray-600 hover:bg-gray-200'
                    }`}
                  >
                    {risk === 'ALL' ? 'All Risks' : risk.charAt(0) + risk.slice(1).toLowerCase()}
                  </button>
                ))}
              </div>
            </div>

            <div>
              <label className="block text-xs font-bold text-gray-500 mb-3 uppercase tracking-wider flex justify-between">
                <span>Minimum MTS Score</span>
                <span className="text-emerald-700">{minScore > 0 ? `${minScore}+` : 'Any'}</span>
              </label>
              <div className="px-2">
                <input 
                  type="range" 
                  min="300" 
                  max="900" 
                  step="50"
                  value={minScore === 0 ? 300 : minScore}
                  onChange={(e) => setMinScore(parseInt(e.target.value))}
                  className="w-full h-2 bg-gray-200 rounded-lg appearance-none cursor-pointer accent-emerald-600"
                />
                <div className="flex justify-between text-xs text-gray-400 mt-2 font-medium">
                  <span>300</span>
                  <span>600</span>
                  <span>900</span>
                </div>
              </div>
            </div>
            
            {(riskFilter !== 'ALL' || minScore > 0) && (
                 <div className="md:col-span-2 flex justify-end pt-2 border-t border-gray-100">
                    <button 
                        onClick={() => { setRiskFilter('ALL'); setMinScore(0); }}
                        className="text-sm text-red-500 hover:text-red-700 font-medium flex items-center px-3 py-1 hover:bg-red-50 rounded-md transition-colors"
                    >
                        <X size={16} className="mr-1"/> Clear Filters
                    </button>
                 </div>
            )}
          </div>
        )}
      </div>

      <div className="bg-white rounded-xl shadow-sm border border-gray-200 overflow-hidden">
        <div className="overflow-x-auto">
          <table className="w-full text-left text-sm text-gray-600">
            <thead className="bg-gray-50 text-gray-800 font-semibold border-b">
              <tr>
                <th className="p-4 whitespace-nowrap">Applicant</th>
                <th className="p-4 whitespace-nowrap">Profile</th>
                <th className="p-4 whitespace-nowrap">MTS Score</th>
                <th className="p-4 whitespace-nowrap">Risk</th>
                <th className="p-4 text-right whitespace-nowrap">Action</th>
              </tr>
            </thead>
            <tbody>
              {filteredApplicants.length > 0 ? (
                filteredApplicants.map((app, idx) => {
                    const insight = agentInsights[app.id];
                    const hasPending = getLinkedApplication(app.id);

                    return (
                  <tr key={app.id} className={`border-b last:border-0 hover:bg-gray-50 transition-colors ${hasPending ? 'bg-blue-50/30' : ''}`}>
                    <td className="p-4">
                      <div className="font-medium text-gray-900">{app.name}</div>
                      <div className="text-xs text-gray-500">{app.phone}</div>
                      {hasPending && <span className="text-[10px] text-blue-600 font-bold mt-1 block">Application Pending</span>}
                    </td>
                    <td className="p-4">
                        <div className="text-xs text-gray-600">
                           <div className="flex items-center gap-1"><MapPin size={10}/> {app.location || 'N/A'}</div>
                           <div className="flex items-center gap-1 mt-0.5"><Briefcase size={10}/> {app.workType || 'N/A'}</div>
                        </div>
                    </td>
                    <td className="p-4">
                      <span className={`inline-block px-2.5 py-1 rounded-md text-xs font-bold ${
                          app.score >= 750 ? 'bg-emerald-100 text-emerald-700' : 
                          app.score >= 650 ? 'bg-blue-100 text-blue-700' :
                          app.score >= 550 ? 'bg-amber-100 text-amber-700' :
                          'bg-red-100 text-red-700'
                      }`}>
                        {app.score}
                      </span>
                    </td>
                    <td className="p-4">
                      <div className="flex items-center">
                        {app.risk === 'LOW' && <UserCheck size={16} className="text-emerald-500 mr-2" />}
                        {app.risk === 'MEDIUM' && <AlertCircle size={16} className="text-amber-500 mr-2" />}
                        {app.risk === 'HIGH' && <AlertCircle size={16} className="text-red-500 mr-2" />}
                        <span className={`text-xs font-medium ${
                          app.risk === 'LOW' ? 'text-emerald-700' : 
                          app.risk === 'MEDIUM' ? 'text-amber-700' : 'text-red-700'
                        }`}>
                          {app.risk}
                        </span>
                      </div>
                    </td>
                    <td className="p-4 text-right">
                      <button 
                        onClick={() => setSelectedApplicantId(app.id)}
                        className={`font-medium text-xs sm:text-sm px-3 py-1 rounded-md transition-colors ${
                            hasPending 
                            ? 'bg-blue-600 text-white hover:bg-blue-700 shadow-sm' 
                            : 'text-blue-600 hover:text-blue-800 hover:bg-blue-50'
                        }`}
                      >
                        {hasPending ? 'Review Application' : 'View Details'}
                      </button>
                    </td>
                  </tr>
                )})
              ) : (
                <tr>
                  <td colSpan={5} className="p-12 text-center">
                    <div className="flex flex-col items-center justify-center text-gray-400">
                      <Search size={48} className="mb-4 opacity-20" />
                      <p className="text-lg font-medium text-gray-500">No applicants found</p>
                      <p className="text-sm">Try adjusting your filters or search query</p>
                    </div>
                  </td>
                </tr>
              )}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
};

export default LenderPortal;
