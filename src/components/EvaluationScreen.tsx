import React, { useEffect, useState } from "react";
import type { SetupData } from "./SetupScreen";
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from "./ui/card";
import { Button } from "./ui/button";
import { CheckCircle, AlertCircle, Award, RefreshCw, Loader2, Sparkles, ChevronRight, XCircle } from "lucide-react";

interface EvaluationData {
  scoreCommunication: number;
  scoreTechnical: number;
  scoreExperience: number;
  recommendation: string;
  strengths: string[];
  weaknesses: string[];
  feedback: string;
  questionEvaluation: Array<{
    question: string;
    answer: string;
    score: number;
    feedback: string;
  }>;
}

interface EvaluationScreenProps {
  setupData: SetupData;
  messages: Array<{ role: string; content: string }>;
  onRestart: () => void;
}

export const EvaluationScreen: React.FC<EvaluationScreenProps> = ({
  setupData,
  messages,
  onRestart,
}) => {
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [data, setData] = useState<EvaluationData | null>(null);

  useEffect(() => {
    const fetchEvaluation = async () => {
      try {
        setLoading(true);
        const res = await fetch("http://localhost:3001/api/gemini-evaluate", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({
            apiKey: setupData.geminiApiKey,
            candidateName: setupData.candidateName,
            jobDescription: setupData.jobDescription,
            experienceLevel: setupData.experienceLevel,
            resumeText: setupData.resumeText,
            messages,
          }),
        });

        if (!res.ok) {
          const errData = await res.json();
          throw new Error(errData.error || "Failed to fetch interview evaluation");
        }

        const evalResult = await res.json();
        setData(evalResult);
      } catch (err: any) {
        console.error(err);
        setError(err.message || "An unexpected error occurred during evaluation generation.");
      } finally {
        setLoading(false);
      }
    };

    fetchEvaluation();
  }, [setupData, messages]);

  const getOverallScore = (eData: EvaluationData) => {
    return Math.round((eData.scoreCommunication + eData.scoreTechnical + eData.scoreExperience) / 3);
  };

  const getRecommendationColor = (rec: string) => {
    const r = rec.toLowerCase();
    if (r.includes("strong hire")) return "text-emerald-400 bg-emerald-950/60 border-emerald-800";
    if (r.includes("hire")) return "text-teal-400 bg-teal-950/60 border-teal-800";
    if (r.includes("strong no hire")) return "text-rose-400 bg-rose-950/60 border-rose-800";
    return "text-amber-400 bg-amber-950/60 border-amber-800";
  };

  const ScoreCircle = ({ score, label, colorClass }: { score: number; label: string; colorClass: string }) => {
    const radius = 35;
    const circumference = 2 * Math.PI * radius;
    const strokeDashoffset = circumference - (score / 100) * circumference;

    return (
      <div className="flex flex-col items-center gap-2">
        <div className="relative flex items-center justify-center">
          <svg className="w-24 h-24 transform -rotate-90">
            <circle
              cx="48"
              cy="48"
              r={radius}
              className="stroke-slate-800 fill-none"
              strokeWidth="6"
            />
            <circle
              cx="48"
              cy="48"
              r={radius}
              className={`fill-none stroke-current ${colorClass} transition-all duration-1000`}
              strokeWidth="6"
              strokeDasharray={circumference}
              strokeDashoffset={strokeDashoffset}
              strokeLinecap="round"
            />
          </svg>
          <span className="absolute text-lg font-bold font-mono">{score}%</span>
        </div>
        <span className="text-xs text-slate-400 font-semibold">{label}</span>
      </div>
    );
  };

  return (
    <div className="min-h-screen bg-slate-950 text-slate-100 p-6 flex items-center justify-center bg-gradient-to-br from-slate-950 via-slate-900 to-indigo-950/40">
      
      {loading && (
        <Card className="w-full max-w-lg border-white/5 shadow-2xl glass-card p-12 flex flex-col items-center justify-center text-center space-y-6">
          <Loader2 className="h-12 w-12 text-violet-500 animate-spin" />
          <div className="space-y-2">
            <h3 className="text-lg font-bold bg-gradient-to-r from-violet-400 to-slate-200 bg-clip-text text-transparent">
              Compiling Recruiter Scorecard...
            </h3>
            <p className="text-xs text-slate-400 max-w-xs leading-relaxed">
              Google Gemini is reviewing your complete interview transcript against the job description to calculate scores and write professional, constructive feedback.
            </p>
          </div>
        </Card>
      )}

      {error && (
        <Card className="w-full max-w-lg border-rose-500/20 shadow-2xl glass-card p-8 flex flex-col items-center justify-center text-center space-y-4">
          <AlertCircle className="h-12 w-12 text-rose-500" />
          <h3 className="text-md font-bold text-slate-200">Evaluation Failed</h3>
          <p className="text-xs text-slate-400">{error}</p>
          <Button onClick={onRestart} className="mt-4 bg-violet-600 hover:bg-violet-500">
            <RefreshCw className="w-4 h-4 mr-2" /> Start New Session
          </Button>
        </Card>
      )}

      {data && !loading && (
        <div className="w-full max-w-5xl space-y-6 my-8">
          
          <div className="flex flex-col md:flex-row justify-between items-start md:items-center gap-4 bg-slate-900/60 border border-white/5 p-6 rounded-2xl backdrop-blur-md">
            <div>
              <span className="text-xs font-semibold text-violet-400 tracking-wider uppercase">Simulation Completed</span>
              <h1 className="text-2xl font-bold bg-gradient-to-r from-white via-slate-200 to-slate-400 bg-clip-text text-transparent mt-1">
                Candidate Evaluation Report
              </h1>
              <p className="text-xs text-slate-400 mt-1">
                Name: <span className="text-slate-200 font-semibold">{setupData.candidateName}</span> | Applied: <span className="text-slate-200 font-semibold">{setupData.jobDescription.split(". ")[0]}</span>
              </p>
            </div>
            <div className="flex gap-3">
              <Button variant="glass" onClick={onRestart} className="h-9">
                <RefreshCw className="w-4 h-4 mr-2" /> Restart
              </Button>
            </div>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-12 gap-6 items-stretch">
            
            <Card className="md:col-span-5 border-white/5 flex flex-col justify-between p-6">
              <div className="space-y-4">
                <h3 className="text-sm font-bold text-slate-300">Overall Hiring Status</h3>
                
                <div className="flex items-center gap-6">
                  <div className="relative flex items-center justify-center">
                    <svg className="w-32 h-32 transform -rotate-90">
                      <circle cx="64" cy="64" r="50" className="stroke-slate-800 fill-none" strokeWidth="8" />
                      <circle
                        cx="64"
                        cy="64"
                        r="50"
                        className="fill-none stroke-current text-violet-500 shadow-xl transition-all duration-1000"
                        strokeWidth="8"
                        strokeDasharray={2 * Math.PI * 50}
                        strokeDashoffset={2 * Math.PI * 50 - (getOverallScore(data) / 100) * (2 * Math.PI * 50)}
                        strokeLinecap="round"
                      />
                    </svg>
                    <div className="absolute flex flex-col items-center">
                      <span className="text-2xl font-bold font-mono">{getOverallScore(data)}%</span>
                      <span className="text-[10px] text-slate-500 uppercase tracking-wider">Weighted</span>
                    </div>
                  </div>

                  <div className="space-y-2">
                    <span className="text-xs text-slate-500 uppercase tracking-wider">Hiring Committee Decision</span>
                    <div className={`px-4 py-2 rounded-xl text-sm font-bold border ${getRecommendationColor(data.recommendation)}`}>
                      {data.recommendation}
                    </div>
                  </div>
                </div>

                <div className="border-t border-white/5 pt-4">
                  <p className="text-xs font-semibold text-slate-300 mb-1 flex items-center gap-1.5">
                    <Sparkles className="w-3.5 h-3.5 text-violet-400" /> Executive Board Feedback
                  </p>
                  <p className="text-xs text-slate-400 leading-relaxed italic">
                    "{data.feedback}"
                  </p>
                </div>
              </div>
            </Card>

            <Card className="md:col-span-7 border-white/5 p-6 flex flex-col justify-between">
              <div className="space-y-4">
                <h3 className="text-sm font-bold text-slate-300">Dimension Scorecard</h3>
                
                <div className="grid grid-cols-3 gap-4 py-4">
                  <ScoreCircle score={data.scoreTechnical} label="Technical Depth" colorClass="text-indigo-400" />
                  <ScoreCircle score={data.scoreCommunication} label="Communication" colorClass="text-violet-400" />
                  <ScoreCircle score={data.scoreExperience} label="Job Alignment" colorClass="text-fuchsia-400" />
                </div>

                <div className="space-y-2 border-t border-white/5 pt-4">
                  <div className="flex justify-between items-center text-xs">
                    <span className="text-slate-400">Interviewer Avatar Mode</span>
                    <span className="text-slate-200 font-semibold font-mono">WebRTC LITE (Text Sync)</span>
                  </div>
                  <div className="flex justify-between items-center text-xs">
                    <span className="text-slate-400">Total Dialog Exchanges</span>
                    <span className="text-slate-200 font-semibold font-mono">
                      {messages.filter(m => m.role === "user").length} Questions
                    </span>
                  </div>
                </div>
              </div>
            </Card>

          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
            
            <Card className="border-emerald-500/10 bg-emerald-950/5">
              <CardHeader className="p-5 pb-2 border-b border-emerald-500/10">
                <CardTitle className="text-sm font-bold text-emerald-400 flex items-center gap-2">
                  <CheckCircle className="w-4 h-4" /> Core Key Strengths
                </CardTitle>
              </CardHeader>
              <CardContent className="p-5 space-y-3">
                {data.strengths.map((str, i) => (
                  <div key={i} className="flex items-start gap-2.5 text-xs text-slate-300 leading-relaxed">
                    <ChevronRight className="w-4 h-4 text-emerald-500 shrink-0 mt-0.5" />
                    <span>{str}</span>
                  </div>
                ))}
              </CardContent>
            </Card>

            <Card className="border-rose-500/10 bg-rose-950/5">
              <CardHeader className="p-5 pb-2 border-b border-rose-500/10">
                <CardTitle className="text-sm font-bold text-rose-400 flex items-center gap-2">
                  <XCircle className="w-4 h-4" /> Areas for Improvement
                </CardTitle>
              </CardHeader>
              <CardContent className="p-5 space-y-3">
                {data.weaknesses.map((weak, i) => (
                  <div key={i} className="flex items-start gap-2.5 text-xs text-slate-300 leading-relaxed">
                    <ChevronRight className="w-4 h-4 text-rose-500 shrink-0 mt-0.5" />
                    <span>{weak}</span>
                  </div>
                ))}
              </CardContent>
            </Card>

          </div>

          <Card className="border-white/5">
            <CardHeader className="border-b border-white/5">
              <CardTitle className="text-sm font-bold flex items-center gap-2">
                <Award className="w-4 h-4 text-violet-400" /> Question-by-Question Scorecard
              </CardTitle>
              <CardDescription className="text-xs text-slate-400">
                Review specific grading and constructive feedback for each answer given during the session.
              </CardDescription>
            </CardHeader>
            <CardContent className="p-0 divide-y divide-white/5">
              {data.questionEvaluation && data.questionEvaluation.length > 0 ? (
                data.questionEvaluation.map((qEval, i) => (
                  <div key={i} className="p-5 space-y-3">
                    <div className="flex justify-between items-start gap-4">
                      <h4 className="text-xs font-bold text-violet-300">Q{i + 1}: {qEval.question}</h4>
                      <span className={`px-2 py-0.5 rounded-full text-[10px] font-mono font-bold ${
                        qEval.score >= 80 ? "text-emerald-400 bg-emerald-950/40" : qEval.score >= 60 ? "text-amber-400 bg-amber-950/40" : "text-rose-400 bg-rose-950/40"
                      }`}>
                        Score: {qEval.score}/100
                      </span>
                    </div>
                    <div className="space-y-1.5 pl-3 border-l border-violet-500/20">
                      <p className="text-[10px] text-slate-500 font-bold uppercase tracking-wider">Your Answer</p>
                      <p className="text-xs text-slate-300 leading-relaxed italic">"{qEval.answer}"</p>
                    </div>
                    <div className="space-y-1 pl-3 border-l border-slate-700">
                      <p className="text-[10px] text-slate-500 font-bold uppercase tracking-wider">Evaluation & Advice</p>
                      <p className="text-xs text-slate-400 leading-relaxed">{qEval.feedback}</p>
                    </div>
                  </div>
                ))
              ) : (
                <div className="p-6 text-center text-xs text-slate-500">
                  No question breakdown generated. This can occur if the interview was closed early with few questions.
                </div>
              )}
            </CardContent>
          </Card>

        </div>
      )}

    </div>
  );
};
