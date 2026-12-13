import { Routes, Route } from "react-router";
import "./App.css";

import Navbar from "./components/Navbar";
import Footer from "./components/Footer";

import Home from "./pages/Home";
import Cafe from "./pages/Cafe";
import CafeDetails from "./pages/CafeDetails";
import Login from "./pages/Login";
import Register from "./pages/Register";
import ForgotPassword from "./pages/ForgotPassword";
import ResetPassword from "./pages/ResetPassword";
import Favorites from "./pages/Favorites";
import Preference from "./pages/Preference";
import Profile from "./pages/Profile";
import MapPage from "./pages/Map";
import AboutUs from "./pages/AboutUs";
import Reviews from "./pages/Reviews";
import RecommendationPreview from "./pages/RecommendationPreview";
import Terms from "./pages/Terms";
import CreateCafe from "./pages/CreateCafe";
import VerifyEmail from "./pages/VerifyEmail";
import EditCafe from "./pages/EditCafe";
import CafeManagement from "./pages/CafeManagement";
import ReactivateAccount from "./pages/ReactivateAccount";

function App() {
  return (
    <>
      <Navbar />

      <Routes>
        <Route path="/" element={<Home />} />
        <Route path="/home" element={<Home />} />

        <Route path="/cafe" element={<Cafe />} />
        <Route
          path="/cafe-details/:id"
          element={<CafeDetails />}
        />

        <Route path="/login" element={<Login />} />
        <Route path="/register" element={<Register />} />
        <Route
          path="/forgot-password"
          element={<ForgotPassword />}
        />
        <Route
          path="/reset-password/:uidb64/:token"
          element={<ResetPassword />}
        />

        <Route path="/favorites" element={<Favorites />} />
        <Route path="/preference" element={<Preference />} />
        <Route path="/profile" element={<Profile />} />
        <Route path="/map" element={<MapPage />} />
        <Route path="/about-us" element={<AboutUs />} />
        <Route path="/reviews" element={<Reviews />} />
        <Route path="/terms" element={<Terms />} />

        <Route
  path="/verify-email/:uidb64/:token"
  element={<VerifyEmail />}
/>

        <Route
          path="/recommendations-preview"
          element={<RecommendationPreview />}
        />

        <Route
          path="/create-cafe"
          element={<CreateCafe />}
        />

        <Route
  path="/edit-cafe/:id"
  element={<EditCafe />}
/>
<Route
  path="/reactivate-account"
  element={<ReactivateAccount />}
/>

<Route
  path="/cafe-management"
  element={<CafeManagement />}
/>
      </Routes>

      <Footer />
    </>
  );
}

export default App;