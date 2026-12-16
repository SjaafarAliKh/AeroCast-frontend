import { Routes, Route, Navigate, useLocation } from "react-router";
import SigninPage from "./pages/SigninPage";
import SignupPage from "./pages/SignupPage";
import Dashboard from "./pages/Dashboard";
import ProtectedRoute from "./components/ProtectedRoute";
import { useAuth } from "./context/AuthContext";
import ProductionDetails from "./pages/ProductionDetails";
import ViewerPage from "./pages/ViewerPage";
import Navbar from "./components/Navbar";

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

        {/* Viewer Page (no auth required) */}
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

        <Route path="/productions/:id"
          element={
            <ProtectedRoute>
              <ProductionDetails />
            </ProtectedRoute>
          } />

        {/* Default Redirect */}
        <Route path="/" element={<Navigate to={user ? "/dashboard" : "/sign-in"} />} />
        <Route path="*" element={<Navigate to="/" />} />
      </Routes>
    </>
  );
}

export default App;