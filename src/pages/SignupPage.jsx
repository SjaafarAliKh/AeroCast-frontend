import { useEffect, useState } from "react";
import { useNavigate, Link } from "react-router";
import api from "../services/api";
import logo from "../assets/logo-master-dark-bg.svg";

function SignupPage() {
  const navigate = useNavigate();
  const [error, setError] = useState("");
  const [submitting, setSubmitting] = useState(false);
  const [formData, setFormData] = useState({
    username: "",
    email: "",
    fullName: "",
    password: "",
    passwordConf: "",
    role: "director",
  });

  const { username, email, fullName, password, passwordConf, role } = formData;

  useEffect(() => {
    document.title = "Sign Up — AeroCast";
  }, []);

  function handleChange(event) {
    setError("");
    setFormData({ ...formData, [event.target.name]: event.target.value });
  }

  async function handleSubmit(event) {
    event.preventDefault();
    try {
      setSubmitting(true);

      await api.post("/auth/sign-up", {
        username, email, fullName, password, role
      });
      navigate('/sign-in');
    } catch (err) {
      setError(err.response?.data?.message || "Sign up failed.");
      setSubmitting(false);
    }
  }

  function isFormInvalid() {
    return !(username && email && fullName && password && password === passwordConf);
  }

  return (
    <div className="auth-shell">
      <div className="auth-card">
        <img
          src={logo}
          alt="AeroCast"
          style={{ width: 220, display: "block", margin: "0 auto 20px" }}
        />
        <h1>Create Account</h1>
        <p className="sub">Join the AeroCast operator team.</p>

        {error && <div className="err">{error}</div>}

        <form onSubmit={handleSubmit}>
          <div className="field">
            <label>Username</label>
            <input name="username" value={formData.username} onChange={handleChange} required />
          </div>

          <div className="field">
            <label>Email</label>
            <input name="email" type="email" value={formData.email} onChange={handleChange} required />
          </div>

          <div className="field">
            <label>Full Name</label>
            <input name="fullName" value={formData.fullName} onChange={handleChange} required />
          </div>

          <div className="field">
            <label>Password</label>
            <input name="password" type="password" value={formData.password} onChange={handleChange} required />
          </div>

          <div className="field">
            <label>Confirm Password</label>
            <input name="passwordConf" type="password" value={formData.passwordConf} onChange={handleChange} required />
          </div>

          <div className="field">
            <label>Role</label>
            <select name="role" value={formData.role} onChange={handleChange}>
              <option value="director">Director</option>
              <option value="engineer">Engineer</option>
              <option value="replay_operator">Replay Operator</option>
            </select>
          </div>

          <button type="submit" className="btn btn-primary" style={{ width: "100%" }} disabled={isFormInvalid() || submitting}>
            {submitting ? "Creating..." : "Sign Up"}
          </button>
        </form>

        <div className="foot">
          Already have an account? <Link to="/sign-in">Sign In</Link>
        </div>
      </div>
    </div>
  );
}
export default SignupPage;
