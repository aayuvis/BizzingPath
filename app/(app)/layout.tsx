import { AppNav } from "@/components/shell/AppNav";

export default function AppLayout({ children }: { children: React.ReactNode }) {
  return (
    <div className="min-h-dvh lg:pl-[232px]">
      <AppNav />
      {children}
    </div>
  );
}
