import { useEffect, useState } from 'react';
import { useNavigate, Link } from 'react-router';
import api from '../services/api';
import { useAuth } from '../context/AuthContext';
import logo from "../assets/logo-master-dark-bg.svg";

const SignInForm = () => {
  const { setUser } = useAuth();
  const navigate = useNavigate();
  const [error, setError] = useState("");
  const [formData, setFormData] = useState({ username: "", password: "" });

  useEffect(() => {
    document.title = "Sign In — AeroCast";
  }, []);

  function handleChange(event) {
    setError("");
    setFormData({ ...formData, [event.target.name]: event.target.value });
  }

  async function handleSubmit(event) {
    event.preventDefault();
    try {
      const res = await api.post("/auth/sign-in", formData);
      localStorage.setItem("token", res.data.accessToken);
      setUser(res.data.user);
      navigate("/dashboard");
    } catch (err) {
      setError(err?.response?.data?.message || "Invalid credentials.");
    }
  };

  return (
    <div className="auth-shell">
      <div className="auth-card">
        <img
          src={logo}
          alt="AeroCast"
          style={{ width: 220, display: "block", margin: "0 auto 20px" }}
        />
        <h1>Sign In</h1>
        <p className="sub">Access the AeroCast control room.</p>

        {error && <div className="err">{error}</div>}
        <form onSubmit={handleSubmit}>
          <div className="field">
            <label htmlFor="username">Username</label>
            <input
              id="username"
              name="username"
              value={formData.username}
              onChange={handleChange}
              required
            />
          </div>

          <div className="field">
            <label htmlFor="password">Password</label>
            <input
              id="password"
              name="password"
              type="password"
              value={formData.password}
              onChange={handleChange}
              required
            />
          </div>

          <button type="submit" className="btn btn-primary" style={{ width: "100%" }}>
            Sign In
          </button>
        </form>

        <div className="foot">
          No account? <Link to="/sign-up">Sign Up</Link>
        </div>
      </div>
    </div>
  );
};

export default SignInForm;
