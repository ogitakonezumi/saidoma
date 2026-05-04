import { Suspense } from "react";
import HomeContent from "@/components/HomeContent";

export default function Page() {
  return (
    <Suspense
      fallback={
        <div className="flex h-screen items-center justify-center text-gray-400">
          読み込み中...
        </div>
      }
    >
      <HomeContent />
    </Suspense>
  );
}
