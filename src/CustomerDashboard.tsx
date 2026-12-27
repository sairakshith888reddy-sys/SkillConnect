
import { useEffect, useState } from "react";
import { Link, useNavigate } from "react-router-dom";
import {
  User,
  Star,
  MessageSquare,
  Search,
  LogOut,
  MapPin,
  Briefcase,
} from "lucide-react";

import { supabase } from "./lib/supabase";
import "./CustomerDashboard.css";

type Review = {
  id: string;
  professional_id: string;
  rating: number;
  review: string;
  created_at: string;
  professionalName: string;
  professionalTitle: string;
};

type Customer = {
  full_name: string;
  phone: string;
};

export default function CustomerDashboard() {
  const navigate = useNavigate();

  const [customer, setCustomer] = useState<Customer | null>(null);
  const [reviews, setReviews] = useState<Review[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  useEffect(() => {
    loadDashboard();
  }, []);

  async function loadDashboard() {
    setLoading(true);
    setError("");

    try {
      // Check logged-in user
      const {
        data: { user },
        error: authError,
      } = await supabase.auth.getUser();

      if (authError) throw authError;

      if (!user) {
        navigate("/login");
        return;
      }

      // Fetch customer profile (phone column removed)
      const { data: profile, error: profileError } = await supabase
        .from("profiles")
        .select("full_name, role")
        .eq("id", user.id)
        .maybeSingle();

      if (profileError) throw profileError;

      if (!profile) {
        throw new Error("Customer profile not found.");
      }

      if (profile.role !== "customer") {
        navigate("/");
        return;
      }

      setCustomer({
        full_name: profile.full_name || "Customer",
        phone: "Not provided",
      });

      // Fetch customer's reviews
      const { data: reviewData, error: reviewError } = await supabase
        .from("professional_reviews")
        .select("id, professional_id, rating, review, created_at")
        .eq("customer_id", user.id)
        .order("created_at", { ascending: false });

      if (reviewError) throw reviewError;

      // Fetch professional details
      const professionalIds = [
        ...new Set((reviewData || []).map((item) => item.professional_id)),
      ];

      let professionalMap: Record<
        string,
        { display_name: string; professional_title: string }
      > = {};

      if (professionalIds.length > 0) {
        const { data: professionalData, error: professionalError } =
          await supabase
            .from("professional_profiles")
            .select("id, display_name, professional_title")
            .in("id", professionalIds);

        if (professionalError) throw professionalError;

        professionalMap = Object.fromEntries(
          (professionalData || []).map((item) => [
            item.id,
            {
              display_name: item.display_name,
              professional_title: item.professional_title,
            },
          ])
        );
      }

      // Format reviews
      const formattedReviews: Review[] = (reviewData || []).map((item) => ({
        ...item,
        professionalName:
          professionalMap[item.professional_id]?.display_name ||
          "Professional",
        professionalTitle:
          professionalMap[item.professional_id]?.professional_title || "",
      }));

      setReviews(formattedReviews);
    } catch (err: any) {
      console.error("Customer dashboard error:", err);

      const message =
        err?.message ||
        err?.details ||
        err?.hint ||
        JSON.stringify(err) ||
        "Unknown error occurred.";

      setError(message);
    } finally {
      setLoading(false);
    }
  }

  async function handleLogout() {
    const { error } = await supabase.auth.signOut();

    if (error) {
      setError(error.message);
      return;
    }

    navigate("/login");
  }

  if (loading) {
    return (
      <div className="customer-dashboard">
        <div className="customer-container">
          <p>Loading your dashboard...</p>
        </div>
      </div>
    );
  }

  if (error) {
    return (
      <div className="customer-dashboard">
        <div className="customer-container">
          <div className="customer-error">
            <h2>Unable to load your dashboard</h2>
            <p>{error}</p>
          </div>

          <button onClick={loadDashboard}>Try Again</button>
        </div>
      </div>
    );
  }

  return (
    <div className="customer-dashboard">
      <div className="customer-container">
        <header className="customer-header">
          <div>
            <h1>Customer Dashboard</h1>
            <p>Welcome back to SkillConnect!</p>
          </div>

          <button className="customer-logout" onClick={handleLogout}>
            <LogOut size={17} />
            Logout
          </button>
        </header>

        <section className="customer-card">
          <div className="customer-profile">
            <div className="customer-avatar">
              <User size={32} />
            </div>

            <div>
              <h2>{customer?.full_name}</h2>
              <p>SkillConnect Customer</p>
            </div>
          </div>

          <div className="customer-details">
            <p>
              <User size={17} />
              {customer?.full_name}
            </p>

            <p>
              <MessageSquare size={17} />
              {customer?.phone}
            </p>
          </div>
        </section>

        <h2 className="customer-section-title">Your Activity</h2>

        <div className="customer-stats">
          <div className="customer-stat">
            <MessageSquare size={25} />
            <h3>{reviews.length}</h3>
            <p>Reviews Submitted</p>
          </div>

          <div className="customer-stat">
            <Star size={25} />
            <h3>
              {reviews.length > 0
                ? (
                    reviews.reduce(
                      (total, item) => total + item.rating,
                      0
                    ) / reviews.length
                  ).toFixed(1)
                : "0.0"}
            </h3>
            <p>Average Rating Given</p>
          </div>

          <div className="customer-stat">
            <Briefcase size={25} />
            <h3>
              {new Set(reviews.map((item) => item.professional_id)).size}
            </h3>
            <p>Professionals Reviewed</p>
          </div>
        </div>

        <section className="customer-card">
          <h2>Your Reviews</h2>

          {reviews.length === 0 ? (
            <div className="customer-empty">
              <MessageSquare size={35} />
              <h3>No reviews yet</h3>
              <p>
                Explore professionals and share your experience
                after connecting with them.
              </p>
              <Link to="/find-professionals">
                Find Professionals
              </Link>
            </div>
          ) : (
            reviews.map((item) => (
              <div className="customer-review" key={item.id}>
                <div className="customer-review-header">
                  <div>
                    <h3>{item.professionalName}</h3>
                    <p>{item.professionalTitle}</p>
                  </div>

                  <span className="customer-rating">
                    <Star size={15} fill="currentColor" />
                    {item.rating}/5
                  </span>
                </div>

                <p className="customer-review-text">{item.review}</p>

                <span className="customer-review-date">
                  {new Date(item.created_at).toLocaleDateString()}
                </span>

                <Link
                  to={`/professional/${item.professional_id}`}
                  className="customer-view-link"
                >
                  View Professional <MapPin size={15} />
                </Link>
              </div>
            ))
          )}
        </section>

        <section className="customer-card">
          <h2>Quick Actions</h2>

          <div className="customer-links">
            <Link to="/find-professionals">
              <Search size={18} />
              Find Professionals
            </Link>

            <Link to="/">
              <MapPin size={18} />
              Back to Homepage
            </Link>
          </div>
        </section>
      </div>
    </div>
  );
}
