import { Outlet } from "react-router-dom";
import { ConsentBanner } from "@/components/ui/ConsentBanner";
import { Footer } from "./Footer";
import { Header } from "./Header";

export function Layout() {
  return (
    <div className="flex min-h-screen flex-col">
      <Header />
      <main className="flex flex-1 flex-col">
        <Outlet />
      </main>
      <Footer />
      <ConsentBanner />
    </div>
  );
}
