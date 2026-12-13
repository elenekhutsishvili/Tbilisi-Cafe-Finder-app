import { useState } from "react";
import { Link, useNavigate } from "react-router";
import { useTranslation } from "react-i18next";
import { loginUser } from "../services/authService";

function Login() {
  const { t } = useTranslation();
  const navigate = useNavigate();

  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [error, setError] = useState("");

  const isLoggedIn = Boolean(
    localStorage.getItem("authToken")
  );

  if (isLoggedIn) {
    return (
      <main className="auth-message-page">
        <section className="auth-message-card">
          <h1>
            {t(
              "login.alreadyLoggedIn",
              "You are already logged in"
            )}
          </h1>

          <p>
            {t(
              "login.signedInMessage",
              "You are currently signed in to your account."
            )}
          </p>

          <Link
            to="/profile"
            className="auth-profile-button"
          >
            {t(
              "login.goToProfile",
              "Go to profile"
            )}
          </Link>
        </section>
      </main>
    );
  }

  async function handleSubmit(event) {
    event.preventDefault();
    setError("");

    try {
      const data = await loginUser({
        email,
        password,
      });

      localStorage.setItem(
        "authToken",
        data.token
      );

      localStorage.setItem(
        "user",
        JSON.stringify(data.user)
      );

      navigate("/profile");
    } catch (loginError) {
      if (
        loginError.message ===
        "Please verify your email before logging in."
      ) {
        setError(
          t(
            "login.verifyEmailRequired",
            "Please verify your email before logging in."
          )
        );
      } else if (
        loginError.message ===
        "Invalid email or password."
      ) {
        setError(
          t(
            "login.invalidCredentials",
            "Invalid email or password."
          )
        );
      } else {
        setError(loginError.message);
      }
    }
  }

  return (
    <main className="login-page">
      <form
        className="login-form"
        onSubmit={handleSubmit}
      >
        <h1>
          {t("login.title", "Log in")}
        </h1>

        <input
          type="email"
          placeholder={t(
            "login.emailPlaceholder",
            "Enter email address"
          )}
          value={email}
          onChange={(event) =>
            setEmail(event.target.value)
          }
          required
        />

        <input
          type="password"
          placeholder={t(
            "login.passwordPlaceholder",
            "Enter password"
          )}
          value={password}
          onChange={(event) =>
            setPassword(event.target.value)
          }
          required
        />

        {error && (
          <p role="alert">{error}</p>
        )}

        <button
          type="submit"
          className="login-button"
        >
          {t("login.submit", "Log in")}
        </button>

        <div className="login-options">
          <Link
            to="/register"
            className="signup-button"
          >
            {t("login.signup", "Sign up")}
          </Link>

          <div className="auth-account-links">
  <Link to="/forgot-password">
    {t("login.forgotPassword", "Forgot password?")}
  </Link>

  <span>|</span>

  <Link to="/reactivate-account">
    {t(
      "login.reactivateAccount",
      "Reactivate account"
    )}
  </Link>
</div>
        </div>
      </form>
    </main>
  );
}

export default Login;