import { useState } from "react";
import { useNavigate, Link } from "react-router";
import api from "../services/api";

function SignupPage() {
  const navigate = useNavigate();
  const [error, setError] = useState("");
  const [formData, setFormData] = useState({
    username: "",
    email: "",
    fullName: "",
    password: "",
    passwordConf: "",
    role: "director"
  });
  const [submitting, setSubmitting] = useState(false);

  const { username, email, fullName, password, passwordConf, role } = formData;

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
    <main style={{ maxWidth: 400, margin: "50px auto", padding: 20 }}>
      <h1>Sign Up</h1>
      {error && <p style={{ color: "red" }}>{error}</p>}
      <form onSubmit={handleSubmit} style={{ display: "flex", flexDirection: "column", gap: 10 }}>
        <div>
          <label>Username:</label>
          <input type="text" name="username" value={username} onChange={handleChange} required />
        </div>
        <div>
          <label>Email:</label>
          <input type="email" name="email" value={email} onChange={handleChange} required />
        </div>
        <div>
          <label>Full Name:</label>
          <input type="text" name="fullName" value={fullName} onChange={handleChange} required />
        </div>
        <div>
          <label>Password:</label>
          <input type="password" name="password" value={password} onChange={handleChange} required />
        </div>
        <div>
          <label>Confirm Password:</label>
          <input type="password" name="passwordConf" value={passwordConf} onChange={handleChange} required />
        </div>
        <div>
          <label>Role:</label>
          <select name="role" value={role} onChange={handleChange}>
            <option value="director">Director</option>
            <option value="engineer">Engineer</option>
            <option value="replay_operator">Replay Operator</option>
          </select>
        </div>
        <div>
          <button type="submit" disabled={isFormInvalid() || submitting}>
            {submitting ? 'Signing up...' : 'Sign Up'}
          </button>
          <button type="button" onClick={() => navigate("/")} style={{ marginLeft: 10 }}>Cancel</button>
        </div>
      </form>
      <p>Already have an account? <Link to="/sign-in">Sign In</Link></p>
    </main>
  );
}
export default SignupPage;
