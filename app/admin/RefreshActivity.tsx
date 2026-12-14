"use client";
import { useRouter } from "next/navigation";
import { RefreshCw } from "lucide-react";
export default function RefreshActivity() {
  const router = useRouter();

  return (
    <button
      onClick={() => router.refresh()}
      className="flex items-center gap-2 rounded-full border px-4 py-2 font-bold hover:bg-green-50"
    >
      <RefreshCw size={16} />
      Refresh
    </button>
  );
}
