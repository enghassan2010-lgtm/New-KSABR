import { useEffect } from "react";
import { useLocation } from "wouter";
import Home from "./Home";

export default function UpdateDashboard() {
  const [, setLocation] = useLocation();

  // Redirect to home with update dialog open
  useEffect(() => {
    setLocation("/?openUpdate=true");
  }, [setLocation]);

  // Show home page while redirecting
  return <Home />;
}
