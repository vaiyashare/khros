import React, { useState, useEffect, useRef } from "react";
import { db, auth } from "../firebase";
import { collection, addDoc } from "firebase/firestore";
import { 
  Mic, 
  MicOff, 
  Send, 
  PlusCircle, 
  MinusCircle, 
  Sparkles, 
  RefreshCw, 
  Check, 
  X, 
  HelpCircle,
  FileText,
  DollarSign,
  User,
  Calendar,
  AlertCircle
} from "lucide-react";
import { AIAnalysisResult } from "../types";

interface TransactionFormProps {
  onTransactionAdded: () => void;
}

export default function TransactionForm({ onTransactionAdded }: TransactionFormProps) {
  const [activeTab, setActiveTab] = useState<"ai" | "manual">("ai");
  const [inputText, setInputText] = useState("");
  const [isRecording, setIsRecording] = useState(false);
  const [isAnalyzing, setIsAnalyzing] = useState(false);
  const [error, setError] = useState("");
  
  // Speech Recognition reference
  const recognitionRef = useRef<any>(null);
  const [speechSupported, setSpeechSupported] = useState(true);

  // AI Suggestion state
  const [aiSuggestion, setAiSuggestion] = useState<AIAnalysisResult | null>(null);
  
  // Edited form values from AI Suggestion
  const [suggestedType, setSuggestedType] = useState<"income" | "expense">("expense");
  const [suggestedAmount, setSuggestedAmount] = useState<string>("");
  const [suggestedCategory, setSuggestedCategory] = useState<string>("");
  const [suggestedPurpose, setSuggestedPurpose] = useState<string>("");
  const [suggestedSource, setSuggestedSource] = useState<string>("");
  const [suggestedDate, setSuggestedDate] = useState<string>(
    new Date().toISOString().split("T")[0]
  );
  const [suggestedTime, setSuggestedTime] = useState<string>(
    new Date().toLocaleTimeString("en-US", { hour12: false, hour: "2-digit", minute: "2-digit" })
  );

  // Manual Form States
  const [manualType, setManualType] = useState<"income" | "expense">("expense");
  const [manualAmount, setManualAmount] = useState("");
  const [manualCategory, setManualCategory] = useState("অন্যান্য");
  const [manualPurpose, setManualPurpose] = useState("");
  const [manualSource, setManualSource] = useState("");
  const [manualDate, setManualDate] = useState(
    new Date().toISOString().split("T")[0]
  );
  const [manualTime, setManualTime] = useState<string>(
    new Date().toLocaleTimeString("en-US", { hour12: false, hour: "2-digit", minute: "2-digit" })
  );
  const [manualSaving, setManualSaving] = useState(false);

  const getQuickPurposes = (cat: string) => {
    switch (cat) {
      case "খাবার ও বাজার":
        return ["বাজার খরচ", "দুপুরের খাবার", "সকালের নাস্তা", "রেস্টুরেন্ট বিল", "চা-নাস্তা"];
      case "যাতায়াত ও ভ্রমণ":
        return ["রিকশা ভাড়া", "বাস ভাড়া", "সিএনজি ভাড়া", "জ্বালানি খরচ", "বাইক রাইড"];
      case "বেতন ও আয়":
        return ["মাসিক বেতন", "ফ্রিল্যান্সিং আয়", "পকেট মানি", "পার্ট-টাইম কাজ"];
      case "উপহার ও সাহায্য":
        return ["উপহার", "দান ও সাহায্য", "বকশিস"];
      case "ইউটিলিটি ও বিল":
        return ["বিদ্যুৎ বিল", "ইন্টারনেট বিল", "মোবাইল রিচার্জ", "গ্যাস বিল", "পানি বিল"];
      case "চিকিৎসা ও ঔষধ":
        return ["ঔষধ ক্রয়", "ডাক্তার ফি", "মেডিকেল টেস্ট"];
      case "ব্যবসা":
        return ["পণ্য ক্রয়", "কাস্টমার পেমেন্ট", "দোকান ভাড়া"];
      case "পড়াশোনা":
        return ["বই খাতা", "টিউশন ফি", "অনলাইন কোর্স"];
      case "বিনোদন":
        return ["মুভি টিকিট", "ঘোরাঘুরি", "গেম রিচার্জ"];
      default:
        return ["পকেট খরচ", "ধার দেওয়া", "অন্যান্য খরচ"];
    }
  };

  // List of standard categories
  const categories = [
    "খাবার ও বাজার",
    "যাতায়াত ও ভ্রমণ",
    "বেতন ও আয়",
    "উপহার ও সাহায্য",
    "ইউটিলিটি ও বিল",
    "চিকিৎসা ও ঔষধ",
    "ব্যবসা",
    "পড়াশোনা",
    "বিনোদন",
    "অন্যান্য"
  ];

  useEffect(() => {
    // Initialize Web Speech API
    // @ts-ignore
    const SpeechRecognition = window.SpeechRecognition || window.webkitSpeechRecognition;
    if (!SpeechRecognition) {
      setSpeechSupported(false);
      return;
    }

    const rec = new SpeechRecognition();
    rec.continuous = false;
    rec.interimResults = false;
    rec.lang = "bn-BD"; // Bengali (Bangladesh) language selection

    rec.onstart = () => {
      setIsRecording(true);
      setError("");
    };

    rec.onresult = (event: any) => {
      const transcript = event.results[0][0].transcript;
      setInputText((prev) => (prev ? prev + " " + transcript : transcript));
    };

    rec.onerror = (event: any) => {
      console.error("Speech Recognition Error:", event.error);
      if (event.error === "not-allowed") {
        setError("মাইক্রোফোনের অনুমতি পাওয়া যায়নি। ব্রাউজার সেটিংসে অনুমতি দিন।");
      } else {
        setError("ভয়েস ইনপুট নিতে সমস্যা হয়েছে। পুনরায় চেষ্টা করুন।");
      }
      setIsRecording(false);
    };

    rec.onend = () => {
      setIsRecording(false);
    };

    recognitionRef.current = rec;
  }, []);

  const handleToggleRecording = () => {
    if (!speechSupported) {
      setError("আপনার ব্রাউজারে ভয়েস রিকগনিশন সাপোর্ট করে না। অনুগ্রহ করে ক্রোম ব্রাউজার ব্যবহার করুন।");
      return;
    }

    if (isRecording) {
      recognitionRef.current.stop();
    } else {
      setError("");
      try {
        recognitionRef.current.start();
      } catch (err) {
        console.error("Failed to start speech recognition:", err);
      }
    }
  };

  const handleAnalyzeWithAI = async () => {
    if (!inputText.trim()) {
      setError("অনুগ্রহ করে কোনো বাক্য লিখুন বা ভয়েস বোতাম চেপে মুখে বলুন।");
      return;
    }

    setIsAnalyzing(true);
    setError("");
    setAiSuggestion(null);

    try {
      const res = await fetch("/api/parse-transaction", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ text: inputText })
      });

      if (!res.ok) {
        throw new Error("API analysis failed");
      }

      const data: AIAnalysisResult = await res.json();
      
      setAiSuggestion(data);
      setSuggestedType(data.type === "income" ? "income" : "expense");
      setSuggestedAmount(data.amount ? data.amount.toString() : "");
      setSuggestedCategory(data.category || "অন্যান্য");
      setSuggestedPurpose(data.purpose || inputText);
      setSuggestedSource(data.sourceOrPerson || "");
    } catch (err) {
      console.error(err);
      setError("এআই সার্ভারে যোগাযোগ করতে সমস্যা হয়েছে। দয়া করে ম্যানুয়াল ইনপুট ব্যবহার করুন।");
    } finally {
      setIsAnalyzing(false);
    }
  };

  const handleSaveAISuggestion = async (e: React.FormEvent) => {
    e.preventDefault();
    const user = auth.currentUser;
    if (!user) return;

    const amountNum = parseFloat(suggestedAmount);
    if (isNaN(amountNum) || amountNum <= 0) {
      setError("অনুগ্রহ করে সঠিক টাকার পরিমাণ দিন।");
      return;
    }

    try {
      await addDoc(collection(db, "transactions"), {
        userId: user.uid,
        type: suggestedType,
        amount: amountNum,
        category: suggestedCategory,
        purpose: suggestedPurpose || "অনির্দিষ্ট",
        sourceOrPerson: suggestedSource || "",
        date: suggestedDate,
        time: suggestedTime,
        createdAt: Date.now(),
        originalText: inputText
      });

      // Clear input fields and suggestion
      setInputText("");
      setAiSuggestion(null);
      onTransactionAdded();
    } catch (err) {
      console.error(err);
      setError("লেনদেনটি সংরক্ষণ করতে সমস্যা হয়েছে। পুনরায় চেষ্টা করুন।");
    }
  };

  const handleSaveManual = async (e: React.FormEvent) => {
    e.preventDefault();
    const user = auth.currentUser;
    if (!user) return;

    const amountNum = parseFloat(manualAmount);
    if (isNaN(amountNum) || amountNum <= 0) {
      setError("অনুগ্রহ করে সঠিক টাকার পরিমাণ দিন।");
      return;
    }

    if (!manualPurpose.trim()) {
      setError("অনুগ্রহ করে ব্যয়ের উদ্দেশ্য বা আয়ের উৎস লিখুন।");
      return;
    }

    setManualSaving(true);
    setError("");

    try {
      await addDoc(collection(db, "transactions"), {
        userId: user.uid,
        type: manualType,
        amount: amountNum,
        category: manualCategory,
        purpose: manualPurpose,
        sourceOrPerson: manualSource,
        date: manualDate,
        time: manualTime,
        createdAt: Date.now()
      });

      // Reset Form
      setManualAmount("");
      setManualPurpose("");
      setManualSource("");
      onTransactionAdded();
    } catch (err) {
      console.error(err);
      setError("লেনদেনটি সংরক্ষণ করতে সমস্যা হয়েছে। পুনরায় চেষ্টা করুন।");
    } finally {
      setManualSaving(false);
    }
  };

  return (
    <div id="transaction-input-container" className="space-y-6">
      <div className="flex border-b border-slate-100 pb-2 mb-6">
        <button
          onClick={() => { setActiveTab("ai"); setError(""); }}
          className={`flex-1 pb-3 text-center font-semibold text-sm transition-all flex items-center justify-center gap-2 relative ${
            activeTab === "ai" ? "text-teal-600" : "text-slate-400 hover:text-slate-600"
          }`}
        >
          <Sparkles className="w-4 h-4 text-teal-500" />
          <span>এআই ইনপুট (ভয়েস/লিখে)</span>
          {activeTab === "ai" && <div className="absolute bottom-0 left-0 right-0 h-0.5 bg-teal-600 rounded-full" />}
        </button>
        <button
          onClick={() => { setActiveTab("manual"); setError(""); }}
          className={`flex-1 pb-3 text-center font-semibold text-sm transition-all flex items-center justify-center gap-2 relative ${
            activeTab === "manual" ? "text-teal-600" : "text-slate-400 hover:text-slate-600"
          }`}
        >
          <PlusCircle className="w-4 h-4 text-slate-400" />
          <span>ম্যানুয়াল ইনপুট</span>
          {activeTab === "manual" && <div className="absolute bottom-0 left-0 right-0 h-0.5 bg-teal-600 rounded-full" />}
        </button>
      </div>

      {error && (
        <div className="p-3 bg-red-50 border border-red-100 rounded-xl text-xs text-red-600 font-medium mb-4 flex items-start gap-2 animate-pulse">
          <AlertCircle className="w-4 h-4 shrink-0 mt-0.5" />
          <span>{error}</span>
        </div>
      )}

      {/* AI VOICE/TEXT TAB */}
      {activeTab === "ai" && (
        <div className="space-y-4">
          {!aiSuggestion ? (
            <div>
              <p className="text-xs text-slate-500 mb-2 leading-relaxed flex items-center gap-1.5 font-medium">
                <HelpCircle className="w-4 h-4 text-slate-400" />
                <span>যেমন বলুন: “রহিমকে ৫০০ টাকা যাতায়াত ভাড়া দিলাম” অথবা “বেতন পেলাম ২০০০০ টাকা”</span>
              </p>
              
              <div className="relative border border-slate-200 focus-within:border-teal-500 rounded-2xl bg-slate-50/50 p-2 transition-all">
                <textarea
                  placeholder="এখানে বাংলায় লেনদেনের বিবরণ লিখুন অথবা মাইক্রোফোন বোতাম চেপে বলুন..."
                  value={inputText}
                  onChange={(e) => setInputText(e.target.value)}
                  className="w-full h-28 px-3 py-2 bg-transparent text-slate-700 text-sm focus:outline-none resize-none"
                />

                <div className="flex justify-between items-center pt-2 border-t border-slate-100 px-2">
                  <div className="flex items-center gap-2">
                    <button
                      type="button"
                      onClick={handleToggleRecording}
                      className={`p-3 rounded-full transition-all flex items-center justify-center ${
                        isRecording 
                          ? "bg-red-500 text-white animate-pulse shadow-md shadow-red-500/20 scale-105" 
                          : "bg-teal-50 text-teal-600 hover:bg-teal-100 border border-teal-100/50"
                      }`}
                      title={isRecording ? "রেকর্ডিং বন্ধ করুন" : "ভয়েস দিয়ে বলুন (বাংলা)"}
                    >
                      {isRecording ? <MicOff className="w-5 h-5" /> : <Mic className="w-5 h-5" />}
                    </button>
                    {isRecording && (
                      <span className="text-xs font-semibold text-red-500 animate-pulse flex items-center gap-1">
                        <span className="w-2 h-2 rounded-full bg-red-500 inline-block"></span>
                        আপনার ভয়েস রেকর্ড হচ্ছে...
                      </span>
                    )}
                  </div>

                  <button
                    onClick={handleAnalyzeWithAI}
                    disabled={isAnalyzing || !inputText.trim()}
                    className="py-2.5 px-5 bg-teal-600 hover:bg-teal-700 disabled:opacity-50 text-white font-medium rounded-xl text-sm transition-all shadow-md hover:shadow-lg flex items-center gap-2"
                  >
                    {isAnalyzing ? (
                      <>
                        <RefreshCw className="w-4 h-4 animate-spin" />
                        <span>বিশ্লেষণ চলছে...</span>
                      </>
                    ) : (
                      <>
                        <Sparkles className="w-4 h-4 text-yellow-300" />
                        <span>এআই বিশ্লেষণ</span>
                      </>
                    )}
                  </button>
                </div>
              </div>
            </div>
          ) : (
            /* AI CONFIRMATION PANEL */
            <form onSubmit={handleSaveAISuggestion} className="bg-slate-50/50 border border-teal-100/60 rounded-3xl p-5 space-y-4 animate-in fade-in slide-in-from-bottom-2 duration-300">
              <div className="flex items-center justify-between border-b border-teal-100/50 pb-2.5">
                <div className="flex items-center gap-2 text-teal-700">
                  <Sparkles className="w-5 h-5 text-teal-600" />
                  <span className="font-bold text-sm">এআই বিশ্লেষণ সম্পন্ন হয়েছে!</span>
                </div>
                <button
                  type="button"
                  onClick={() => setAiSuggestion(null)}
                  className="p-1 text-slate-400 hover:text-slate-600 transition-all"
                  title="পুনরায় চেষ্টা করুন"
                >
                  <X className="w-5 h-5" />
                </button>
              </div>

              {aiSuggestion.explanation && (
                <div className="p-2.5 bg-teal-50/40 rounded-xl text-xs text-teal-800 font-medium leading-relaxed border border-teal-100/20">
                  💡 {aiSuggestion.explanation}
                </div>
              )}

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                {/* Transaction Type */}
                <div>
                  <label className="block text-xs font-semibold text-slate-500 mb-1">লেনদেনের ধরন</label>
                  <div className="flex gap-2">
                    <button
                      type="button"
                      onClick={() => setSuggestedType("income")}
                      className={`flex-1 py-2 rounded-xl text-sm font-semibold border flex items-center justify-center gap-2 transition-all ${
                        suggestedType === "income"
                          ? "bg-emerald-50 border-emerald-500 text-emerald-700"
                          : "bg-white border-slate-200 text-slate-500 hover:bg-slate-50"
                      }`}
                    >
                      <PlusCircle className="w-4 h-4" />
                      <span>আয় (Income)</span>
                    </button>
                    <button
                      type="button"
                      onClick={() => setSuggestedType("expense")}
                      className={`flex-1 py-2 rounded-xl text-sm font-semibold border flex items-center justify-center gap-2 transition-all ${
                        suggestedType === "expense"
                          ? "bg-rose-50 border-rose-500 text-rose-700"
                          : "bg-white border-slate-200 text-slate-500 hover:bg-slate-50"
                      }`}
                    >
                      <MinusCircle className="w-4 h-4" />
                      <span>ব্যয় (Expense)</span>
                    </button>
                  </div>
                </div>

                {/* Amount */}
                <div>
                  <label className="block text-xs font-semibold text-slate-500 mb-1">টাকার পরিমাণ (৳)</label>
                  <div className="relative">
                    <span className="absolute inset-y-0 left-0 pl-3 flex items-center text-slate-400 font-medium text-sm">৳</span>
                    <input
                      type="number"
                      required
                      placeholder="0.00"
                      value={suggestedAmount}
                      onChange={(e) => setSuggestedAmount(e.target.value)}
                      className="w-full pl-8 pr-4 py-2 bg-white border border-slate-200 rounded-xl focus:outline-none focus:ring-2 focus:ring-teal-500/20 focus:border-teal-500 text-sm font-semibold text-slate-800"
                    />
                  </div>
                </div>

                {/* Category */}
                <div>
                  <label className="block text-xs font-semibold text-slate-500 mb-1">খাত / ক্যাটাগরি</label>
                  <select
                    value={suggestedCategory}
                    onChange={(e) => setSuggestedCategory(e.target.value)}
                    className="w-full px-3 py-2 bg-white border border-slate-200 rounded-xl focus:outline-none focus:ring-2 focus:ring-teal-500/20 focus:border-teal-500 text-sm text-slate-700"
                  >
                    {categories.map((cat) => (
                      <option key={cat} value={cat}>{cat}</option>
                    ))}
                  </select>
                </div>

                {/* Source or Person */}
                <div>
                  <label className="block text-xs font-semibold text-slate-500 mb-1">কার কাছ থেকে বা কাকে দেওয়া</label>
                  <div className="relative">
                    <span className="absolute inset-y-0 left-0 pl-3 flex items-center text-slate-400">
                      <User className="w-4 h-4" />
                    </span>
                    <input
                      type="text"
                      placeholder="ব্যক্তি বা মাধ্যমের নাম (ঐচ্ছিক)"
                      value={suggestedSource}
                      onChange={(e) => setSuggestedSource(e.target.value)}
                      className="w-full pl-9 pr-4 py-2 bg-white border border-slate-200 rounded-xl focus:outline-none focus:ring-2 focus:ring-teal-500/20 focus:border-teal-500 text-sm text-slate-700"
                    />
                  </div>
                </div>

                {/* Purpose */}
                <div className="sm:col-span-2 space-y-2">
                  <label className="block text-xs font-semibold text-slate-500 mb-1">উদ্দেশ্য / বিবরণ</label>
                  <div className="relative">
                    <span className="absolute inset-y-0 left-0 pl-3 flex items-center text-slate-400">
                      <FileText className="w-4 h-4" />
                    </span>
                    <input
                      type="text"
                      required
                      placeholder="কী কারণে বা কিসের জন্য"
                      value={suggestedPurpose}
                      onChange={(e) => setSuggestedPurpose(e.target.value)}
                      className="w-full pl-9 pr-4 py-2 bg-white border border-slate-200 rounded-xl focus:outline-none focus:ring-2 focus:ring-teal-500/20 focus:border-teal-500 text-sm text-slate-700"
                    />
                  </div>
                  {/* Quick-fill tags for AI mode (Auto Name) */}
                  <div className="flex flex-wrap gap-1.5 pt-1">
                    {getQuickPurposes(suggestedCategory).map((tag) => (
                      <button
                        key={tag}
                        type="button"
                        onClick={() => setSuggestedPurpose(tag)}
                        className="px-2.5 py-1 bg-slate-100 hover:bg-teal-50 hover:text-teal-600 text-slate-600 text-[10px] font-bold rounded-lg transition-all cursor-pointer"
                      >
                        + {tag}
                      </button>
                    ))}
                  </div>
                </div>

                {/* Date & Time */}
                <div>
                  <label className="block text-xs font-semibold text-slate-500 mb-1">তারিখ</label>
                  <div className="relative">
                    <span className="absolute inset-y-0 left-0 pl-3 flex items-center text-slate-400">
                      <Calendar className="w-4 h-4" />
                    </span>
                    <input
                      type="date"
                      required
                      value={suggestedDate}
                      onChange={(e) => setSuggestedDate(e.target.value)}
                      className="w-full pl-9 pr-4 py-2 bg-white border border-slate-200 rounded-xl focus:outline-none focus:ring-2 focus:ring-teal-500/20 focus:border-teal-500 text-sm text-slate-700"
                    />
                  </div>
                </div>

                <div>
                  <label className="block text-xs font-semibold text-slate-500 mb-1">সময়</label>
                  <input
                    type="time"
                    required
                    value={suggestedTime}
                    onChange={(e) => setSuggestedTime(e.target.value)}
                    className="w-full px-3 py-2 bg-white border border-slate-200 rounded-xl focus:outline-none focus:ring-2 focus:ring-teal-500/20 focus:border-teal-500 text-sm text-slate-700"
                  />
                </div>
              </div>

              <div className="flex gap-3 justify-end pt-2">
                <button
                  type="button"
                  onClick={() => setAiSuggestion(null)}
                  className="px-4 py-2.5 bg-slate-100 hover:bg-slate-200 text-slate-600 text-xs font-semibold rounded-xl transition-all"
                >
                  বাতিল করুন
                </button>
                <button
                  type="submit"
                  className="px-5 py-2.5 bg-teal-600 hover:bg-teal-700 text-white text-xs font-semibold rounded-xl transition-all shadow-md flex items-center gap-1.5"
                >
                  <Check className="w-4 h-4" />
                  <span>হিসাবটি যুক্ত করুন</span>
                </button>
              </div>
            </form>
          )}
        </div>
      )}

      {/* MANUAL ENTRY TAB */}
      {activeTab === "manual" && (
        <form onSubmit={handleSaveManual} className="space-y-4">
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            {/* Type */}
            <div>
              <label className="block text-xs font-semibold text-slate-500 mb-1">লেনদেনের ধরন</label>
              <div className="flex gap-2">
                <button
                  type="button"
                  onClick={() => setManualType("income")}
                  className={`flex-1 py-2.5 rounded-xl text-sm font-semibold border flex items-center justify-center gap-2 transition-all ${
                    manualType === "income"
                      ? "bg-emerald-50 border-emerald-500 text-emerald-700"
                      : "bg-slate-50 border-slate-200 text-slate-500 hover:bg-slate-100"
                  }`}
                >
                  <PlusCircle className="w-4 h-4" />
                  <span>আয় (Income)</span>
                </button>
                <button
                  type="button"
                  onClick={() => setManualType("expense")}
                  className={`flex-1 py-2.5 rounded-xl text-sm font-semibold border flex items-center justify-center gap-2 transition-all ${
                    manualType === "expense"
                      ? "bg-rose-50 border-rose-500 text-rose-700"
                      : "bg-slate-50 border-slate-200 text-slate-500 hover:bg-slate-100"
                  }`}
                >
                  <MinusCircle className="w-4 h-4" />
                  <span>ব্যয় (Expense)</span>
                </button>
              </div>
            </div>

            {/* Amount */}
            <div>
              <label className="block text-xs font-semibold text-slate-500 mb-1">টাকার পরিমাণ (৳)</label>
              <div className="relative">
                <span className="absolute inset-y-0 left-0 pl-3 flex items-center text-slate-400 font-medium text-sm">৳</span>
                <input
                  type="number"
                  required
                  placeholder="0.00"
                  value={manualAmount}
                  onChange={(e) => setManualAmount(e.target.value)}
                  className="w-full pl-8 pr-4 py-2.5 bg-slate-50/50 border border-slate-200 rounded-xl focus:outline-none focus:ring-2 focus:ring-teal-500/20 focus:border-teal-500 text-sm font-semibold text-slate-800"
                />
              </div>
            </div>

            {/* Category */}
            <div>
              <label className="block text-xs font-semibold text-slate-500 mb-1">খাত / ক্যাটাগরি</label>
              <select
                value={manualCategory}
                onChange={(e) => setManualCategory(e.target.value)}
                className="w-full px-3 py-2.5 bg-slate-50/50 border border-slate-200 rounded-xl focus:outline-none focus:ring-2 focus:ring-teal-500/20 focus:border-teal-500 text-sm text-slate-700"
              >
                {categories.map((cat) => (
                  <option key={cat} value={cat}>{cat}</option>
                ))}
              </select>
            </div>

            {/* Source/Person */}
            <div>
              <label className="block text-xs font-semibold text-slate-500 mb-1">কার কাছ থেকে বা কাকে দেওয়া</label>
              <div className="relative">
                <span className="absolute inset-y-0 left-0 pl-3 flex items-center text-slate-400">
                  <User className="w-4 h-4" />
                </span>
                <input
                  type="text"
                  placeholder="ব্যক্তি বা মাধ্যমের নাম (ঐচ্ছিক)"
                  value={manualSource}
                  onChange={(e) => setManualSource(e.target.value)}
                  className="w-full pl-9 pr-4 py-2.5 bg-slate-50/50 border border-slate-200 rounded-xl focus:outline-none focus:ring-2 focus:ring-teal-500/20 focus:border-teal-500 text-sm text-slate-700"
                />
              </div>
            </div>

            {/* Purpose */}
            <div className="sm:col-span-2 space-y-2">
              <label className="block text-xs font-semibold text-slate-500 mb-1">উদ্দেশ্য / বিবরণ</label>
              <div className="relative">
                <span className="absolute inset-y-0 left-0 pl-3 flex items-center text-slate-400">
                  <FileText className="w-4 h-4" />
                </span>
                <input
                  type="text"
                  required
                  placeholder="যেমন: রিকশা ভাড়া, দুপুরের খাবার, বেতন ইত্যাদি"
                  value={manualPurpose}
                  onChange={(e) => setManualPurpose(e.target.value)}
                  className="w-full pl-9 pr-4 py-2.5 bg-slate-50/50 border border-slate-200 rounded-xl focus:outline-none focus:ring-2 focus:ring-teal-500/20 focus:border-teal-500 text-sm text-slate-700"
                />
              </div>
              {/* Quick-fill tags for Manual mode (Auto Name) */}
              <div className="flex flex-wrap gap-1.5 pt-1">
                {getQuickPurposes(manualCategory).map((tag) => (
                  <button
                    key={tag}
                    type="button"
                    onClick={() => setManualPurpose(tag)}
                    className="px-2.5 py-1 bg-slate-100 hover:bg-teal-50 hover:text-teal-600 text-slate-600 text-[10px] font-bold rounded-lg transition-all cursor-pointer"
                  >
                    + {tag}
                  </button>
                ))}
              </div>
            </div>

            {/* Date & Time */}
            <div>
              <label className="block text-xs font-semibold text-slate-500 mb-1">তারিখ</label>
              <div className="relative">
                <span className="absolute inset-y-0 left-0 pl-3 flex items-center text-slate-400">
                  <Calendar className="w-4 h-4" />
                </span>
                <input
                  type="date"
                  required
                  value={manualDate}
                  onChange={(e) => setManualDate(e.target.value)}
                  className="w-full pl-9 pr-4 py-2.5 bg-slate-50/50 border border-slate-200 rounded-xl focus:outline-none focus:ring-2 focus:ring-teal-500/20 focus:border-teal-500 text-sm text-slate-700"
                />
              </div>
            </div>

            <div>
              <label className="block text-xs font-semibold text-slate-500 mb-1">সময়</label>
              <input
                type="time"
                required
                value={manualTime}
                onChange={(e) => setManualTime(e.target.value)}
                className="w-full px-3 py-2.5 bg-slate-50/50 border border-slate-200 rounded-xl focus:outline-none focus:ring-2 focus:ring-teal-500/20 focus:border-teal-500 text-sm text-slate-700"
              />
            </div>
          </div>

          <div className="flex justify-end pt-2">
            <button
              type="submit"
              disabled={manualSaving}
              className="py-3 px-6 bg-teal-600 hover:bg-teal-700 disabled:opacity-50 text-white font-semibold rounded-xl text-sm transition-all shadow-md hover:shadow-lg flex items-center gap-2"
            >
              {manualSaving ? (
                <>
                  <RefreshCw className="w-4 h-4 animate-spin" />
                  <span>সংরক্ষণ হচ্ছে...</span>
                </>
              ) : (
                <>
                  <Check className="w-4 h-4" />
                  <span>সংরক্ষণ করুন</span>
                </>
              )}
            </button>
          </div>
        </form>
      )}
    </div>
  );
}
