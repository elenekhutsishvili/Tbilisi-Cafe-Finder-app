import { useState } from "react";
import {
  Link,
  NavLink,
  useNavigate,
} from "react-router";
import { useTranslation } from "react-i18next";
import LanguageSwitcher from "./LanguageSwitcher";
import { logoutUser } from "../services/authService";

function Navbar() {
  const navigate = useNavigate();
  const { t } = useTranslation();
  const [isMenuOpen, setIsMenuOpen] = useState(false);

  const isLoggedIn = Boolean(
    localStorage.getItem("authToken")
  );

  const navLinkClass = ({ isActive }) =>
    isActive ? "nav-link active" : "nav-link";

  function closeMenu() {
    setIsMenuOpen(false);
  }

  async function handleLogout() {
  const token = localStorage.getItem("authToken");

  try {
    if (token) {
      await logoutUser(token);
    }
  } catch (error) {
    console.error("Backend logout failed:", error);
  } finally {
    localStorage.removeItem("authToken");
    localStorage.removeItem("user");
    closeMenu();
    navigate("/login");
  }
}

  return (
    <nav className="navbar">
      <Link
        to="/"
        className="navbar-brand"
        onClick={closeMenu}
      >
        <img src="/tcf-logo.png" alt="TCF logo" />
        <span>TCF</span>
      </Link>

      <button
        type="button"
        className={`menu-toggle ${
          isMenuOpen ? "open" : ""
        }`}
        onClick={() => setIsMenuOpen(!isMenuOpen)}
        aria-label="Toggle navigation menu"
        aria-expanded={isMenuOpen}
      >
        <span></span>
        <span></span>
        <span></span>
      </button>

      <div
        className={`navbar-menu ${
          isMenuOpen ? "open" : ""
        }`}
      >
        <ul>
          <li>
            <NavLink
              to="/cafe"
              className={navLinkClass}
              onClick={closeMenu}
            >
              {t("nav.browse")}
            </NavLink>
          </li>

          <li>
            <NavLink
              to="/map"
              className={navLinkClass}
              onClick={closeMenu}
            >
              {t("nav.map")}
            </NavLink>
          </li>

          {!isLoggedIn && (
            <>
              <li>
                <NavLink
                  to="/login"
                  className={navLinkClass}
                  onClick={closeMenu}
                >
                  {t("nav.login")}
                </NavLink>
              </li>

              <li>
                <NavLink
                  to="/register"
                  className={navLinkClass}
                  onClick={closeMenu}
                >
                  {t("nav.register")}
                </NavLink>
              </li>
            </>
          )}

          {isLoggedIn && (
            <>
              <li>
                <NavLink
                  to="/profile"
                  className={navLinkClass}
                  onClick={closeMenu}
                >
                  {t("nav.profile")}
                </NavLink>
              </li>

              <li>
                <button
                  type="button"
                  className="nav-link nav-logout-button"
                  onClick={handleLogout}
                >
                  {t("nav.logout", "Log out")}
                </button>
              </li>
            </>
          )}
        </ul>

        <LanguageSwitcher />
      </div>
    </nav>
  );
}

export default Navbar;