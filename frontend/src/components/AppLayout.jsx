import { useState } from "react";

import Sidebar from "./Sidebar";
import Topbar from "./Topbar";

/**
 * Consistent shell for every authenticated page: fixed sidebar on
 * desktop, a slide-over drawer on mobile, and a shared topbar.
 * `fullBleed` removes the default content padding/max-width for
 * pages that manage their own layout (e.g. the chat-style Tutor page).
 */
const AppLayout = ({ children, fullBleed = false }) => {
  const [mobileNavOpen, setMobileNavOpen] = useState(false);

  return (
    <div className="min-h-screen bg-[var(--color-bg)]">
      <Sidebar
        mobileOpen={mobileNavOpen}
        onClose={() => setMobileNavOpen(false)}
      />

      <div className="flex min-h-screen flex-col lg:pl-64">
        <Topbar onMenuClick={() => setMobileNavOpen(true)} />

        <main className="flex min-h-0 flex-1 flex-col">
          {fullBleed ? (
            children
          ) : (
            <div className="mx-auto w-full max-w-6xl px-4 py-6 sm:px-6 lg:px-8 lg:py-8">
              {children}
            </div>
          )}
        </main>
      </div>
    </div>
  );
};

export default AppLayout;
