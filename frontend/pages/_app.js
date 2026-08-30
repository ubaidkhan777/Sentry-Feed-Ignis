import "../styles/globals.css";
import { AuthProvider, useAuth } from "../lib/auth";
import { ThemeProvider } from "../lib/theme";
import { NotificationProvider } from "../lib/notifications";
import { MessagesProvider } from "../lib/messages";
import Navbar from "../components/Navbar";
import BottomNav from "../components/BottomNav";
import DragonWatermark from "../components/DragonWatermark";
import EmailVerificationBanner from "../components/EmailVerificationBanner";

function Shell({ Component, pageProps }) {
  const { user } = useAuth() || {};
  return (
    <>
      <DragonWatermark />
      <Navbar />
      <EmailVerificationBanner />
      <main style={{ paddingBottom: user ? 76 : 20 }}>
        <Component {...pageProps} />
      </main>
      <BottomNav />
    </>
  );
}

export default function App({ Component, pageProps }) {
  return (
    <ThemeProvider>
      <AuthProvider>
        <NotificationProvider>
          <MessagesProvider>
            <Shell Component={Component} pageProps={pageProps} />
          </MessagesProvider>
        </NotificationProvider>
      </AuthProvider>
    </ThemeProvider>
  );
}
