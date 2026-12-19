import { useEffect } from "react";
import { Link } from "react-router";

function NotFoundPage() {
  useEffect(() => {
    document.title = "404 Not Found — AeroCast";
  }, []);
  
  return (
    <div className="auth-shell">
      <div className="auth-card" style={{ textAlign: "center" }}>
        <div className="title-sub" style={{ marginBottom: 8 }}>404</div>
        <h1>Page Not Found</h1>
        <p className="sub">The route you requested does not exist.</p>
        <Link to="/" className="btn btn-primary">Back to AeroCast</Link>
      </div>
    </div>
  );
}

export default NotFoundPage;