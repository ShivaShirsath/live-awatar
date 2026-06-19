import { useState } from "react";
import { SetupScreen } from "./components/SetupScreen";
import type { SetupData } from "./components/SetupScreen";
import { InterviewScreen } from "./components/InterviewScreen";
import { EvaluationScreen } from "./components/EvaluationScreen";

function App() {
  const [step, setStep] = useState<"setup" | "interviewing" | "evaluation">("setup");
  const [setupData, setSetupData] = useState<SetupData | null>(null);
  const [messages, setMessages] = useState<Array<{ role: string; content: string }>>([]);

  const handleStart = (data: SetupData) => {
    setSetupData(data);
    setStep("interviewing");
  };

  const handleEndInterview = (finalMessages: Array<{ role: string; content: string }>) => {
    setMessages(finalMessages);
    setStep("evaluation");
  };

  const handleRestart = () => {
    setMessages([]);
    setStep("setup");
  };

  return (
    <div className="min-h-screen bg-slate-950 text-slate-100 font-sans antialiased">
      {step === "setup" && (
        <SetupScreen onStart={handleStart} />
      )}
      
      {step === "interviewing" && setupData && (
        <InterviewScreen
          setupData={setupData}
          onEndInterview={handleEndInterview}
          onBack={() => setStep("setup")}
        />
      )}
      
      {step === "evaluation" && setupData && (
        <EvaluationScreen
          setupData={setupData}
          messages={messages}
          onRestart={handleRestart}
        />
      )}
    </div>
  );
}

export default App;
