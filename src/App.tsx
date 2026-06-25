import { useEffect, useState, useMemo } from "react";
import { auth, db } from "./firebase";
import { onAuthStateChanged } from "firebase/auth";
import { collection, query, where, onSnapshot, doc, setDoc } from "firebase/firestore";
import { Transaction } from "./types";
import Auth from "./components/Auth";
import Header from "./components/Header";
import TransactionForm from "./components/TransactionForm";
import TransactionList from "./components/TransactionList";
import Analytics from "./components/Analytics";
import BudgetCard from "./components/BudgetCard";
import { Sparkles, Calendar, TrendingUp, TrendingDown, RefreshCw } from "lucide-react";

export default function App() {
  const [user, setUser] = useState<any>(null);
  const [loading, setLoading] = useState(true);
  const [transactions, setTransactions] = useState<Transaction[]>([]);
  const [budgetLimit, setBudgetLimit] = useState<number>(0);
  const [refreshTrigger, setRefreshTrigger] = useState(0);

  // Track Firebase Auth state
  useEffect(() => {
    const unsubscribe = onAuthStateChanged(auth, (currentUser) => {
      setUser(currentUser);
      setLoading(false);
    });
    return unsubscribe;
  }, []);

  // Fetch transactions from Firestore in real-time
  useEffect(() => {
    if (!user) {
      setTransactions([]);
      return;
    }

    // Query transactions for the logged-in user
    const q = query(
      collection(db, "transactions"),
      where("userId", "==", user.uid)
    );

    const unsubscribe = onSnapshot(
      q,
      (snapshot) => {
        const fetchedList: Transaction[] = [];
        snapshot.forEach((doc) => {
          const data = doc.data();
          fetchedList.push({
            id: doc.id,
            userId: data.userId,
            type: data.type,
            amount: data.amount,
            category: data.category,
            purpose: data.purpose,
            sourceOrPerson: data.sourceOrPerson || "",
            date: data.date,
            createdAt: data.createdAt,
            originalText: data.originalText || ""
          });
        });

        // Sort programmatically in client to prevent any Firestore Index errors
        fetchedList.sort((a, b) => {
          // Sort by date descending first
          const dateCompare = b.date.localeCompare(a.date);
          if (dateCompare !== 0) return dateCompare;
          // Sort by createdAt descending second
          return b.createdAt - a.createdAt;
        });

        setTransactions(fetchedList);
      },
      (error) => {
        console.error("Firestore loading error:", error);
      }
    );

    return unsubscribe;
  }, [user, refreshTrigger]);

  // Fetch budget limit in real-time
  useEffect(() => {
    if (!user) {
      setBudgetLimit(0);
      return;
    }

    const unsubscribe = onSnapshot(
      doc(db, "budgets", user.uid),
      (docSnap) => {
        if (docSnap.exists()) {
          setBudgetLimit(docSnap.data().limit || 0);
        } else {
          setBudgetLimit(0);
        }
      },
      (error) => {
        console.error("Error loading budget limit:", error);
      }
    );

    return unsubscribe;
  }, [user]);

  const handleUpdateBudget = async (newLimit: number) => {
    if (!user) return;
    try {
      await setDoc(doc(db, "budgets", user.uid), {
        limit: newLimit,
        userId: user.uid,
        updatedAt: Date.now(),
      });
    } catch (error) {
      console.error("Error setting budget limit:", error);
      throw error;
    }
  };

  const handleTransactionAddedOrDeleted = () => {
    setRefreshTrigger((prev) => prev + 1);
  };

  // Current month prefix for expense matching (YYYY-MM)
  const currentMonthPrefix = useMemo(() => {
    const now = new Date();
    const year = now.getFullYear();
    const month = String(now.getMonth() + 1).padStart(2, "0");
    return `${year}-${month}`;
  }, []);

  // Compute expenses for current month
  const currentMonthExpenses = useMemo(() => {
    return transactions
      .filter((t) => t.type === "expense" && t.date.startsWith(currentMonthPrefix))
      .reduce((sum, t) => sum + t.amount, 0);
  }, [transactions, currentMonthPrefix]);

  // Compute Bento Statistics for Top Row
  const stats = useMemo(() => {
    let totalIncome = 0;
    let totalExpense = 0;

    transactions.forEach((t) => {
      if (t.type === "income") {
        totalIncome += t.amount;
      } else {
        totalExpense += t.amount;
      }
    });

    const balance = totalIncome - totalExpense;

    return {
      totalIncome,
      totalExpense,
      balance
    };
  }, [transactions]);

  if (loading) {
    return (
      <div className="min-h-screen flex items-center justify-center bg-slate-50 font-sans">
        <div className="flex flex-col items-center gap-3">
          <RefreshCw className="w-8 h-8 text-teal-600 animate-spin" />
          <p className="text-sm font-semibold text-slate-500">লোডিং হচ্ছে, অনুগ্রহ করে অপেক্ষা করুন...</p>
        </div>
      </div>
    );
  }

  if (!user) {
    return <Auth onSuccess={() => {}} />;
  }

  return (
    <div className="min-h-screen bg-slate-50 font-sans text-slate-800 pb-12">
      <Header />

      <main className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 mt-6 sm:mt-8">
        
        {/* Welcome Banner - Premium Bento Block with gradient */}
        <div className="bg-gradient-to-r from-blue-600 via-indigo-600 to-violet-700 rounded-[2rem] p-8 text-white shadow-lg shadow-indigo-500/10 mb-8 flex flex-col md:flex-row md:items-center justify-between gap-6 relative overflow-hidden group">
          <div className="absolute inset-0 bg-[radial-gradient(circle_at_top_right,rgba(255,255,255,0.15),transparent)] pointer-events-none" />
          <div className="relative z-10 space-y-1">
            <h2 className="text-2xl sm:text-3xl font-display font-extrabold tracking-tight flex items-center gap-2">
              <span>সালাম, {user.email?.split("@")[0].toUpperCase()}!</span>
              <Sparkles className="w-6 h-6 text-yellow-300 animate-pulse shrink-0" />
            </h2>
            <p className="text-sm text-indigo-100/90 font-medium max-w-2xl leading-relaxed">
              বাংলায় কথা বলে বা টাইপ করে সহজেই আপনার দৈনিক আয়-ব্যয়ের সঠিক হিসাব রাখুন। আমাদের এআই ইঞ্জিন স্বয়ংক্রিয়ভাবে আপনার খরচের ধরণ বুঝতে পারে।
            </p>
          </div>

          <div className="relative z-10 flex items-center gap-2.5 text-xs text-white font-bold bg-white/10 backdrop-blur-xs border border-white/20 px-5 py-3 rounded-2xl md:self-center shrink-0">
            <Calendar className="w-4 h-4 text-yellow-300" />
            <span>আজকে: {new Date().toLocaleDateString("bn-BD", { weekday: "long", year: "numeric", month: "long", day: "numeric" })}</span>
          </div>
        </div>

        {/* Bento Stats Row */}
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-6 mb-8">
          {/* Balance Card */}
          <div id="balance-bento-card" className="bg-white border border-slate-200/80 rounded-3xl p-6 shadow-xs flex items-center justify-between transition-all hover:shadow-md hover:border-slate-300/80 duration-300">
            <div className="space-y-1">
              <span className="text-[11px] font-black text-slate-400 uppercase tracking-widest block">বর্তমান ব্যালেন্স</span>
              <h3 className="text-3xl font-black text-slate-800 tracking-tight font-display">
                ৳{stats.balance.toLocaleString("bn-BD")}
              </h3>
            </div>
            <div className={`p-4 rounded-2xl ${stats.balance >= 0 ? "bg-slate-100 text-slate-700" : "bg-amber-50 text-amber-600 border border-amber-100/50"}`}>
              <TrendingUp className="w-6 h-6" />
            </div>
          </div>

          {/* Income Card */}
          <div id="income-bento-card" className="bg-emerald-50/60 border border-emerald-100/80 rounded-3xl p-6 shadow-xs flex items-center justify-between transition-all hover:shadow-md hover:border-emerald-200/80 duration-300">
            <div className="space-y-1">
              <span className="text-[11px] font-black text-emerald-600 uppercase tracking-widest block">মোট আয়</span>
              <h3 className="text-3xl font-black text-emerald-700 tracking-tight font-display">
                ৳{stats.totalIncome.toLocaleString("bn-BD")}
              </h3>
            </div>
            <div className="p-4 bg-emerald-500 text-white rounded-2xl shadow-sm shadow-emerald-500/20">
              <TrendingUp className="w-6 h-6" />
            </div>
          </div>

          {/* Expense Card */}
          <div id="expense-bento-card" className="bg-rose-50/60 border border-rose-100/80 rounded-3xl p-6 shadow-xs flex items-center justify-between transition-all hover:shadow-md hover:border-rose-200/80 duration-300">
            <div className="space-y-1">
              <span className="text-[11px] font-black text-rose-600 uppercase tracking-widest block">মোট ব্যয়</span>
              <h3 className="text-3xl font-black text-rose-700 tracking-tight font-display">
                ৳{stats.totalExpense.toLocaleString("bn-BD")}
              </h3>
            </div>
            <div className="p-4 bg-rose-500 text-white rounded-2xl shadow-sm shadow-rose-500/20">
              <TrendingDown className="w-6 h-6" />
            </div>
          </div>

          {/* Budget Progress Card */}
          <BudgetCard 
            currentMonthExpenses={currentMonthExpenses}
            budgetLimit={budgetLimit}
            onUpdateBudget={handleUpdateBudget}
          />
        </div>

        {/* Main Bento Grid Modules */}
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
          
          {/* Left Block: Transaction Form & Analytics Graphs (Col Span 8) */}
          <div className="lg:col-span-8 space-y-6">
            
            {/* AI Voice/Text Transaction Form - Styled as Bento Panel */}
            <div className="bg-white border-2 border-blue-100 rounded-[2rem] shadow-xs hover:shadow-md transition-all duration-300 overflow-hidden">
              <div className="p-1.5 bg-gradient-to-r from-blue-100 via-indigo-100 to-violet-100" />
              <div className="p-6 sm:p-8">
                <div className="flex items-center justify-between mb-4">
                  <div className="flex items-center gap-2">
                    <div className="w-2.5 h-2.5 rounded-full bg-blue-600 animate-pulse" />
                    <span className="text-xs font-bold text-blue-600 uppercase tracking-wider">লেনদেন এন্ট্রি এআই ও ম্যানুয়াল</span>
                  </div>
                  <div className="text-xs text-slate-400 font-semibold bg-slate-50 border border-slate-100/80 px-2.5 py-1 rounded-full">
                    AI সক্রিয়
                  </div>
                </div>
                <TransactionForm onTransactionAdded={handleTransactionAddedOrDeleted} />
              </div>
            </div>

            {/* Analytics & Recommendations Bento Panel - Dark Slate Theme */}
            <div className="bg-slate-900 text-slate-100 rounded-[2rem] border border-slate-800 shadow-sm hover:shadow-md transition-all duration-300 overflow-hidden">
              <div className="p-6 sm:p-8">
                <div className="flex items-center justify-between mb-6">
                  <div className="flex items-center gap-2">
                    <div className="w-2.5 h-2.5 rounded-full bg-emerald-400 animate-pulse" />
                    <span className="text-xs font-bold text-slate-400 uppercase tracking-widest">এআই চালিত আর্থিক বিশ্লেষণ (AI Analytics)</span>
                  </div>
                </div>
                <Analytics transactions={transactions} />
              </div>
            </div>

          </div>

          {/* Right Block: Transaction List History (Col Span 4) */}
          <div className="lg:col-span-4 bg-white border border-slate-200/80 rounded-3xl shadow-xs hover:shadow-md transition-all duration-300 overflow-hidden">
            <div className="p-6">
              <div className="flex items-center justify-between mb-4">
                <div className="flex items-center gap-2">
                  <div className="w-2.5 h-2.5 rounded-full bg-slate-400" />
                  <span className="text-xs font-bold text-slate-400 uppercase tracking-widest">আমার হিসাব খাতা</span>
                </div>
              </div>
              <TransactionList 
                transactions={transactions} 
                onTransactionDeleted={handleTransactionAddedOrDeleted} 
              />
            </div>
          </div>

        </div>

      </main>
    </div>
  );
}
