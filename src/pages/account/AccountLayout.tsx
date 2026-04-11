import { Outlet } from "react-router-dom";
import { AccountSidebar } from "@/components/account/AccountSidebar";

export default function AccountLayout() {
  return (
    <div className="min-h-screen bg-[hsl(0_0%_98%)] lg:flex">
      <div className="hidden lg:block">
        <AccountSidebar />
      </div>
      <main className="flex-1 min-w-0 overflow-y-auto">
        <Outlet />
      </main>
    </div>
  );
}
