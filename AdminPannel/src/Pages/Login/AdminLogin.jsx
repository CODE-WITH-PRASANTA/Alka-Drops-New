import React, { useState } from "react";
import { useNavigate, useLocation } from "react-router-dom";
import {
  FiLock,
  FiUser,
  FiMail,
  FiEye,
  FiEyeOff,
  FiCheckCircle,
  FiAlertCircle,
  FiArrowRight,
  FiArrowLeft,
  FiKey,
} from "react-icons/fi";
import { Droplets, Truck, PackageCheck, ShieldCheck } from "lucide-react";
import { useAdminAuth } from "../../context/AdminAuthContext";
import axios from "axios";
import "./AdminLogin.css";

const API_URL = import.meta.env.VITE_API_URL || "http://localhost:5000/api";

const AdminLogin = () => {
  const navigate = useNavigate();
  const location = useLocation();
  const { login } = useAdminAuth();

  const [identifier, setIdentifier] = useState("");
  const [password, setPassword] = useState("");
  const [showPassword, setShowPassword] = useState(false);
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [errorMessage, setErrorMessage] = useState("");
  const [successMessage, setSuccessMessage] = useState("");

  // OTP-based Forgot Password states
  const [isForgotMode, setIsForgotMode] = useState(false);
  const [forgotStep, setForgotStep] = useState(1); // 1: Send OTP, 2: "First Verified", 3: "Then Confirm and Password"
  const [forgotIdentifier, setForgotIdentifier] = useState("");
  const [forgotOtp, setForgotOtp] = useState("");
  const [forgotNewPassword, setForgotNewPassword] = useState("");
  const [forgotConfirmPassword, setForgotConfirmPassword] = useState("");
  const [forgotMaskedEmail, setForgotMaskedEmail] = useState("");
  const [forgotResetToken, setForgotResetToken] = useState("");
  const [forgotDemoOtp, setForgotDemoOtp] = useState("");
  const [showForgotNewPassword, setShowForgotNewPassword] = useState(false);
  const [showForgotConfirmPassword, setShowForgotConfirmPassword] = useState(false);

  const handleSubmit = async (e) => {
    e.preventDefault();
    if (!identifier.trim() || !password) {
      setErrorMessage("Please enter both login identifier and password.");
      return;
    }

    try {
      setIsSubmitting(true);
      setErrorMessage("");
      setSuccessMessage("");

      const result = await login(identifier.trim(), password);

      if (result.success && result.user) {
        const from = location.state?.from?.pathname;
        if (result.user.role === "delivery_boy") {
          navigate(from || "/admin/delivery-dashboard", { replace: true });
        } else {
          navigate(from || "/admin/dashboard", { replace: true });
        }
      } else {
        setErrorMessage(result.message || "Invalid credentials.");
      }
    } catch (err) {
      setErrorMessage("Failed to authenticate. Please verify your backend server.");
    } finally {
      setIsSubmitting(false);
    }
  };

  /* ---------- OTP PASSWORD RESET HANDLERS ---------- */

  // Step 1: Send OTP
  const handleSendResetOtp = async (e) => {
    e.preventDefault();
    if (!forgotIdentifier.trim()) {
      setErrorMessage("Please enter your registered email address or mobile number.");
      return;
    }
    try {
      setIsSubmitting(true);
      setErrorMessage("");
      setSuccessMessage("");
      const res = await axios.post(`${API_URL}/admin-users/send-reset-otp`, { identifier: forgotIdentifier.trim() }, { withCredentials: true });
      if (res.data?.success) {
        setForgotMaskedEmail(res.data.maskedEmail || forgotIdentifier.trim());
        setForgotDemoOtp(res.data.otp || "");
        setSuccessMessage(res.data.message);
        setForgotStep(2); // Advance to "first verified"
      }
    } catch (err) {
      setErrorMessage(err.response?.data?.message || "Failed to send verification code.");
    } finally {
      setIsSubmitting(false);
    }
  };

  // Step 2: "First Verified" (Verify OTP)
  const handleVerifyResetOtp = async (e) => {
    e.preventDefault();
    if (forgotOtp.trim().length !== 6) {
      setErrorMessage("Please enter the complete 6-digit verification code.");
      return;
    }
    try {
      setIsSubmitting(true);
      setErrorMessage("");
      setSuccessMessage("");
      const res = await axios.post(
        `${API_URL}/admin-users/verify-reset-otp`,
        {
          identifier: forgotIdentifier.trim(),
          otp: forgotOtp.trim(),
        },
        { withCredentials: true }
      );
      if (res.data?.success) {
        setForgotResetToken(res.data.resetToken || "");
        setSuccessMessage("Code verified! Now enter your new password.");
        setForgotStep(3); // Advance to "then confirm and password"
      }
    } catch (err) {
      setErrorMessage(err.response?.data?.message || "Invalid or expired verification code.");
    } finally {
      setIsSubmitting(false);
    }
  };

  // Step 3: "Then Confirm and Password" (Update Password)
  const handleConfirmResetPassword = async (e) => {
    e.preventDefault();
    if (!forgotNewPassword || forgotNewPassword.length < 6) {
      setErrorMessage("Password must be at least 6 characters long.");
      return;
    }
    if (forgotNewPassword !== forgotConfirmPassword) {
      setErrorMessage("Passwords do not match.");
      return;
    }
    try {
      setIsSubmitting(true);
      setErrorMessage("");
      setSuccessMessage("");
      const res = await axios.post(
        `${API_URL}/admin-users/reset-password`,
        {
          identifier: forgotIdentifier.trim(),
          resetToken: forgotResetToken,
          otp: forgotOtp.trim(),
          password: forgotNewPassword,
          confirmPassword: forgotConfirmPassword,
        },
        { withCredentials: true }
      );
      if (res.data?.success) {
        setSuccessMessage(res.data.message);
        setIdentifier(forgotIdentifier.trim());
        setPassword(forgotNewPassword);
        setTimeout(() => {
          setIsForgotMode(false);
          setForgotStep(1);
          setForgotOtp("");
          setForgotNewPassword("");
          setForgotConfirmPassword("");
          setSuccessMessage("Password updated! Sign in with your new password.");
        }, 1800);
      }
    } catch (err) {
      setErrorMessage(err.response?.data?.message || "Failed to reset password.");
    } finally {
      setIsSubmitting(false);
    }
  };

  return (
    <div className="AdminLogin-container">
      <div className="AdminLogin-shell">
        {/* LEFT PANEL: Alka Drops Operations Showcase */}
        <div className="AdminLogin-left">
          <div className="AdminLogin-leftGlow AdminLogin-leftGlow--one" aria-hidden="true" />
          <div className="AdminLogin-leftGlow AdminLogin-leftGlow--two" aria-hidden="true" />

          <div className="AdminLogin-leftTop">
            <div className="AdminLogin-leftBrand">
              <div className="AdminLogin-logoWrap">
                <Droplets className="AdminLogin-logoIcon" size={28} />
              </div>
              <div>
                <h2 className="AdminLogin-leftBrandName">ALKA DROPS</h2>
                <span className="AdminLogin-leftBrandTag">Pure Alkaline Hydration</span>
              </div>
            </div>

            <div className="AdminLogin-leftHero">
              <span className="AdminLogin-pill">
                <ShieldCheck size={14} />
                <span>Command &amp; Fleet Portal</span>
              </span>
              <h1>
                Powering Pure Water Delivery Across <span>Bhubaneswar</span>
              </h1>
              <p>
                Unified operations hub for dispatch run sheets, 20L jar inventory,
                subscription drops, and live rider GPS attendance.
              </p>
            </div>
          </div>

          <div className="AdminLogin-features">
            <div className="AdminLogin-featureItem">
              <div className="AdminLogin-featureIcon">
                <Truck size={18} />
              </div>
              <div>
                <h3>Live Fleet &amp; GPS Dispatch</h3>
                <p>Real-time shift check-ins, route tracking, and doorstep delivery proof.</p>
              </div>
            </div>

            <div className="AdminLogin-featureItem">
              <div className="AdminLogin-featureIcon">
                <PackageCheck size={18} />
              </div>
              <div>
                <h3>20L Jar &amp; Can Reconciliation</h3>
                <p>Track bottle drops, empty jar returns, and warehouse stock effortlessly.</p>
              </div>
            </div>
          </div>

          <div className="AdminLogin-leftFooter">
            <span className="statusDot" />
            <span>Encrypted Session • Role-Based Access</span>
          </div>
        </div>

        {/* RIGHT PANEL: Clean Sign-In Card */}
        <div className="AdminLogin-right">
          <div className="AdminLogin-card">
            <div className="AdminLogin-brand">
              <div className="AdminLogin-mobileLogo">
                <Droplets size={24} />
              </div>
              <h2 className="AdminLogin-brandName">Welcome Back</h2>
              <span className="AdminLogin-portalTag">
                Sign in with your User ID &amp; Password
              </span>
            </div>

            {/* Alerts */}
            {errorMessage && (
              <div className="AdminLogin-alert error">
                <FiAlertCircle />
                <span>{errorMessage}</span>
              </div>
            )}
            {successMessage && (
              <div className="AdminLogin-alert success">
                <FiCheckCircle />
                <span>{successMessage}</span>
              </div>
            )}

        {!isForgotMode ? (
          /* Normal Sign In Form */
          <>
            <form onSubmit={handleSubmit} className="AdminLogin-form">
              <div className="AdminLogin-field">
                <label>User ID</label>
                <div className="AdminLogin-inputWrap">
                  <FiUser className="inputIcon" />
                  <input
                    type="text"
                    placeholder="Enter email, partner ID, or mobile"
                    value={identifier}
                    onChange={(e) => setIdentifier(e.target.value)}
                    autoComplete="username"
                    required
                  />
                </div>
              </div>

              <div className="AdminLogin-field">
                <div className="AdminLogin-fieldHead">
                  <label>Password</label>
                  <button
                    type="button"
                    className="AdminLogin-forgotLink"
                    onClick={() => {
                      setIsForgotMode(true);
                      setForgotStep(1);
                      setForgotIdentifier(identifier);
                      setErrorMessage("");
                      setSuccessMessage("");
                    }}
                  >
                    Forgot Password?
                  </button>
                </div>
                <div className="AdminLogin-inputWrap">
                  <FiLock className="inputIcon" />
                  <input
                    type={showPassword ? "text" : "password"}
                    placeholder="Enter your password"
                    value={password}
                    onChange={(e) => setPassword(e.target.value)}
                    autoComplete="current-password"
                    required
                  />
                  <button
                    type="button"
                    className="AdminLogin-eyeBtn"
                    onClick={() => setShowPassword(!showPassword)}
                    title={showPassword ? "Hide password" : "Show password"}
                  >
                    {showPassword ? <FiEyeOff /> : <FiEye />}
                  </button>
                </div>
              </div>

              <button
                type="submit"
                className="AdminLogin-submitBtn"
                disabled={isSubmitting}
              >
                {isSubmitting ? (
                  "Authenticating..."
                ) : (
                  <>
                    <span>Sign In</span>
                    <FiArrowRight />
                  </>
                )}
              </button>
            </form>
          </>
        ) : (
          /* OTP-Based Password Reset Flow (Step 1 -> Step 2 -> Step 3) */
          <div className="AdminLogin-forgotSection">
            {/* Stepper Header */}
            <div className="AdminLogin-stepper">
              <div className={`AdminLogin-step ${forgotStep >= 1 ? "active" : ""} ${forgotStep > 1 ? "completed" : ""}`}>
                <span className="stepCircle">{forgotStep > 1 ? "✓" : "1"}</span>
                <span className="stepText">Identify</span>
              </div>
              <div className={`stepDivider ${forgotStep > 1 ? "completed" : ""}`} />
              <div className={`AdminLogin-step ${forgotStep >= 2 ? "active" : ""} ${forgotStep > 2 ? "completed" : ""}`}>
                <span className="stepCircle">{forgotStep > 2 ? "✓" : "2"}</span>
                <span className="stepText">Verify OTP</span>
              </div>
              <div className={`stepDivider ${forgotStep > 2 ? "completed" : ""}`} />
              <div className={`AdminLogin-step ${forgotStep === 3 ? "active" : ""}`}>
                <span className="stepCircle">3</span>
                <span className="stepText">Password</span>
              </div>
            </div>

            {/* STEP 1: Enter Account */}
            {forgotStep === 1 && (
              <form onSubmit={handleSendResetOtp} className="AdminLogin-form">
                <div className="AdminLogin-forgotHeading">
                  <h3>Reset Your Password</h3>
                  <p>Enter your registered email address or mobile number to receive a 6-digit verification code.</p>
                </div>

                <div className="AdminLogin-field">
                  <label>Registered Email or Mobile Number</label>
                  <div className="AdminLogin-inputWrap">
                    <FiMail className="inputIcon" />
                    <input
                      type="text"
                      placeholder="Enter registered email or mobile number"
                      value={forgotIdentifier}
                      onChange={(e) => setForgotIdentifier(e.target.value)}
                      required
                      autoFocus
                    />
                  </div>
                </div>

                <button
                  type="submit"
                  className="AdminLogin-submitBtn"
                  disabled={isSubmitting}
                >
                  {isSubmitting ? (
                    "Sending Code..."
                  ) : (
                    <>
                      <span>Send Verification Code</span>
                      <FiArrowRight />
                    </>
                  )}
                </button>
              </form>
            )}

            {/* STEP 2: "First Verified" (Verify OTP) */}
            {forgotStep === 2 && (
              <form onSubmit={handleVerifyResetOtp} className="AdminLogin-form">
                <div className="AdminLogin-forgotHeading">
                  <h3>Verify Security Code</h3>
                  <p>
                    We sent a 6-digit OTP code to <strong>{forgotMaskedEmail}</strong>. Enter it below to verify your account.
                  </p>
                </div>

                <div className="AdminLogin-field">
                  <label>6-Digit Verification Code</label>
                  <div className="AdminLogin-inputWrap">
                    <FiCheckCircle className="inputIcon" />
                    <input
                      type="text"
                      inputMode="numeric"
                      maxLength={6}
                      placeholder="• • • • • •"
                      className="otpInput"
                      value={forgotOtp}
                      onChange={(e) => setForgotOtp(e.target.value.replace(/\D/g, "").slice(0, 6))}
                      required
                      autoFocus
                    />
                  </div>
                  {forgotDemoOtp && (
                    <button
                      type="button"
                      className="AdminLogin-quickOtp"
                      onClick={() => setForgotOtp(forgotDemoOtp)}
                    >
                      Fill Code: <strong>{forgotDemoOtp}</strong>
                    </button>
                  )}
                </div>

                <button
                  type="submit"
                  className="AdminLogin-submitBtn"
                  disabled={isSubmitting || forgotOtp.trim().length !== 6}
                >
                  {isSubmitting ? (
                    "Verifying Code..."
                  ) : (
                    <>
                      <span>Verify Code</span>
                      <FiCheckCircle />
                    </>
                  )}
                </button>

                <div className="AdminLogin-subActions">
                  <button
                    type="button"
                    className="textBtn"
                    onClick={handleSendResetOtp}
                    disabled={isSubmitting}
                  >
                    Resend Code
                  </button>
                  <span className="dot">•</span>
                  <button
                    type="button"
                    className="textBtn"
                    onClick={() => {
                      setForgotStep(1);
                      setErrorMessage("");
                    }}
                  >
                    Change Email
                  </button>
                </div>
              </form>
            )}

            {/* STEP 3: "Then Confirm and Password" (New Password & Confirm) */}
            {forgotStep === 3 && (
              <form onSubmit={handleConfirmResetPassword} className="AdminLogin-form">
                <div className="AdminLogin-forgotHeading">
                  <div className="AdminLogin-verifiedTag">
                    <FiCheckCircle size={14} /> Code Verified Successfully
                  </div>
                  <h3>Set New Password</h3>
                  <p>Choose a secure password for your account.</p>
                </div>

                <div className="AdminLogin-field">
                  <label>New Password</label>
                  <div className="AdminLogin-inputWrap">
                    <FiLock className="inputIcon" />
                    <input
                      type={showForgotNewPassword ? "text" : "password"}
                      placeholder="Minimum 6 characters"
                      value={forgotNewPassword}
                      onChange={(e) => setForgotNewPassword(e.target.value)}
                      required
                      autoFocus
                    />
                    <button
                      type="button"
                      className="AdminLogin-eyeBtn"
                      onClick={() => setShowForgotNewPassword(!showForgotNewPassword)}
                    >
                      {showForgotNewPassword ? <FiEyeOff /> : <FiEye />}
                    </button>
                  </div>
                </div>

                <div className="AdminLogin-field">
                  <label>Confirm New Password</label>
                  <div className="AdminLogin-inputWrap">
                    <FiLock className="inputIcon" />
                    <input
                      type={showForgotConfirmPassword ? "text" : "password"}
                      placeholder="Re-enter password to confirm"
                      value={forgotConfirmPassword}
                      onChange={(e) => setForgotConfirmPassword(e.target.value)}
                      required
                    />
                    <button
                      type="button"
                      className="AdminLogin-eyeBtn"
                      onClick={() => setShowForgotConfirmPassword(!showForgotConfirmPassword)}
                    >
                      {showForgotConfirmPassword ? <FiEyeOff /> : <FiEye />}
                    </button>
                  </div>
                </div>

                <button
                  type="submit"
                  className="AdminLogin-submitBtn"
                  disabled={isSubmitting}
                >
                  {isSubmitting ? (
                    "Updating Password..."
                  ) : (
                    <>
                      <span>Confirm &amp; Update Password</span>
                      <FiLock />
                    </>
                  )}
                </button>
              </form>
            )}

            <button
              type="button"
              className="AdminLogin-backBtn"
              onClick={() => {
                setIsForgotMode(false);
                setForgotStep(1);
                setErrorMessage("");
                setSuccessMessage("");
              }}
            >
              <FiArrowLeft />
              <span>Back to Sign In</span>
            </button>
          </div>
        )}
          </div>
        </div>
      </div>
    </div>
  );
};

export default AdminLogin;

