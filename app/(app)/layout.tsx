import { AppNav } from "@/components/shell/AppNav";

export default function AppLayout({ children }: { children: React.ReactNode }) {
  return (
    <div className="min-h-dvh pt-[env(safe-area-inset-top)] lg:pl-[232px]">
      <AppNav />
      {children}
    </div>
  );
}
