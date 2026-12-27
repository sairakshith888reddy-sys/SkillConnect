
import { useEffect, useState } from "react";
import { Link, useNavigate } from "react-router-dom";
import "./ProfessionalDashboard.css";
import {
  Star,
  MessageSquare,
  MapPin,
  Briefcase,
  IndianRupee,
  Edit,
  Eye,
  EyeOff,
  LogOut,
  User,
} from "lucide-react";

import { supabase } from "./lib/supabase";

type Professional = {
  id: string;
  display_name: string;
  professional_title: string;
  category: string;
  location: string;
  experience_years: number;
  starting_price: number;
  skills: string[];
  profile_photo_url?: string | null;
};

type Review = {
  id: string;
  rating: number;
  review: string;
  created_at: string;
};

export default function ProfessionalDashboard() {
  const navigate = useNavigate();

  const [professional, setProfessional] =
    useState<Professional | null>(null);

  const [reviews, setReviews] = useState<Review[]>([]);
  const [showContact, setShowContact] = useState(false);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  useEffect(() => {
    loadDashboard();
  }, []);

  async function loadDashboard() {
    setLoading(true);
    setError("");

    try {
      const {
        data: { user },
        error: authError,
      } = await supabase.auth.getUser();

      if (authError || !user) {
        navigate("/login");
        return;
      }

      const { data: profile, error: profileError } =
        await supabase
          .from("profiles")
          .select("role")
          .eq("id", user.id)
          .single();

      if (profileError || profile?.role !== "professional") {
        navigate("/");
        return;
      }

      const { data: professionalData, error: professionalError } =
        await supabase
          .from("professional_profiles")
          .select("*")
          .eq("user_id", user.id)
          .single();

      if (professionalError) {
        if (professionalError.code === "PGRST116") {
          setProfessional(null);
          return;
        }

        throw professionalError;
      }

      setProfessional(professionalData);

      const { data: reviewData, error: reviewError } =
        await supabase
          .from("professional_reviews")
          .select("id, rating, review, created_at")
          .eq("professional_id", professionalData.id)
          .order("created_at", { ascending: false });

      if (reviewError) {
        throw reviewError;
      }

      setReviews(reviewData || []);

      const { data: contactData, error: contactError } =
        await supabase
          .from("professional_contacts")
          .select("show_contact")
          .eq("user_id", user.id)
          .maybeSingle();

      if (contactError) {
        throw contactError;
      }

      setShowContact(contactData?.show_contact ?? false);
    } catch (err) {
      console.error("Dashboard error:", err);
      setError("Unable to load your dashboard. Please try again.");
    } finally {
      setLoading(false);
    }
  }

  async function handleLogout() {
    const { error } = await supabase.auth.signOut();

    if (error) {
      setError("Unable to log out. Please try again.");
      return;
    }

    navigate("/login");
  }

  const averageRating =
    reviews.length > 0
      ? (
          reviews.reduce((total, item) => total + item.rating, 0) /
          reviews.length
        ).toFixed(1)
      : "0.0";

  if (loading) {
    return (
      <div className="professional-dashboard">
        <div className="dashboard-container">
          <p>Loading your dashboard...</p>
        </div>
      </div>
    );
  }

  if (error) {
    return (
      <div className="professional-dashboard">
        <div className="dashboard-container">
          <div className="dashboard-error">
            {error}
          </div>
          <button onClick={loadDashboard}>
            Try Again
          </button>
        </div>
      </div>
    );
  }

  if (!professional) {
    return (
      <div className="professional-dashboard">
        <div className="dashboard-container">
          <div className="dashboard-card">
            <h2>Complete Your Professional Profile</h2>
            <p className="dashboard-muted">
              Create your profile to start receiving customers
              through SkillConnect.
            </p>

            <Link
              to="/professional-setup"
              className="dashboard-edit-button"
            >
              Create Profile
            </Link>
          </div>
        </div>
      </div>
    );
  }

  return (
    <div className="professional-dashboard">
      <div className="dashboard-container">

        {/* Dashboard Header */}
        <header className="dashboard-header">
          <div>
            <h1>Professional Dashboard</h1>
            <p className="dashboard-muted">
              Manage your SkillConnect professional account.
            </p>
          </div>

          <button
            className="dashboard-logout-button"
            onClick={handleLogout}
          >
            <LogOut size={17} />
            Logout
          </button>
        </header>

        {/* Profile Card */}
        <section className="dashboard-card">
          <div className="dashboard-profile-header">

            <div className="dashboard-avatar">
              {professional.profile_photo_url ? (
                <img
                  src={professional.profile_photo_url}
                  alt={`${professional.display_name}'s profile`}
                  className="dashboard-profile-photo"
                />
              ) : (
                <User size={32} />
              )}
            </div>

            <div>
              <h2>{professional.display_name}</h2>
              <p className="dashboard-muted">
                {professional.professional_title}
              </p>
            </div>
          </div>

          <div className="dashboard-info">
            <p>
              <Briefcase size={17} />
              {professional.category}
            </p>

            <p>
              <MapPin size={17} />
              {professional.location}
            </p>

            <p>
              <IndianRupee size={17} />
              Starting at ₹{professional.starting_price}
            </p>
          </div>

          <p>
            <strong>Experience:</strong>{" "}
            {professional.experience_years} years
          </p>

          <div className="dashboard-skills">
            <strong>Skills:</strong>

            <div className="dashboard-skill-list">
              {(professional.skills || []).map((skill, index) => (
                <span key={index} className="dashboard-skill">
                  {skill}
                </span>
              ))}
            </div>
          </div>

          <div className="dashboard-actions">
            <Link
              to="/professional-setup"
              className="dashboard-edit-button"
            >
              <Edit size={16} />
              Edit Profile
            </Link>

            <Link
              to={`/professional/${professional.id}`}
              className="dashboard-view-button"
            >
              <Eye size={16} />
              View Public Profile
            </Link>
          </div>
        </section>

        {/* Statistics */}
        <h2 className="dashboard-section-title">
          Your Performance
        </h2>

        <div className="dashboard-stats">
          <div className="dashboard-stat">
            <Star size={25} />
            <h3>{averageRating} / 5</h3>
            <p>Average Rating</p>
          </div>

          <div className="dashboard-stat">
            <MessageSquare size={25} />
            <h3>{reviews.length}</h3>
            <p>Total Reviews</p>
          </div>

          <div className="dashboard-stat">
            {showContact ? (
              <Eye size={25} />
            ) : (
              <EyeOff size={25} />
            )}

            <h3>{showContact ? "Visible" : "Hidden"}</h3>
            <p>Contact Visibility</p>
          </div>
        </div>

        {/* Reviews */}
        <section className="dashboard-card">
          <h2>Customer Reviews</h2>

          {reviews.length === 0 ? (
            <p className="dashboard-muted">
              You haven't received any reviews yet.
            </p>
          ) : (
            reviews.map((item) => (
              <div className="dashboard-review" key={item.id}>
                <div className="dashboard-review-stars">
                  {"★".repeat(item.rating)}
                  {"☆".repeat(5 - item.rating)}
                </div>

                <p>{item.review}</p>

                <span className="dashboard-review-date">
                  {new Date(item.created_at).toLocaleDateString()}
                </span>
              </div>
            ))
          )}
        </section>

        {/* Quick Links */}
        <section className="dashboard-card">
          <h2>Quick Links</h2>

          <div className="dashboard-links">
            <Link to="/professional-setup">
              <Edit size={17} />
              Edit Your Profile
            </Link>

            <Link to={`/professional/${professional.id}`}>
              <Eye size={17} />
              View Your Public Profile
            </Link>

            <Link to="/find-professionals">
              <Briefcase size={17} />
              Find Professionals
            </Link>

            <Link to="/">
              <MapPin size={17} />
              Go to Homepage
            </Link>
          </div>
        </section>

      </div>
    </div>
  );
}
