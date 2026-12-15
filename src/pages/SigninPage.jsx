import { useState } from 'react';
import { useNavigate, Link } from 'react-router';
import api from '../services/api';
import { useAuth } from '../context/AuthContext';

const SignInForm = () => {
  const { setUser } = useAuth();
  const navigate = useNavigate();
  const [error, setError] = useState('');
  const [formData, setFormData] = useState({ username: '', password: '' });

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
      navigate('/dashboard');
    } catch (err) {
      setError(err?.response?.data?.message || "Invalid credentials.");
    }
  };

  return (
    <main style={{ maxWidth: 400, margin: "50px auto", padding: 20 }}>
      <h1>Sign In</h1>
      {error && <p style={{ color: 'red' }}>{error}</p>}
      <form autoComplete='off' onSubmit={handleSubmit} style={{ display: "flex", flexDirection: "column", gap: 10 }}>
        <div>
          <label htmlFor='username'>Username:</label>
          <input
            type='text'
            autoComplete='off'
            id='username'
            value={formData.username}
            name='username'
            onChange={handleChange}
            required
          />
        </div>
        <div>
          <label htmlFor='password'>Password:</label>
          <input
            type='password'
            autoComplete='off'
            id='password'
            value={formData.password}
            name='password'
            onChange={handleChange}
            required
          />
        </div>
        <div>
          <button type="submit">Sign In</button>
          <button type="button" onClick={() => navigate('/')} style={{ marginLeft: 10 }}>Cancel</button>
        </div>
      </form>
      <p>Don't have an account? <Link to="/sign-up">Sign Up</Link></p>
    </main>
  );
};

export default SignInForm;
