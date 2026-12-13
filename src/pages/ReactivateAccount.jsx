import { useState } from "react";
import { Link, useNavigate } from "react-router";
import { useTranslation } from "react-i18next";

import { reactivateAccount } from "../services/authService";

function ReactivateAccount() {
  const { t } = useTranslation();
  const navigate = useNavigate();

  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [error, setError] = useState("");
  const [loading, setLoading] = useState(false);

  async function handleSubmit(event) {
    event.preventDefault();

    setError("");
    setLoading(true);

    try {
      const data = await reactivateAccount(
        email,
        password
      );

      localStorage.setItem("authToken", data.token);
      navigate("/profile");
    } catch (requestError) {
      setError(
        requestError.message ||
          t(
            "reactivateAccount.error",
            "Could not reactivate your account."
          )
      );
    } finally {
      setLoading(false);
    }
  }

  return (
    <main className="reactivate-page">
      <section className="reactivate-card">
        <h1>
          {t(
            "reactivateAccount.title",
            "Reactivate your account"
          )}
        </h1>

        <p>
          {t(
            "reactivateAccount.description",
            "Enter your email and password to reactivate your account."
          )}
        </p>

        <form onSubmit={handleSubmit}>
          <input
            type="email"
            value={email}
            onChange={(event) =>
              setEmail(event.target.value)
            }
            placeholder={t(
              "reactivateAccount.email",
              "Email address"
            )}
            required
          />

          <input
            type="password"
            value={password}
            onChange={(event) =>
              setPassword(event.target.value)
            }
            placeholder={t(
              "reactivateAccount.password",
              "Password"
            )}
            required
          />

          {error && <p role="alert">{error}</p>}

          <button type="submit" disabled={loading}>
            {loading
              ? t(
                  "reactivateAccount.submitting",
                  "Reactivating..."
                )
              : t(
                  "reactivateAccount.submit",
                  "Reactivate account"
                )}
          </button>
        </form>

        <Link to="/login">
          {t(
            "reactivateAccount.backToLogin",
            "Back to login"
          )}
        </Link>
      </section>
    </main>
  );
}

export default ReactivateAccount;