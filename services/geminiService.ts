import { GoogleGenAI, Modality } from "@google/genai";
import { 
  Transaction, 
  OnboardingResult, 
  VerificationResult, 
  BehaviouralResult, 
  MTSResult, 
  LoanOffer, 
  InsuranceRecommendation, 
  RecoveryAlert 
} from "../types";

const getClient = () => {
  const apiKey = process.env.API_KEY;
  if (!apiKey) {
    console.error("API Key not found");
    return null;
  }
  return new GoogleGenAI({ apiKey });
};

const delay = (ms: number) => new Promise(resolve => setTimeout(resolve, ms));

// Generic helper for agent calls with Retry Logic
async function callAgent<T>(
  agentName: string, 
  systemRole: string, 
  dataContext: any, 
  responseSchema: any = null,
  model: string = 'gemini-2.5-flash' // Default to Flash for speed/quota
): Promise<T | null> {
  const client = getClient();
  if (!client) return null;

  const prompt = `
    ROLE: ${systemRole}
    
    CONTEXT DATA: ${JSON.stringify(dataContext)}
    
    TASK: Analyze the data and provide the output in STRICT JSON format.
  `;

  const maxRetries = 3;
  let attempt = 0;

  while (attempt < maxRetries) {
    try {
      const response = await client.models.generateContent({
        model: model,
        contents: prompt,
        config: {
          responseMimeType: "application/json",
          // Use a modest thinking budget to save tokens while keeping reasoning capabilities
          thinkingConfig: { thinkingBudget: 1024 },
          responseSchema: responseSchema 
        },
      });

      const text = response.text;
      if (!text) return null;
      return JSON.parse(text) as T;

    } catch (error: any) {
      // Handle Rate Limits (429)
      const isRateLimit = error.status === 429 || 
                          error.status === 'RESOURCE_EXHAUSTED' || 
                          (error.message && error.message.includes('429'));

      if (isRateLimit) {
        attempt++;
        const backoffTime = 2000 * Math.pow(2, attempt); // 4s, 8s, 16s
        console.warn(`[${agentName}] Rate limit hit. Retrying in ${backoffTime}ms... (Attempt ${attempt}/${maxRetries})`);
        await delay(backoffTime);
        continue;
      }

      console.error(`${agentName} Error:`, error);
      return null;
    }
  }
  
  return null;
}

// 1. Onboarding Agent (Lightweight -> Flash)
export const runOnboardingAgent = async (profile: { name: string; phone: string }) => {
  return callAgent<OnboardingResult>(
    "Onboarding Agent",
    "You are an Onboarding Agent. Validate the user's basic details for Indian KYC context. Assume Aadhaar is simulated as linked to phone.",
    profile,
    null,
    "gemini-2.5-flash"
  );
};

// 2. Verification Agent (Pattern matching -> Flash)
export const runVerificationAgent = async (transactions: Transaction[]) => {
  return callAgent<VerificationResult>(
    "Verification Agent",
    "You are a Verification Agent. Cross-verify implied income from credit transactions against spending patterns. Identify fraud signals or anomalies.",
    transactions,
    null,
    "gemini-2.5-flash"
  );
};

// 3. Behavioural Analytics Agent (Analysis -> Flash)
export const runBehaviouralAgent = async (transactions: Transaction[]) => {
  return callAgent<BehaviouralResult>(
    "Behavioural Analytics Agent",
    "You are a Behavioural Analytics Agent. Analyze income stability, look for seasonality in credits, and predict daily earning capacity.",
    transactions,
    null,
    "gemini-2.5-flash"
  );
};

// 4. MTS Scoring Agent (Complex Reasoning -> Pro)
export const runMTSAgent = async (
  behaviouralData: BehaviouralResult | null, 
  verificationData: VerificationResult | null,
  transactions: Transaction[]
) => {
  return callAgent<MTSResult>(
    "MTS Scoring Agent",
    "You are the MTS (Money Trust Score) Agent. Calculate a score (300-900) based on verified consistency and behavior. Assign a risk tier.",
    { behaviouralData, verificationData, transactionSummary: transactions.length },
    null,
    "gemini-3-pro-preview" // Keeping Pro for the core scoring logic
  );
};

// 5. Loan Recommendation Agent (Selection -> Flash)
export const runLoanAgent = async (mtsScore: number, income: number) => {
  return callAgent<{ offers: LoanOffer[] }>(
    "Loan Recommendation Agent",
    "You are a Loan Recommendation Agent. Suggest 3 loan offers based on the MTS score and income. Return a JSON object with a key 'offers' containing an array of LoanOffer objects (id, lenderName, amount, interestRate, tenureMonths, probability).",
    { mtsScore, income },
    null,
    "gemini-2.5-flash"
  );
};

// 6. Insurance Protection Agent (Recommendation -> Flash)
export const runInsuranceAgent = async (transactions: Transaction[]) => {
  return callAgent<{ recommendations: InsuranceRecommendation[] }>(
    "Insurance Protection Agent",
    "You are an Insurance Protection Agent. Suggest 2 micro-insurance plans (e.g., Shopkeeper policy, Vector-borne disease cover) based on the spending categories and implied profession. Return JSON object with key 'recommendations'.",
    transactions,
    null,
    "gemini-2.5-flash"
  );
};

// 7. Recovery & Early Warning Agent (Pattern Matching -> Flash)
export const runRecoveryAgent = async (transactions: Transaction[]) => {
  return callAgent<RecoveryAlert>(
    "Recovery Agent",
    "You are a Recovery & Early Warning Agent. Analyze debit patterns for potential missed payments or financial stress. Suggest a polite nudge message.",
    transactions,
    null,
    "gemini-2.5-flash"
  );
};

// Unified Pipeline for Dashboard
export const runFullAnalysisPipeline = async (profile: any) => {
  // Serialized execution to prevent 429 bursts on free/tier limits
  
  // Phase 1: Basic Analysis
  const onboarding = await runOnboardingAgent({ name: profile.name, phone: profile.phone });
  const verification = await runVerificationAgent(profile.transactions);
  
  // Phase 2: Behavioral & Risk
  const behavioural = await runBehaviouralAgent(profile.transactions);
  const insurance = await runInsuranceAgent(profile.transactions);

  // Phase 3: Dependent Complex Logic
  const mts = await runMTSAgent(behavioural, verification, profile.transactions);
  
  // Estimate monthly income for loan agent
  const monthlyIncome = profile.transactions
    .filter((t: Transaction) => t.type === 'CREDIT')
    .reduce((sum: number, t: Transaction) => sum + t.amount, 0);

  // Phase 4: Output Generation
  const loans = mts ? await runLoanAgent(mts.score, monthlyIncome) : null;
  const recovery = await runRecoveryAgent(profile.transactions);

  return {
    onboarding,
    verification,
    behavioural,
    mts,
    loans: loans?.offers || [],
    insurance: insurance?.recommendations || [],
    recovery
  };
};

// --- TTS Helper (Existing) ---
export const generateVoiceGuidance = async (text: string, voiceName: string = 'Kore'): Promise<AudioBuffer | null> => {
  const client = getClient();
  if (!client) return null;

  try {
    const response = await client.models.generateContent({
      model: "gemini-2.5-flash-preview-tts",
      contents: [{ parts: [{ text }] }],
      config: {
        responseModalities: [Modality.AUDIO],
        speechConfig: {
          voiceConfig: {
            prebuiltVoiceConfig: { voiceName },
          },
        },
      },
    });

    const base64Audio = response.candidates?.[0]?.content?.parts?.[0]?.inlineData?.data;
    if (!base64Audio) return null;

    const binaryString = atob(base64Audio);
    const len = binaryString.length;
    const bytes = new Uint8Array(len);
    for (let i = 0; i < len; i++) {
      bytes[i] = binaryString.charCodeAt(i);
    }

    const SAMPLE_RATE = 24000;
    const numChannels = 1;
    const tempCtx = new (window.AudioContext || (window as any).webkitAudioContext)();
    const dataInt16 = new Int16Array(bytes.buffer);
    const frameCount = dataInt16.length;
    const audioBuffer = tempCtx.createBuffer(numChannels, frameCount, SAMPLE_RATE);
    const channelData = audioBuffer.getChannelData(0);
    for (let i = 0; i < frameCount; i++) {
        channelData[i] = dataInt16[i] / 32768.0; 
    }
    if (tempCtx.state !== 'closed') tempCtx.close();
    return audioBuffer;
  } catch (error) {
    console.error("TTS Error:", error);
    return null;
  }
};