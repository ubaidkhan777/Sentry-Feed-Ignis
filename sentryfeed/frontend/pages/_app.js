import "../styles/globals.css";
import { AuthProvider } from "../lib/auth";
import { ThemeProvider } from "../lib/theme";
import { NotificationProvider } from "../lib/notifications";
import Navbar from "../components/Navbar";
import EmailVerificationBanner from "../components/EmailVerificationBanner";
import DragonBackdrop from "../components/DragonBackdrop";
import ThemeStrip from "../components/ThemeStrip";
import DragonShell from "../components/DragonShell";
import BottomNav from "../components/BottomNav";

export default function App({ Component, pageProps }) {
  return (
    <ThemeProvider>
      <AuthProvider>
        <NotificationProvider>
          <DragonBackdrop />
          <Navbar />
          <ThemeStrip />
          <EmailVerificationBanner />
          <main style={{ paddingBottom: 20 }}>
            <DragonShell>
              <Component {...pageProps} />
            </DragonShell>
          </main>
          <BottomNav />
        </NotificationProvider>
      </AuthProvider>
    </ThemeProvider>
  );
}
