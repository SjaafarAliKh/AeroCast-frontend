import { Link } from "react-router";
import { useAuth } from "../context/AuthContext";
import logo from "../assets/logo-horizontal-dark-bg.svg";

function Navbar() {
  const { logout, user } = useAuth();

  return (
    <header className="topbar">
      <Link to="/" className="brand">
        <img src={logo} alt="AeroCast" style={{ height: 40, width: "auto" }} />
      </Link>

      <nav className="nav">
        {user ? (
          <>
            <Link to="/dashboard">Dashboard</Link>
            <span className="user">
              {user.fullName || user.username} · {user.role}
            </span>
            <button className="btn btn-ghost" onClick={logout}>
              Sign Out
            </button>
          </>
        ) : (
          <>
            <Link to="/sign-in">Sign In</Link>
            <Link to="/sign-up">Sign Up</Link>
          </>
        )}
      </nav>
    </header>
  );
}

export default Navbar;