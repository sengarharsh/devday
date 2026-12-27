import Layout from "./components/Layout";
import AuthPage from "./pages/auth/AuthPage";
import { AuthProvider } from "./context/AuthProvider";
import { useAuth } from "./context/useAuth";

const AppContent = () => {
  const { isAuthenticated, user } = useAuth();

  if (!isAuthenticated) {
    return <AuthPage />;
  }

  return <Layout key={user.id} />;
};

function App() {
  return (
    <AuthProvider>
      <AppContent />
    </AuthProvider>
  );
}

export default App;
