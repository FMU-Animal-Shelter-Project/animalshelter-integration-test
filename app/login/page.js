"use client";
import { useState } from "react";

export default function LoginPage() {
const [username, setUsername] = useState("");
const [password, setPassword] = useState("");
const [message, setMessage] = useState("");

async function handleLogin(e) {
    e.preventDefault();

    try {
        const res = await fetch("/api/login", {
            method: "POST",
            headers: { "Content-Type": "application/json" },
            body: JSON.stringify({ username, password }),
        });

        if (!res.ok) {
            setMessage("Server error");
            return;
        }

        const data = await res.json();

        if (data.ok) {
            setMessage("Login success!");
            // optionally redirect based on role
        } else if (data.reason === "locked") {
            setMessage(`Account locked until ${data.locked_until || "(unknown)"}`);
        } else if (data.reason === "inactive") {
            setMessage("Account is inactive. Contact administrator.");
        } else if (data.reason === "missing") {
            setMessage("Please provide username and password.");
        } else if (data.reason === "invalid") {
            const attemptsLeft = data.attempts_left != null ? ` Attempts left: ${data.attempts_left}.` : "";
            setMessage("Invalid username or password." + attemptsLeft);
        } else {
            setMessage("Invalid login");
        }
    } catch (error) {
        console.error("Login error:", error);
        setMessage("An error occurred");
    }
}

return (
    <div style={{ padding: 20 }}>
    <h1>Login</h1>
    <form onSubmit={handleLogin}>
        <div>
        <input
            type="text"
            placeholder="Username"
            value={username}
            onChange={(e) => setUsername(e.target.value)}
        />
        </div>
        <div>
        <input
            placeholder="Password"
            type="password"
            value={password}
            onChange={(e) => setPassword(e.target.value)}
        />
        </div>
        <button type="submit">Login</button>
    </form>
    <p>{message}</p>
    </div>
);
}
