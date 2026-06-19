import React, { useEffect, useRef, useState } from "react";
import { LiveAvatarSession, SessionEvent, AgentEventsEnum } from "@heygen/liveavatar-web-sdk";
import type { SetupData } from "./SetupScreen";
import { Card, CardContent, CardHeader, CardTitle } from "./ui/card";
import { Button } from "./ui/button";
import { Textarea } from "./ui/textarea";
import { Mic, MicOff, Send, PhoneOff, Loader2, AlertCircle, MessageSquareCode, CheckCircle, Volume2, HelpCircle } from "lucide-react";

interface InterviewScreenProps {
  setupData: SetupData;
  onEndInterview: (messages: Array<{ role: string; content: string }>) => void;
  onBack: () => void;
}

interface SpeechRecognitionWindow extends Window {
  webkitSpeechRecognition: any;
  SpeechRecognition: any;
}

const SpeechRecognition =
  typeof window !== "undefined"
    ? (window as unknown as SpeechRecognitionWindow).SpeechRecognition ||
      (window as unknown as SpeechRecognitionWindow).webkitSpeechRecognition
    : null;

export const InterviewScreen: React.FC<InterviewScreenProps> = ({
  setupData,
  onEndInterview,
  onBack,
}) => {
  const videoRef = useRef<HTMLVideoElement>(null);
  const sessionRef = useRef<LiveAvatarSession | null>(null);
  
  const [sessionState, setSessionState] = useState<"connecting" | "connected" | "disconnected" | "error">("connecting");
  const [errorMessage, setErrorMessage] = useState("");
  const [isAvatarSpeaking, setIsAvatarSpeaking] = useState(false);
  const [messages, setMessages] = useState<Array<{ role: string; content: string }>>([]);
  const [inputText, setInputText] = useState("");
  const [isListening, setIsListening] = useState(false);
  const [elapsedTime, setElapsedTime] = useState(0);
  const [currentStage, setCurrentStage] = useState(1);
  const [loadingResponse, setLoadingResponse] = useState(false);
  const [avatarInitialized, setAvatarInitialized] = useState(false);
  const [isTextOnly, setIsTextOnly] = useState(false);

  const handleStartTextOnly = () => {
    setIsTextOnly(true);
    setSessionState("connected");
    setAvatarInitialized(true);
  };

  const recognitionRef = useRef<any>(null);

  useEffect(() => {
    if (sessionState !== "connected") return;
    const interval = setInterval(() => {
      setElapsedTime((prev) => prev + 1);
    }, 1000);
    return () => clearInterval(interval);
  }, [sessionState]);

  useEffect(() => {
    let activeSession: LiveAvatarSession | null = null;

    const initHeyGen = async () => {
      try {
        setSessionState("connecting");
        
        const tokenResponse = await fetch("http://localhost:3001/api/heygen-token", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ 
            apiKey: setupData.heygenApiKey,
            avatarId: setupData.avatarId
          }),
        });

        if (!tokenResponse.ok) {
          const errData = await tokenResponse.json();
          throw new Error(errData.error || "Failed to fetch HeyGen token from server.");
        }

        const { token } = await tokenResponse.json();

        const session = new LiveAvatarSession(token, {
          voiceChat: false,
        });

        activeSession = session;
        sessionRef.current = session;

        session.on(SessionEvent.SESSION_STATE_CHANGED, (state) => {
          console.log("HeyGen Session State Changed:", state);
        });

        session.on(SessionEvent.SESSION_STREAM_READY, () => {
          console.log("HeyGen WebRTC Stream Ready!");
          if (videoRef.current) {
            session.attach(videoRef.current);
            setSessionState("connected");
          }
        });

        session.on(AgentEventsEnum.AVATAR_SPEAK_STARTED, () => {
          console.log("Avatar speaking started");
          setIsAvatarSpeaking(true);
        });

        session.on(AgentEventsEnum.AVATAR_SPEAK_ENDED, () => {
          console.log("Avatar speaking ended");
          setIsAvatarSpeaking(false);
        });

        session.on(SessionEvent.SESSION_DISCONNECTED, (reason) => {
          console.warn("HeyGen Session disconnected:", reason);
          setSessionState("disconnected");
        });

        await session.start();
        setAvatarInitialized(true);
      } catch (err: any) {
        console.error("Failed to start avatar session:", err);
        setSessionState("error");
        setErrorMessage(err.message || "An unexpected error occurred during HeyGen SDK connection.");
      }
    };

    initHeyGen();

    return () => {
      if (activeSession) {
        activeSession.stop().catch(console.error);
      }
    };
  }, [setupData.heygenApiKey]);

  useEffect(() => {
    if (!SpeechRecognition) {
      console.warn("Speech recognition not supported in this browser.");
      return;
    }

    const rec = new SpeechRecognition();
    rec.continuous = true;
    rec.interimResults = true;
    rec.lang = "en-US";

    rec.onstart = () => {
      setIsListening(true);
    };

    rec.onresult = (event: any) => {
      let interimTranscript = "";
      let finalTranscript = "";

      for (let i = event.resultIndex; i < event.results.length; ++i) {
        if (event.results[i].isFinal) {
          finalTranscript += event.results[i][0].transcript;
        } else {
          interimTranscript += event.results[i][0].transcript;
        }
      }

      if (finalTranscript) {
        setInputText((prev) => prev + (prev ? " " : "") + finalTranscript);
      }
    };

    rec.onerror = (event: any) => {
      console.error("Speech recognition error:", event.error);
      setIsListening(false);
    };

    rec.onend = () => {
      setIsListening(false);
    };

    recognitionRef.current = rec;

    return () => {
      if (recognitionRef.current) {
        recognitionRef.current.stop();
      }
    };
  }, []);

  const toggleListening = () => {
    if (!recognitionRef.current) {
      alert("Microphone Speech-to-Text transcription is not supported in this browser. Please type your answers or use Google Chrome.");
      return;
    }

    if (isListening) {
      recognitionRef.current.stop();
    } else {
      setInputText("");
      recognitionRef.current.start();
    }
  };

  const fetchInterviewerNextTurn = async (updatedHistory: Array<{ role: string; content: string }>) => {
    try {
      setLoadingResponse(true);
      const res = await fetch("http://localhost:3001/api/gemini-chat", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          apiKey: setupData.geminiApiKey,
          candidateName: setupData.candidateName,
          jobDescription: setupData.jobDescription,
          experienceLevel: setupData.experienceLevel,
          resumeText: setupData.resumeText,
          messages: updatedHistory,
        }),
      });

      if (!res.ok) {
        const errData = await res.json();
        throw new Error(errData.error || "Gemini API failed");
      }

      const data = await res.json();
      const aiResponse = data.response;

      const nextHistory = [...updatedHistory, { role: "assistant", content: aiResponse }];
      setMessages(nextHistory);

      const turnCount = nextHistory.filter(m => m.role === "assistant").length;
      if (turnCount >= 4) setCurrentStage(4);
      else if (turnCount >= 3) setCurrentStage(3);
      else if (turnCount >= 2) setCurrentStage(2);
      else setCurrentStage(1);

      if (sessionRef.current && sessionState === "connected") {
        const cleanText = aiResponse.replace(/\s+/g, " ").trim();
        console.log("Instructing avatar to speak response (clean):", cleanText);
        setTimeout(() => {
          if (sessionRef.current) {
            sessionRef.current.repeat(cleanText);
          }
        }, 800);
      }
    } catch (err: any) {
      console.error(err);
      alert("Interviewer failed to process response: " + err.message);
    } finally {
      setLoadingResponse(false);
    }
  };

  useEffect(() => {
    if (sessionState === "connected" && avatarInitialized && messages.length === 0) {
      fetchInterviewerNextTurn([]);
    }
  }, [sessionState, avatarInitialized]);

  const handleSendAnswer = async () => {
    if (!inputText.trim()) return;

    if (isListening && recognitionRef.current) {
      recognitionRef.current.stop();
    }

    const userText = inputText.trim();
    setInputText("");

    const updatedHistory = [...messages, { role: "user", content: userText }];
    setMessages(updatedHistory);

    await fetchInterviewerNextTurn(updatedHistory);
  };

  const formatTime = (secs: number) => {
    const m = Math.floor(secs / 60);
    const s = secs % 60;
    return `${m.toString().padStart(2, "0")}:${s.toString().padStart(2, "0")}`;
  };

  return (
    <div className="min-h-screen bg-slate-950 text-slate-100 flex flex-col items-stretch">
      
      <header className="h-16 border-b border-white/5 flex items-center justify-between px-6 bg-slate-900/60 backdrop-blur-md sticky top-0 z-10">
        <div className="flex items-center gap-3">
          <div className="w-2.5 h-2.5 rounded-full bg-violet-500 animate-pulse" />
          <h2 className="text-md font-bold bg-gradient-to-r from-violet-400 to-slate-200 bg-clip-text text-transparent">
            AI Recruiter (Interviewer Session)
          </h2>
        </div>
        <div className="flex items-center gap-6">
          <div className="text-xs text-slate-400 bg-slate-800/80 border border-white/5 px-3 py-1 rounded-full flex items-center gap-2">
            <span>Interview Timer:</span>
            <span className="font-mono text-violet-400 font-semibold">{formatTime(elapsedTime)}</span>
          </div>
          <Button variant="outline" size="sm" className="h-8 border-rose-500/20 text-rose-400 hover:bg-rose-950/20" onClick={() => onEndInterview(messages)}>
            <PhoneOff className="w-3.5 h-3.5 mr-1.5" /> End Interview
          </Button>
        </div>
      </header>

      <div className="flex-1 grid grid-cols-1 lg:grid-cols-12 gap-6 p-6 overflow-hidden">
        
        <div className="lg:col-span-8 flex flex-col justify-between space-y-4">
          <Card className="flex-1 flex flex-col justify-between border-white/5 overflow-hidden relative group bg-black shadow-2xl">
            
            <div className="absolute top-4 left-4 z-20 flex gap-2">
              <span className={`px-2.5 py-1 rounded-full text-xs font-semibold flex items-center gap-1.5 backdrop-blur-md ${
                sessionState === "connected"
                  ? "bg-emerald-950/80 text-emerald-400 border border-emerald-500/20"
                  : sessionState === "connecting"
                  ? "bg-amber-950/80 text-amber-400 border border-amber-500/20"
                  : "bg-rose-950/80 text-rose-400 border border-rose-500/20"
              }`}>
                {sessionState === "connecting" && <Loader2 className="w-3 h-3 animate-spin" />}
                {sessionState === "connected" && <CheckCircle className="w-3 h-3" />}
                {sessionState === "error" && <AlertCircle className="w-3 h-3" />}
                {sessionState === "connected" ? "Live Stream" : sessionState === "connecting" ? "Setting up WebRTC..." : "Disconnected"}
              </span>

              {sessionState === "connected" && (
                <span className={`px-2.5 py-1 rounded-full text-xs font-semibold flex items-center gap-1.5 backdrop-blur-md transition-all ${
                  isAvatarSpeaking 
                    ? "bg-violet-950/80 text-violet-400 border border-violet-500/25 shadow-[0_0_10px_rgba(124,58,237,0.2)]" 
                    : "bg-slate-900/80 text-slate-400 border border-white/5"
                }`}>
                  <Volume2 className="w-3 h-3" />
                  {isAvatarSpeaking ? "Avatar Speaking..." : "Avatar Listening"}
                </span>
              )}
              {sessionState === "connected" && (
                <button
                  type="button"
                  className="px-2.5 py-1 rounded-full text-xs font-semibold flex items-center gap-1.5 backdrop-blur-md bg-violet-600 hover:bg-violet-500 text-white shadow-lg cursor-pointer transition-all border border-violet-500"
                  onClick={() => {
                    if (videoRef.current) {
                      videoRef.current.muted = false;
                      videoRef.current.play().then(() => {
                        console.log("Explicit user audio activation success");
                      }).catch((e) => {
                        console.error("Failed to play audio on click:", e);
                      });
                    }
                  }}
                >
                  🔊 Click to Unmute / Verify Sound
                </button>
              )}
            </div>

            <div className="flex-1 w-full h-full flex items-center justify-center bg-gradient-to-b from-slate-900 to-black relative">
              
              {sessionState === "connecting" && (
                <div className="flex flex-col items-center gap-3 text-center p-8 max-w-sm">
                  <Loader2 className="h-10 w-10 text-violet-500 animate-spin" />
                  <p className="text-sm font-semibold text-slate-300">Initializing HeyGen Video Stream...</p>
                  <p className="text-xs text-slate-500">Establishing secure WebRTC audio/video connections with the recruiter model.</p>
                </div>
              )}

              {sessionState === "error" && (
                <div className="flex flex-col items-center gap-3 text-center p-8 max-w-md">
                  <AlertCircle className="h-12 w-12 text-rose-500" />
                  <p className="text-md font-semibold text-slate-200">Failed to connect Avatar</p>
                  <p className="text-xs text-slate-400 bg-slate-900 p-3 rounded-lg border border-white/5 font-mono break-all">{errorMessage}</p>
                  <div className="flex flex-col sm:flex-row gap-3 mt-4 w-full justify-center">
                    <Button size="sm" variant="secondary" className="px-4" onClick={onBack}>
                      Go Back
                    </Button>
                    <Button size="sm" variant="default" className="bg-violet-600 hover:bg-violet-500 px-4" onClick={handleStartTextOnly}>
                      Proceed in Text-Only Mode
                    </Button>
                  </div>
                </div>
              )}

              {isTextOnly ? (
                <div className="flex flex-col items-center justify-center text-center p-8 h-full bg-slate-950/40 w-full" style={{ minHeight: "350px" }}>
                  <div className="w-20 h-20 rounded-full bg-violet-600/10 border border-violet-500/20 flex items-center justify-center mb-4 relative">
                    <span className="text-3xl">🤖</span>
                    <span className="absolute inset-0 rounded-full border border-violet-500 animate-ping opacity-20" />
                  </div>
                  <h4 className="text-sm font-semibold text-slate-200">AI Recruiter (Text-Only Fallback)</h4>
                  <p className="text-[11px] text-slate-400 mt-2 max-w-xs leading-relaxed">
                    The interactive avatar is disabled. Continue the interview using the dialogue subtitles and chat logs.
                  </p>
                </div>
              ) : (
                <video
                  ref={videoRef}
                  autoPlay
                  playsInline
                  className={`w-full h-full object-cover transition-opacity duration-700 ${
                    sessionState === "connected" ? "opacity-100" : "opacity-0 absolute"
                  }`}
                  style={{ maxHeight: "calc(100vh - 240px)" }}
                />
              )}

              {sessionState === "connected" && messages.length > 0 && (
                <div className="absolute bottom-6 left-6 right-6 z-10 glass-card p-4 rounded-xl shadow-2xl border-white/5">
                  <p className="text-xs font-semibold text-violet-400 tracking-wider uppercase mb-1">
                    {messages[messages.length - 1].role === "assistant" ? "Interviewer Response" : "You"}
                  </p>
                  <p className="text-sm text-slate-100 font-medium leading-relaxed">
                    {messages[messages.length - 1].content}
                  </p>
                </div>
              )}
            </div>
          </Card>
        </div>

        <div className="lg:col-span-4 flex flex-col gap-4">
          
          <Card className="border-white/5 bg-slate-900/40">
            <CardHeader className="p-4 pb-2">
              <CardTitle className="text-sm font-bold">Interview Stages</CardTitle>
            </CardHeader>
            <CardContent className="p-4 pt-0">
              <div className="space-y-3">
                {[
                  { id: 1, name: "Introduction & Greeting" },
                  { id: 2, name: "Technical / Resume Drill" },
                  { id: 3, name: "Scenario / Behavioral" },
                  { id: 4, name: "Wrap-up & Evaluation" },
                ].map((stage) => (
                  <div key={stage.id} className="flex items-center gap-3 text-xs">
                    <div className={`w-5 h-5 rounded-full flex items-center justify-center font-bold border ${
                      currentStage === stage.id
                        ? "bg-violet-600 text-white border-violet-500 shadow-[0_0_10px_rgba(124,58,237,0.3)] animate-pulse"
                        : currentStage > stage.id
                        ? "bg-emerald-950 text-emerald-400 border-emerald-800"
                        : "bg-slate-900 text-slate-500 border-white/5"
                    }`}>
                      {currentStage > stage.id ? "✓" : stage.id}
                    </div>
                    <span className={currentStage === stage.id ? "text-violet-300 font-semibold" : "text-slate-400"}>
                      {stage.name}
                    </span>
                  </div>
                ))}
              </div>
            </CardContent>
          </Card>

          <Card className="flex-1 flex flex-col justify-between border-white/5 bg-slate-900/40 min-h-[180px] max-h-[360px] overflow-hidden">
            <CardHeader className="p-4 pb-2 border-b border-white/5">
              <CardTitle className="text-sm font-bold flex items-center gap-1.5">
                <MessageSquareCode className="w-4 h-4 text-violet-400" /> Chat Logs
              </CardTitle>
            </CardHeader>
            <CardContent className="p-4 flex-1 overflow-y-auto space-y-4">
              {messages.length === 0 ? (
                <div className="flex flex-col items-center justify-center h-full text-center text-slate-500 p-4">
                  <HelpCircle className="w-8 h-8 opacity-20 mb-2" />
                  <p className="text-xs">No logs yet. The interview greeting will initialize automatically once connected.</p>
                </div>
              ) : (
                messages.map((msg, i) => (
                  <div key={i} className={`flex flex-col ${msg.role === "user" ? "items-end" : "items-start"}`}>
                    <span className={`text-[10px] uppercase font-bold tracking-wider mb-1 ${
                      msg.role === "user" ? "text-slate-400" : "text-violet-400"
                    }`}>
                      {msg.role === "user" ? "You" : "Recruiter"}
                    </span>
                    <p className={`text-xs rounded-xl px-3 py-2.5 max-w-[85%] leading-relaxed ${
                      msg.role === "user"
                        ? "bg-violet-600 text-white rounded-br-none shadow-md"
                        : "bg-slate-800 text-slate-200 rounded-bl-none border border-white/5"
                    }`}>
                      {msg.content}
                    </p>
                  </div>
                ))
              )}
              {loadingResponse && (
                <div className="flex gap-2 items-center text-xs text-slate-400 py-2">
                  <Loader2 className="w-3.5 h-3.5 animate-spin text-violet-400" />
                  <span>AI Recruiter is thinking...</span>
                </div>
              )}
            </CardContent>
          </Card>

          <Card className="border-white/5 bg-slate-900/40 p-4 space-y-3">
            <div className="flex items-center justify-between">
              <span className="text-xs font-semibold text-slate-300">Your Answer:</span>
              
              <Button
                variant={isListening ? "destructive" : "glass"}
                size="sm"
                className="h-8 rounded-full px-3 text-xs"
                onClick={toggleListening}
                disabled={sessionState !== "connected" || loadingResponse}
              >
                {isListening ? (
                  <>
                    <MicOff className="w-3.5 h-3.5 mr-1 text-white animate-pulse" /> Recording
                  </>
                ) : (
                  <>
                    <Mic className="w-3.5 h-3.5 mr-1 text-violet-400" /> Mic Speech
                  </>
                )}
              </Button>
            </div>

            <div className="relative">
              <Textarea
                value={inputText}
                onChange={(e) => setInputText(e.target.value)}
                placeholder={isListening ? "Listening... Speak clearly into your mic." : "Type your response here or use 'Mic Speech'..."}
                className="min-h-[70px] pr-10 focus:border-violet-500/50"
                disabled={sessionState !== "connected" || loadingResponse}
                onKeyDown={(e) => {
                  if (e.key === "Enter" && !e.shiftKey) {
                    e.preventDefault();
                    handleSendAnswer();
                  }
                }}
              />
              <Button
                size="icon"
                variant="ghost"
                className="absolute bottom-2 right-2 h-7 w-7 text-violet-400 hover:bg-violet-950/20 disabled:opacity-30"
                disabled={!inputText.trim() || loadingResponse}
                onClick={handleSendAnswer}
              >
                <Send className="w-3.5 h-3.5" />
              </Button>
            </div>

            <div className="text-[10px] text-slate-500 flex items-center justify-between border-t border-white/5 pt-2">
              <span>Press Enter to Submit</span>
              <span>Web Speech API transcription</span>
            </div>
          </Card>

        </div>

      </div>
    </div>
  );
};
