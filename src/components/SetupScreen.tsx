import React, { useState } from "react";
import { Card, CardContent, CardDescription, CardFooter, CardHeader, CardTitle } from "./ui/card";
import { Input } from "./ui/input";
import { Textarea } from "./ui/textarea";
import { Button } from "./ui/button";
import { Briefcase, User, FileText, Key, Video, UserCheck } from "lucide-react";

export interface SetupData {
  candidateName: string;
  jobDescription: string;
  experienceLevel: string;
  resumeText: string;
  heygenApiKey: string;
  geminiApiKey: string;
  avatarId: string;
}

interface SetupScreenProps {
  onStart: (data: SetupData) => void;
}

const JOB_PRESETS = [
  {
    title: "Frontend Developer (React+TS)",
    jd: "Looking for a Frontend Engineer with strong React, TypeScript, and Tailwind CSS skills. Experience with responsive UI design, performance optimization, and API integration is highly valued.",
  },
  {
    title: "Backend Engineer (Node/Python)",
    jd: "Seeking a Backend Engineer proficient in Node.js/Express or Python. Experienced in API design, database modeling (SQL/NoSQL), authentication flows, and server scaling.",
  },
  {
    title: "Product Manager",
    jd: "Seeking a PM to lead cross-functional teams, gather requirements, write PRDs, define product roadmaps, and align development schedules with business value.",
  },
  {
    title: "Data Scientist",
    jd: "Looking for a Data Scientist to build machine learning models, analyze user data, write clean SQL/Python scripts, and visualize trends to drive business decisions.",
  },
];

export const SetupScreen: React.FC<SetupScreenProps> = ({ onStart }) => {
  const [candidateName, setCandidateName] = useState("");
  const [jobType, setJobType] = useState("Frontend Developer (React+TS)");
  const [customJobDescription, setCustomJobDescription] = useState("");
  const [experienceLevel, setExperienceLevel] = useState("Mid-level");
  const [resumeText, setResumeText] = useState("");
  const [heygenApiKey, setHeygenApiKey] = useState("");
  const [geminiApiKey, setGeminiApiKey] = useState("");
  const [avatarId, setAvatarId] = useState("65f9e3c9-d48b-4118-b73a-4ae2e3cbb8f0");

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!candidateName) {
      alert("Please enter your name");
      return;
    }

    let jobDescription = customJobDescription;
    if (jobType !== "Custom") {
      const preset = JOB_PRESETS.find(p => p.title === jobType);
      jobDescription = preset ? preset.jd : "";
    }

    onStart({
      candidateName,
      jobDescription,
      experienceLevel,
      resumeText,
      heygenApiKey,
      geminiApiKey,
      avatarId,
    });
  };

  const handlePresetSelect = (title: string) => {
    setJobType(title);
    if (title !== "Custom") {
      const preset = JOB_PRESETS.find(p => p.title === title);
      setCustomJobDescription(preset ? preset.jd : "");
    } else {
      setCustomJobDescription("");
    }
  };

  return (
    <div className="min-h-screen flex items-center justify-center p-4 bg-gradient-to-br from-slate-950 via-slate-900 to-indigo-950/40">
      <div className="w-full max-w-4xl grid grid-cols-1 md:grid-cols-12 gap-6 items-stretch my-8">
        
        {/* Left Side: Branding / Intro Card */}
        <div className="md:col-span-4 flex flex-col justify-between p-8 rounded-2xl border border-violet-500/20 bg-gradient-to-b from-indigo-950/80 to-slate-950 shadow-2xl glass">
          <div className="space-y-6">
            <div className="flex h-12 w-12 items-center justify-center rounded-xl bg-violet-600 shadow-[0_0_20px_rgba(124,58,237,0.5)]">
              <UserCheck className="h-6 w-6 text-white" />
            </div>
            <div>
              <h1 className="text-2xl font-bold bg-gradient-to-r from-violet-400 via-fuchsia-300 to-indigo-200 bg-clip-text text-transparent">
                Avatar Recruiter
              </h1>
              <p className="text-sm text-slate-400 mt-2">
                Conduct professional simulated interviews driven by a real-time HeyGen avatar and graded by Google Gemini.
              </p>
            </div>
            <div className="space-y-3 pt-4">
              <div className="flex items-start gap-3">
                <div className="w-6 h-6 rounded-full bg-violet-900/50 flex items-center justify-center text-xs text-violet-300 shrink-0 font-bold border border-violet-700/30">1</div>
                <p className="text-xs text-slate-300">Set up your profile, job description, and resume highlights.</p>
              </div>
              <div className="flex items-start gap-3">
                <div className="w-6 h-6 rounded-full bg-violet-900/50 flex items-center justify-center text-xs text-violet-300 shrink-0 font-bold border border-violet-700/30">2</div>
                <p className="text-xs text-slate-300">Talk to the AI Recruiter via WebRTC stream and mic input.</p>
              </div>
              <div className="flex items-start gap-3">
                <div className="w-6 h-6 rounded-full bg-violet-900/50 flex items-center justify-center text-xs text-violet-300 shrink-0 font-bold border border-violet-700/30">3</div>
                <p className="text-xs text-slate-300">Get a detailed evaluation dashboard scorecard analyzing your answers.</p>
              </div>
            </div>
          </div>
          <div className="text-slate-500 text-[10px] pt-6 border-t border-white/5">
            Requires camera/mic permissions. API keys can be supplied in `.env` or input on the right.
          </div>
        </div>

        {/* Right Side: Setup Form Card */}
        <Card className="md:col-span-8 flex flex-col justify-between border-white/10 shadow-2xl glass-card">
          <CardHeader className="pb-4 border-b border-white/5">
            <CardTitle className="text-xl font-bold bg-gradient-to-r from-white to-slate-400 bg-clip-text text-transparent">
              Configure Interview Simulation
            </CardTitle>
            <CardDescription className="text-slate-400">
              Prepare the recruiter with your information.
            </CardDescription>
          </CardHeader>
          <form onSubmit={handleSubmit} className="flex-1 flex flex-col justify-between">
            <CardContent className="space-y-5 pt-6">
              
              {/* Row 1: Candidate Name & Experience */}
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div className="space-y-1.5">
                  <label className="text-xs font-semibold text-slate-300 flex items-center gap-1.5">
                    <User className="w-3.5 h-3.5 text-violet-400" /> Full Name
                  </label>
                  <Input
                    required
                    value={candidateName}
                    onChange={(e) => setCandidateName(e.target.value)}
                    placeholder="E.g., Jane Doe"
                    className="focus:border-violet-500/50"
                  />
                </div>
                <div className="space-y-1.5">
                  <label className="text-xs font-semibold text-slate-300 flex items-center gap-1.5">
                    <Briefcase className="w-3.5 h-3.5 text-violet-400" /> Experience Level
                  </label>
                  <select
                    value={experienceLevel}
                    onChange={(e) => setExperienceLevel(e.target.value)}
                    className="flex h-9 w-full rounded-md border border-input bg-transparent px-3 py-1 text-sm shadow-sm transition-colors focus-visible:outline-none focus-visible:ring-1 focus-visible:ring-ring disabled:cursor-not-allowed disabled:opacity-50 glass focus:bg-slate-900/50 border-white/10 text-slate-200"
                  >
                    <option value="Junior-level" className="bg-slate-950 text-slate-200">Junior-level</option>
                    <option value="Mid-level" className="bg-slate-950 text-slate-200">Mid-level</option>
                    <option value="Senior-level" className="bg-slate-950 text-slate-200">Senior-level</option>
                    <option value="Lead / Principal" className="bg-slate-950 text-slate-200">Lead / Principal</option>
                  </select>
                </div>
              </div>

              {/* Row 2: Job Selection Preset */}
              <div className="space-y-1.5">
                <label className="text-xs font-semibold text-slate-300 flex items-center gap-1.5">
                  <Briefcase className="w-3.5 h-3.5 text-violet-400" /> Job Preset Selection
                </label>
                <div className="flex flex-wrap gap-2">
                  {JOB_PRESETS.map((preset) => (
                    <button
                      key={preset.title}
                      type="button"
                      onClick={() => handlePresetSelect(preset.title)}
                      className={`px-3 py-1.5 rounded-lg text-xs font-medium border transition-all ${
                        jobType === preset.title
                          ? "bg-violet-600 text-white border-violet-500 shadow-[0_0_10px_rgba(124,58,237,0.3)]"
                          : "border-white/5 bg-white/5 text-slate-400 hover:bg-white/10 hover:text-slate-200"
                      }`}
                    >
                      {preset.title.split(" (")[0]}
                    </button>
                  ))}
                  <button
                    type="button"
                    onClick={() => handlePresetSelect("Custom")}
                    className={`px-3 py-1.5 rounded-lg text-xs font-medium border transition-all ${
                      jobType === "Custom"
                        ? "bg-violet-600 text-white border-violet-500 shadow-[0_0_10px_rgba(124,58,237,0.3)]"
                        : "border-white/5 bg-white/5 text-slate-400 hover:bg-white/10 hover:text-slate-200"
                    }`}
                  >
                    Custom JD
                  </button>
                </div>
              </div>

              {/* Job Description */}
              <div className="space-y-1.5">
                <label className="text-xs font-semibold text-slate-300 flex items-center gap-1.5">
                  <FileText className="w-3.5 h-3.5 text-violet-400" /> Job Description
                </label>
                <Textarea
                  value={customJobDescription}
                  onChange={(e) => {
                    setCustomJobDescription(e.target.value);
                    if (jobType !== "Custom") setJobType("Custom");
                  }}
                  placeholder="Paste the target job description or requirements here..."
                  className="min-h-[70px] focus:border-violet-500/50 placeholder:text-slate-600"
                  required
                />
              </div>

              {/* Resume Highlights */}
              <div className="space-y-1.5">
                <label className="text-xs font-semibold text-slate-300 flex items-center gap-1.5">
                  <FileText className="w-3.5 h-3.5 text-violet-400" /> Resume / Core Skills
                </label>
                <Textarea
                  value={resumeText}
                  onChange={(e) => setResumeText(e.target.value)}
                  placeholder="Paste your resume highlights, education, projects, or core tech stack..."
                  className="min-h-[70px] focus:border-violet-500/50 placeholder:text-slate-600"
                />
              </div>

              {/* Choose Avatar & API Keys Grid */}
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 border-t border-white/5 pt-4">
                <div className="space-y-1.5">
                  <label className="text-xs font-semibold text-slate-300 flex items-center gap-1.5">
                    <Video className="w-3.5 h-3.5 text-violet-400" /> Recruiter Avatar ID (UUID)
                  </label>
                  <Input
                    value={avatarId}
                    onChange={(e) => setAvatarId(e.target.value)}
                    placeholder="Enter Avatar UUID"
                    className="focus:border-violet-500/50 text-xs"
                    required
                  />
                  <p className="text-[10px] text-slate-500 leading-tight">
                    Prefilled with HeyGen's Sandbox Avatar. Paste your own custom avatar UUID from <a href="https://app.liveavatar.com" target="_blank" rel="noopener noreferrer" className="text-violet-400 hover:underline">app.liveavatar.com</a>.
                  </p>
                </div>
                
                <div className="space-y-1.5">
                  <label className="text-xs font-semibold text-slate-300 flex items-center gap-1.5">
                    <Key className="w-3.5 h-3.5 text-violet-400" /> API Overrides (Optional)
                  </label>
                  <div className="space-y-2">
                    <Input
                      type="text"
                      value={heygenApiKey}
                      onChange={(e) => setHeygenApiKey(e.target.value)}
                      placeholder="HeyGen API Key override"
                      className="h-8 text-xs placeholder:text-slate-600"
                      autoComplete="off"
                    />
                    <Input
                      type="text"
                      value={geminiApiKey}
                      onChange={(e) => setGeminiApiKey(e.target.value)}
                      placeholder="Gemini API Key override"
                      className="h-8 text-xs placeholder:text-slate-600"
                      autoComplete="off"
                    />
                  </div>
                </div>
              </div>

            </CardContent>
            <CardFooter className="pb-6 pt-4 border-t border-white/5 flex justify-end">
              <Button type="submit" variant="default" className="w-full sm:w-auto bg-violet-600 hover:bg-violet-500 font-semibold px-6 py-2.5 shadow-[0_0_20px_rgba(124,58,237,0.3)] hover:shadow-[0_0_25px_rgba(124,58,237,0.5)] transition-all">
                Launch Interviewer
              </Button>
            </CardFooter>
          </form>
        </Card>

      </div>
    </div>
  );
};
