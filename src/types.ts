export interface Transaction {
  id: string;
  userId: string;
  type: "income" | "expense";
  amount: number;
  category: string;
  purpose: string;
  sourceOrPerson: string; // কার কাছ থেকে বা কোন মাধ্যমে
  date: string; // YYYY-MM-DD
  time?: string; // HH:MM
  createdAt: number; // timestamp
  originalText?: string; // original Bangla voice or text input
}

export interface UserProfile {
  uid: string;
  username: string;
  email: string;
  createdAt: number;
}

export interface AIAnalysisResult {
  type: "income" | "expense" | "unknown";
  amount: number | null;
  category: string | null;
  purpose: string | null;
  sourceOrPerson: string | null;
  confidence: number;
  error?: string;
  explanation?: string;
}
