import { Routes, Route, Navigate, useLocation } from "react-router";
import { useAuth } from "./context/AuthContext";

// Components
import Navbar from "./components/Navbar";
import ProtectedRoute from "./components/ProtectedRoute";

// Pages
import SigninPage from "./pages/SigninPage";
import SignupPage from "./pages/SignupPage";
import Dashboard from "./pages/Dashboard";
import ProductionDetails from "./pages/ProductionDetails";
import ViewerPage from "./pages/ViewerPage";
import NotFoundPage from "./pages/NotFoundPage";

function App() {
  const { user } = useAuth();
  const { pathname } = useLocation();

  return (
    <>
      {!pathname.startsWith("/watch") && <Navbar />}

      <Routes>
        {/* Public Routes */}
        <Route path="/sign-in" element={<SigninPage />} />
        <Route path="/sign-up" element={<SignupPage />} />
        <Route path="/watch/:shareToken" element={<ViewerPage />} />

        {/* Protected Routes */}
        <Route
          path="/dashboard"
          element={
            <ProtectedRoute>
              <Dashboard />
            </ProtectedRoute>
          }
        />
        <Route
          path="/productions/:id"
          element={
            <ProtectedRoute>
              <ProductionDetails />
            </ProtectedRoute>
          } />

        {/* Default  Default & Fallback Routes */}
        <Route
          path="/"
          element={<Navigate to={user ? "/dashboard" : "/sign-in"} />}
        />
        <Route path="*" element={<NotFoundPage />} />
      </Routes>
    </>
  );
}

export default App;