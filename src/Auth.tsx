
import { useState } from "react";
import { Link, useNavigate } from "react-router-dom";
import {
  ArrowLeft,
  User,
  Briefcase,
  Eye,
  EyeOff,
} from "lucide-react";
import { supabase } from "./lib/supabase";
import "./Auth.css";

type Role = "customer" | "professional";

export default function Auth() {
  const navigate = useNavigate();

  const [isSignup, setIsSignup] = useState(
    window.location.pathname === "/signup"
  );
  const [role, setRole] = useState<Role>("customer");
  const [showPassword, setShowPassword] = useState(false);

  const [name, setName] = useState("");
  const [email, setEmail] = useState("");
  const [phone, setPhone] = useState("");
  const [password, setPassword] = useState("");

  const [otpMode, setOtpMode] = useState(false);
  const [otp, setOtp] = useState("");

  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");
  const [message, setMessage] = useState("");

  async function handleSubmit(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault();
    setError("");
    setMessage("");
    setLoading(true);

    try {
      if (isSignup) {
        const { data, error } = await supabase.auth.signUp({
          email: email.trim(),
          password,
          options: {
            data: {
              full_name: name,
              phone,
              role,
            },
          },
        });

        if (error) throw error;

        if (!data.user) {
          throw new Error("Account could not be created. Please try again.");
        }

        setOtpMode(true);
        setOtp("");
        setMessage(`A verification code has been sent to ${email}.`);
      } else {
        const { data, error } =
          await supabase.auth.signInWithPassword({
            email: email.trim(),
            password,
          });

        if (error) throw error;

        if (!data.user) {
          throw new Error("Unable to sign in. Please try again.");
        }

        if (!data.user.email_confirmed_at) {
          await supabase.auth.signOut();
          throw new Error("Please verify your email before signing in.");
        }

        const { data: profile, error: profileError } =
          await supabase
            .from("profiles")
            .select("role")
            .eq("id", data.user.id)
            .single();

        if (profileError) throw profileError;

        if (profile.role === "professional") {
          navigate("/professional-setup");
        } else {
          navigate("/");
        }
      }
    } catch (err) {
      setError(
        err instanceof Error
          ? err.message
          : "Something went wrong. Please try again."
      );
    } finally {
      setLoading(false);
    }
  }

  async function verifyOTP(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault();
    setError("");
    setMessage("");
    setLoading(true);

    try {
      const { data, error } = await supabase.auth.verifyOtp({
        email: email.trim(),
        token: otp.trim(),
        type: "signup",
      });

      if (error) throw error;

      if (!data.user) {
        throw new Error("Verification failed. Please try again.");
      }

      const { data: profile, error: profileError } =
        await supabase
          .from("profiles")
          .select("role")
          .eq("id", data.user.id)
          .single();

      if (profileError) {
        throw new Error(
          "Email verified, but your profile could not be loaded. Please sign in."
        );
      }

      setMessage("Email verified successfully!");

      if (profile.role === "professional") {
        navigate("/professional-setup");
      } else {
        navigate("/");
      }
    } catch (err) {
      setError(
        err instanceof Error
          ? err.message
          : "Invalid verification code. Please try again."
      );
    } finally {
      setLoading(false);
    }
  }

  async function resendOTP() {
    setError("");
    setMessage("");
    setOtp("");
    setLoading(true);

    try {
      const { error } = await supabase.auth.resend({
        type: "signup",
        email: email.trim(),
      });

      if (error) throw error;

      setMessage("A new verification code has been sent to your email.");
    } catch (err) {
      setError(
        err instanceof Error
          ? err.message
          : "Unable to resend the verification code."
      );
    } finally {
      setLoading(false);
    }
  }

  function changeMode(signup: boolean) {
    setIsSignup(signup);
    setOtpMode(false);
    setOtp("");
    setError("");
    setMessage("");
    navigate(signup ? "/signup" : "/login");
  }

  return (
    <div className="auth-page">
      <header className="auth-header">
        <Link to="/" className="auth-logo">
          <span className="auth-logo-icon">S</span>
          SkillConnect
        </Link>

        <Link to="/" className="back-home">
          <ArrowLeft size={17} /> Back to Home
        </Link>
      </header>

      <main className="auth-container">
        <section className="auth-intro">
          <span className="auth-tag">
            YOUR SKILLS. YOUR OPPORTUNITIES.
          </span>

          <h1>
            {otpMode
              ? "Verify your email address."
              : isSignup
              ? "Join the SkillConnect community."
              : "Welcome back to SkillConnect."}
          </h1>

          <p>
            {otpMode
              ? "Enter the verification code sent to your email."
              : isSignup
              ? "Connect with people, discover opportunities and grow together."
              : "Sign in to connect with trusted professionals and discover services."}
          </p>

          <div className="auth-benefit">
            <span>✓</span> Connect with local professionals
          </div>

          <div className="auth-benefit">
            <span>✓</span> Discover services near you
          </div>

          <div className="auth-benefit">
            <span>✓</span> Build trust through experience and profiles
          </div>
        </section>

        <section className="auth-card">
          {otpMode ? (
            <>
              <h2>Verify your email</h2>

              <p className="auth-subtitle">
                Enter the 6-digit OTP sent to {email}
              </p>

              <form onSubmit={verifyOTP}>
                <div className="auth-field">
                  <label htmlFor="otp">
                    6-digit verification code
                  </label>

                  <input
                    id="otp"
                    type="text"
                    inputMode="numeric"
                    autoComplete="one-time-code"
                    placeholder="Enter 6-digit OTP"
                    value={otp}
                    onChange={(e) =>
                      setOtp(
                        e.target.value.replace(/\D/g, "").slice(0, 6)
                      )
                    }
                    maxLength={6}
                    required
                  />
                </div>

                {error && (
                  <p style={{ color: "red", marginTop: "10px" }}>
                    {error}
                  </p>
                )}

                {message && (
                  <p style={{ color: "green", marginTop: "10px" }}>
                    {message}
                  </p>
                )}

                <button
                  className="auth-submit"
                  type="submit"
                  disabled={loading || otp.length !== 6}
                >
                  {loading ? "Verifying..." : "Verify Email"}
                </button>
              </form>

              <button
                type="button"
                onClick={resendOTP}
                disabled={loading}
                style={{
                  marginTop: "16px",
                  background: "none",
                  border: "none",
                  cursor: "pointer",
                  color: "#2563eb",
                  width: "100%",
                }}
              >
                Resend OTP
              </button>
            </>
          ) : (
            <>
              <h2>{isSignup ? "Create your account" : "Sign in"}</h2>

              <p className="auth-subtitle">
                {isSignup
                  ? "Choose how you want to use SkillConnect."
                  : "Enter your account details to continue."}
              </p>

              {isSignup && (
                <>
                  <label className="field-label">
                    I want to join as
                  </label>

                  <div className="role-options">
                    <button
                      type="button"
                      className={`role-option ${
                        role === "customer" ? "selected" : ""
                      }`}
                      onClick={() => setRole("customer")}
                    >
                      <User size={22} />
                      <strong>Customer</strong>
                      <small>Find services</small>
                    </button>

                    <button
                      type="button"
                      className={`role-option ${
                        role === "professional" ? "selected" : ""
                      }`}
                      onClick={() => setRole("professional")}
                    >
                      <Briefcase size={22} />
                      <strong>Professional</strong>
                      <small>Offer services</small>
                    </button>
                  </div>
                </>
              )}

              <form onSubmit={handleSubmit}>
                {isSignup && (
                  <div className="auth-field">
                    <label htmlFor="name">Full name</label>
                    <input
                      id="name"
                      type="text"
                      placeholder="Enter your full name"
                      value={name}
                      onChange={(e) => setName(e.target.value)}
                      required
                    />
                  </div>
                )}

                <div className="auth-field">
                  <label htmlFor="email">Email address</label>
                  <input
                    id="email"
                    type="email"
                    placeholder="you@example.com"
                    value={email}
                    onChange={(e) => setEmail(e.target.value)}
                    required
                  />
                </div>

                {isSignup && (
                  <div className="auth-field">
                    <label htmlFor="phone">Phone number</label>
                    <input
                      id="phone"
                      type="tel"
                      placeholder="Enter your phone number"
                      value={phone}
                      onChange={(e) => setPhone(e.target.value)}
                      required
                    />
                  </div>
                )}

                <div className="auth-field">
                  <label htmlFor="password">Password</label>

                  <div className="password-input">
                    <input
                      id="password"
                      type={showPassword ? "text" : "password"}
                      placeholder="Enter your password"
                      value={password}
                      onChange={(e) => setPassword(e.target.value)}
                      minLength={6}
                      required
                    />

                    <button
                      type="button"
                      className="password-toggle"
                      onClick={() => setShowPassword(!showPassword)}
                      aria-label="Toggle password visibility"
                    >
                      {showPassword ? (
                        <EyeOff size={19} />
                      ) : (
                        <Eye size={19} />
                      )}
                    </button>
                  </div>
                </div>

                {error && (
                  <p style={{ color: "red", marginTop: "10px" }}>
                    {error}
                  </p>
                )}

                {message && (
                  <p style={{ color: "green", marginTop: "10px" }}>
                    {message}
                  </p>
                )}

                <button
                  className="auth-submit"
                  type="submit"
                  disabled={loading}
                >
                  {loading
                    ? "Please wait..."
                    : isSignup
                    ? "Create Account"
                    : "Sign In"}
                </button>
              </form>

              <div className="auth-switch">
                {isSignup
                  ? "Already have an account?"
                  : "Don't have an account?"}{" "}

                <button onClick={() => changeMode(!isSignup)}>
                  {isSignup ? "Sign in" : "Create account"}
                </button>
              </div>
            </>
          )}
        </section>
      </main>
    </div>
  );
}
