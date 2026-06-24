import { useState } from "react";
import Home from "./pages/Home";
import Login from "./pages/Login";
import Register from "./pages/Register";
import Dashboard from "./pages/Dashboard";
import BookService from "./pages/BookService";
import AdminPanel from "./pages/AdminPanel";
import Navbar from "./components/Navbar";

export default function App() {
  const [currentPage, setCurrentPage] = useState("home");
  const [user, setUser] = useState(null); // { name, email, role: 'user'|'admin', token }

  const navigate = (page) => setCurrentPage(page);

  const login = (userData) => {
    setUser(userData);
    // Persist token for API calls
    if (userData.token) localStorage.setItem("token", userData.token);
    navigate(userData.role === "admin" ? "admin" : "dashboard");
  };

  const logout = () => {
    setUser(null);
    localStorage.removeItem("token");
    navigate("home");
  };

  const renderPage = () => {
    switch (currentPage) {
      case "home":       return <Home navigate={navigate} user={user} />;
      case "services":   return <Home navigate={navigate} user={user} />;  // services section is on Home
      case "login":      return <Login navigate={navigate} onLogin={login} />;
      case "register":   return <Register navigate={navigate} onLogin={login} />;
      case "dashboard":  return <Dashboard navigate={navigate} user={user} />;
      case "book":       return <BookService navigate={navigate} user={user} />;
      case "admin":      return <AdminPanel navigate={navigate} user={user} />;
      default:           return <Home navigate={navigate} user={user} />;
    }
  };

  return (
    <>
      <Navbar currentPage={currentPage} navigate={navigate} user={user} onLogout={logout} />
      {renderPage()}
    </>
  );
}
