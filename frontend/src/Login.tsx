import { type FormEvent, useState } from "react";
import { useLogin } from "./api/auth";
import { ApiError } from "./api/client";
import BrandMark from "./components/BrandMark";
import Sprig from "./components/Sprig";

function errorMessage(error: unknown): string {
  if (error instanceof ApiError && error.status === 401) {
    return "Incorrect username or password.";
  }
  if (error instanceof ApiError && error.status === 422) {
    return "Enter both your username and password.";
  }
  return "Sign-in is unavailable right now. Please try again.";
}

export default function Login({ serviceError }: { serviceError?: boolean }) {
  const login = useLogin();
  const [username, setUsername] = useState("");
  const [password, setPassword] = useState("");

  function submit(event: FormEvent) {
    event.preventDefault();
    login.mutate({ username: username.trim(), password });
  }

  const message = login.isError
    ? errorMessage(login.error)
    : serviceError
      ? "The console cannot reach its server. Please try again shortly."
      : "";

  return (
    <main className="signin">
      <Sprig />
      <div className="signin__card">
        <BrandMark />
        <h1>Sign in to the console.</h1>
        <p className="lead">Use your staff account. Access follows your role.</p>
        <form className="signin__form" onSubmit={submit} noValidate>
          <label className="field">
            Username
            <input
              name="username"
              autoComplete="username"
              autoCapitalize="none"
              spellCheck={false}
              required
              value={username}
              onChange={(e) => setUsername(e.target.value)}
            />
          </label>
          <label className="field">
            Password
            <input
              name="password"
              type="password"
              autoComplete="current-password"
              required
              value={password}
              onChange={(e) => setPassword(e.target.value)}
            />
          </label>
          <p className="signin__error" role="alert">
            {message}
          </p>
          <button className="btn btn--primary" type="submit" disabled={login.isPending}>
            {login.isPending ? "Signing in…" : "Sign in"}
          </button>
        </form>
      </div>
    </main>
  );
}
