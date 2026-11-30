import React, { useEffect, useState } from "react";
import { fetchMe } from "./api";
import { getToken, getUser, clearAuth } from "./auth";

import Login from "./pages/Login";
import Home from "./pages/Home";

export default function App() {
  var [loading, setLoading] = useState(true);
  var [authed, setAuthed] = useState(false);
  var [user, setUser] = useState(null);

  async function bootstrap() {
    var token = getToken();
    var cachedUser = getUser();

    if (!token) {
      setAuthed(false);
      setUser(null);
      setLoading(false);
      return;
    }

    try {
      var me = await fetchMe();
      setAuthed(true);
      setUser(me);
    } catch (e) {
      clearAuth();
      setAuthed(false);
      setUser(null);
    } finally {
      if (!user && cachedUser) setUser(cachedUser);
      setLoading(false);
    }
  }

  useEffect(function () {
    bootstrap();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  if (loading) {
    return (
      <div className="mobile-shell">
        <header
          style={{
            padding: "14px 16px",
            borderBottom: "1px solid rgba(0,0,0,0.08)",
            fontWeight: 700,
            fontSize: 18,
            backgroundColor: "#3b82f6",
            color: "#ffffff",
          }}
        >
          Casa
        </header>
        <div style={{ display: "flex", alignItems: "center", justifyContent: "center", padding: 24 }}>
          Loading...
        </div>
      </div>
    );
  }

  if (!authed) {
    return (
      <div className="mobile-shell">
        <header
          style={{
            padding: "14px 16px",
            borderBottom: "1px solid rgba(0,0,0,0.08)",
            fontWeight: 700,
            fontSize: 18,
            backgroundColor: "#3b82f6",
            color: "#ffffff",
          }}
        >
          Casa
        </header>
        <Login
          onAuthed={function (u) {
            setAuthed(true);
            setUser(u);
          }}
        />
      </div>
    );
  }

  return (
    <div className="mobile-shell">
      <header
        style={{
          padding: "14px 16px",
          borderBottom: "1px solid rgba(0,0,0,0.08)",
          fontWeight: 700,
          fontSize: 18,
          backgroundColor: "#3b82f6",
          color: "#ffffff",
        }}
      >
        Casa
      </header>
      <Home
        user={user}
        onLogout={function () {
          clearAuth();
          setAuthed(false);
          setUser(null);
        }}
      />
    </div>
  );
}