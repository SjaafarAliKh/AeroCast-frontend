import { useEffect } from "react";

function Homepage() {
  useEffect(() => {
    document.title = "AeroCast — Live Control Room";
  }, []);

  return (
    <div>Homepage</div>
  )
}

export default Homepage;