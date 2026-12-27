
import { useEffect, useState } from "react";
import { Link } from "react-router-dom";
import {
  ArrowRight, Search, MapPin, Wrench, Home, Sparkles,
  GraduationCap, Laptop, Camera, Car, BriefcaseBusiness,
  ShieldCheck, Star, Menu, X, Users
} from "lucide-react";
import { supabase } from "./lib/supabase";
import "./App.css";

const categories = [
  { name: "Home Services", skills: "Electrician · Plumber · Cleaner", icon: Home, color: "mint" },
  { name: "Repair & Construction", skills: "Carpenter · Painter · Mason", icon: Wrench, color: "yellow" },
  { name: "Beauty & Wellness", skills: "Beautician · Fitness Trainer · Makeup Artist", icon: Sparkles, color: "pink" },
  { name: "Education", skills: "Tutor · Music Teacher · Language Trainer", icon: GraduationCap, color: "blue" },
  { name: "Technology", skills: "Web Developer · Graphic Designer · IT Support", icon: Laptop, color: "cyan" },
  { name: "Creative & Events", skills: "Photographer · Videographer · Event Planner", icon: Camera, color: "purple" },
  { name: "Transport", skills: "Driver · Delivery Partner · Vehicle Mechanic", icon: Car, color: "blue" },
  { name: "Business Services", skills: "Accountant · Consultant · Legal Services", icon: BriefcaseBusiness, color: "yellow" },
];

type Professional = {
  id: string;
  display_name: string;
  professional_title: string;
  category: string | null;
  experience_years: number | null;
  skills: string[] | null;
  location: string | null;
  service_radius_km: number | null;
  about: string | null;
  starting_price: number | null;
  latitude: number | null;
  longitude: number | null;
};

function HomePage() {
  const [professionals, setProfessionals] = useState<Professional[]>([]);
  const [skill, setSkill] = useState("");
  const [location, setLocation] = useState("");
  const [showAll, setShowAll] = useState(false);
  const [menuOpen, setMenuOpen] = useState(false);
  const [searched, setSearched] = useState(false);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  const [isLoggedIn, setIsLoggedIn] = useState(false);
  const [isProfessional, setIsProfessional] = useState(false);

  const [customerLatitude, setCustomerLatitude] = useState<number | null>(null);
  const [customerLongitude, setCustomerLongitude] = useState<number | null>(null);
  const [gpsAccuracy, setGpsAccuracy] = useState<number | null>(null);
  const [locationLoading, setLocationLoading] = useState(false);
  const [locationMessage, setLocationMessage] = useState("");

  // Load only the 12 newest profiles on the homepage.
  useEffect(() => {
    let active = true;

    async function fetchProfessionals() {
      setLoading(true);
      setError("");

      const { data, error } = await supabase
        .from("professional_profiles")
        .select(`
          id,
          display_name,
          professional_title,
          category,
          experience_years,
          skills,
          location,
          service_radius_km,
          about,
          starting_price,
          latitude,
          longitude
        `)
        .order("created_at", { ascending: false })
        .limit(12);

      if (!active) return;

      if (error) {
        console.error("Error fetching professionals:", error.message);
        setError(error.message);
      } else {
        setProfessionals((data || []) as Professional[]);
      }

      setLoading(false);
    }

    fetchProfessionals();

    return () => {
      active = false;
    };
  }, []);

  // Check logged-in user's role.
  useEffect(() => {
    let active = true;

    async function checkUserRole() {
      const {
        data: { user },
      } = await supabase.auth.getUser();

      if (!active) return;

      if (!user) {
        setIsLoggedIn(false);
        setIsProfessional(false);
        return;
      }

      setIsLoggedIn(true);

      const { data, error } = await supabase
        .from("profiles")
        .select("role")
        .eq("id", user.id)
        .maybeSingle();

      if (!active) return;

      if (error) {
        console.error("Error checking user role:", error.message);
        setIsProfessional(false);
        return;
      }

      setIsProfessional(data?.role === "professional");
    }

    checkUserRole();

    const {
      data: { subscription },
    } = supabase.auth.onAuthStateChange(() => {
      setTimeout(() => {
        if (active) checkUserRole();
      }, 0);
    });

    return () => {
      active = false;
      subscription.unsubscribe();
    };
  }, []);

  function getCustomerLocation() {
    if (!navigator.geolocation) {
      setLocationMessage("Your browser does not support GPS location.");
      return;
    }

    setLocationLoading(true);
    setLocationMessage("Getting your current location...");

    navigator.geolocation.getCurrentPosition(
      (position) => {
        const accuracy = position.coords.accuracy;

        console.log("Homepage customer GPS:", {
          latitude: position.coords.latitude,
          longitude: position.coords.longitude,
          accuracy,
        });

        if (accuracy > 100) {
          setLocationMessage(
            `GPS accuracy is ${Math.round(accuracy)} metres. Please try again after deployment or use manual location search.`
          );
          setLocationLoading(false);
          return;
        }

        setCustomerLatitude(position.coords.latitude);
        setCustomerLongitude(position.coords.longitude);
        setGpsAccuracy(accuracy);
        setLocationMessage(
          `Location detected successfully. Estimated GPS accuracy: ±${Math.round(accuracy)} metres.`
        );
        setSearched(true);
        setLocationLoading(false);
      },
      (error) => {
        console.error("Homepage GPS error:", error.message);

        if (error.code === error.PERMISSION_DENIED) {
          setLocationMessage("Location permission denied. You can continue using manual location search.");
        } else if (error.code === error.TIMEOUT) {
          setLocationMessage("Location request timed out. Please try again.");
        } else {
          setLocationMessage("Unable to detect your location. You can use manual location search.");
        }

        setLocationLoading(false);
      },
      {
        enableHighAccuracy: true,
        timeout: 30000,
        maximumAge: 0,
      }
    );
  }

  function calculateDistance(
    lat1: number,
    lon1: number,
    lat2: number,
    lon2: number
  ) {
    const earthRadiusKm = 6371;
    const toRadians = (degrees: number) => (degrees * Math.PI) / 180;

    const latitudeDifference = toRadians(lat2 - lat1);
    const longitudeDifference = toRadians(lon2 - lon1);

    const a =
      Math.sin(latitudeDifference / 2) ** 2 +
      Math.cos(toRadians(lat1)) *
        Math.cos(toRadians(lat2)) *
        Math.sin(longitudeDifference / 2) ** 2;

    const c = 2 * Math.atan2(Math.sqrt(a), Math.sqrt(1 - a));

    return earthRadiusKm * c;
  }

  const results = professionals
    .map((person) => {
      let distance: number | null = null;

      if (
        customerLatitude !== null &&
        customerLongitude !== null &&
        person.latitude != null &&
        person.longitude != null
      ) {
        distance = calculateDistance(
          customerLatitude,
          customerLongitude,
          Number(person.latitude),
          Number(person.longitude)
        );
      }

      return { ...person, distance };
    })
    .filter((person) => {
      const searchText = [
        person.display_name,
        person.professional_title,
        person.category || "",
        ...(person.skills || []),
      ].join(" ").toLowerCase();

      const skillMatch =
        !skill.trim() ||
        searchText.includes(skill.trim().toLowerCase());

      const locationMatch =
        !location.trim() ||
        (person.location || "").toLowerCase().includes(location.trim().toLowerCase());

      if (customerLatitude !== null && customerLongitude !== null) {
        if (person.distance === null) return false;

        if (
          person.service_radius_km == null ||
          person.distance > Number(person.service_radius_km)
        ) {
          return false;
        }
      }

      return skillMatch && locationMatch;
    });

  function searchProfessionals() {
    setSearched(true);
    document.getElementById("professionals")?.scrollIntoView({
      behavior: "smooth",
    });
  }

  function getInitials(name: string) {
    return name
      .split(" ")
      .filter(Boolean)
      .slice(0, 2)
      .map((part) => part[0].toUpperCase())
      .join("");
  }

  function formatExperience(years: number | null) {
    if (!years) return "Fresher";
    return `${years}+ years`;
  }

  return (
    <>
      <header className="navbar">
        <a className="brand" href="#home">
          <span className="brand-icon">S</span>
          <span>skill<span className="brand-green">connect</span></span>
        </a>

        <button
          className="mobile-toggle"
          onClick={() => setMenuOpen(!menuOpen)}
          aria-label="Toggle navigation"
        >
          {menuOpen ? <X /> : <Menu />}
        </button>

        <nav className={menuOpen ? "nav-links open" : "nav-links"}>
          <Link to="/find-professionals" onClick={() => setMenuOpen(false)}>
            Find Professionals
          </Link>

          <a href="#how-it-works" onClick={() => setMenuOpen(false)}>
            How it works
          </a>

          <a href="#categories" onClick={() => setMenuOpen(false)}>
            Explore skills
          </a>
        </nav>

        <div className="nav-actions">
          {isLoggedIn ? (
            <Link
              to={
                isProfessional
                  ? "/professional-dashboard"
                  : "/customer-dashboard"
              }
              className="join-button"
            >
              My Dashboard <ArrowRight size={18} />
            </Link>
          ) : (
            <>
              <Link to="/login" className="login-link">
                Log in
              </Link>

              <Link to="/signup?role=professional" className="join-button">
                Join as a professional <ArrowRight size={18} />
              </Link>
            </>
          )}
        </div>
      </header>

      <main>
        <section className="hero" id="home">
          <div className="hero-content">
            <div className="eyebrow">
              <Sparkles size={17} />
              THE MARKETPLACE FOR EVERY SKILL
            </div>

            <h1>
              Good work starts
              <br />
              with <span>the right</span>
              <br />
              <span>connection.</span>
            </h1>

            <p className="hero-description">
              Find trusted professionals around you, or turn what you do
              best into your next opportunity.
            </p>

            <div className="search-box">
              <div className="search-field">
                <Search size={24} />
                <div>
                  <label htmlFor="skill">WHAT DO YOU NEED?</label>
                  <input
                    id="skill"
                    value={skill}
                    onChange={(e) => setSkill(e.target.value)}
                    placeholder="e.g. Electrician, designer, tutor"
                  />
                </div>
              </div>

              <div className="search-field location-field">
                <MapPin size={24} />
                <div>
                  <label htmlFor="location">YOUR LOCATION</label>
                  <input
                    id="location"
                    value={location}
                    onChange={(e) => setLocation(e.target.value)}
                    placeholder="City, area or PIN code"
                  />
                </div>
              </div>

              <button className="search-button" onClick={searchProfessionals}>
                Search <ArrowRight size={19} />
              </button>
            </div>

            <div style={{ marginTop: "16px" }}>
              <button
                type="button"
                onClick={getCustomerLocation}
                disabled={locationLoading}
                style={{
                  padding: "11px 17px",
                  border: "1px solid #16865d",
                  borderRadius: "8px",
                  background: "#f8fcfa",
                  color: "#16865d",
                  cursor: locationLoading ? "not-allowed" : "pointer",
                  opacity: locationLoading ? 0.7 : 1,
                  display: "inline-flex",
                  alignItems: "center",
                  gap: "8px",
                }}
              >
                <MapPin size={18} />
                {locationLoading ? "Detecting Location..." : "Use My Current Location"}
              </button>

              {locationMessage && (
                <p style={{ marginTop: "10px", fontSize: "14px" }}>
                  {locationMessage}
                </p>
              )}

              {gpsAccuracy !== null && (
                <p style={{ fontSize: "13px" }}>
                  Estimated GPS error: ±{Math.round(gpsAccuracy)} metres
                </p>
              )}
            </div>

            <div style={{ marginTop: "18px" }}>
              <Link to="/find-professionals" className="text-link">
                Browse All Professionals <ArrowRight size={19} />
              </Link>
            </div>

            <div className="hero-note">
              <div className="avatar-stack">
                <span>R</span><span>S</span><span>M</span><span>+</span>
              </div>
              <p>
                <strong>Local skills. Real people.</strong> Find the help you need.
              </p>
            </div>
          </div>

          <div className="hero-visual">
            <div className="orbit orbit-one" />
            <div className="orbit orbit-two" />
            <span className="orbit-dot dot-one" />
            <span className="orbit-dot dot-two" />

            <div className="skill-symbol">
              <Wrench size={65} strokeWidth={1.8} />
            </div>

            <div className="floating-card trusted-card">
              <span className="floating-icon"><ShieldCheck /></span>
              <div>
                <strong>Trusted professionals</strong>
                <small>Ready to help nearby</small>
              </div>
            </div>

            <div className="floating-card opportunity-card">
              <span className="floating-icon blue-icon">
                <BriefcaseBusiness />
              </span>
              <div>
                <strong>More opportunities</strong>
                <small>Showcase what you do</small>
              </div>
            </div>

            <div className="symbol-caption">Skills bring us together.</div>
          </div>
        </section>

        <section className="categories-section section-wrap" id="categories">
          <div className="section-heading">
            <div>
              <div className="eyebrow">EXPLORE POSSIBILITIES</div>
              <h2>What can we help you with?</h2>
              <p>From everyday fixes to specialist expertise, find the right skill.</p>
            </div>

            <button className="text-link" onClick={() => setShowAll(!showAll)}>
              {showAll ? "Show less" : "Explore all services"}
              <ArrowRight size={19} />
            </button>
          </div>

          <div className="category-grid">
            {(showAll
              ? [
                  ...categories,
                  { name: "Health & Fitness", skills: "Trainer · Yoga Instructor · Coach", icon: Star, color: "pink" },
                  { name: "Other Services", skills: "Explore more professional skills", icon: Users, color: "mint" },
                ]
              : categories
            ).map((category) => {
              const Icon = category.icon;

              return (
                <button
                  className="category-card"
                  key={category.name}
                  onClick={() => {
                    setSkill(category.skills.split(" · ")[0]);
                    setSearched(true);
                    document.getElementById("professionals")?.scrollIntoView({
                      behavior: "smooth",
                    });
                  }}
                >
                  <span className={`category-icon ${category.color}`}>
                    <Icon size={25} />
                  </span>
                  <ArrowRight className="category-arrow" size={20} />
                  <h3>{category.name}</h3>
                  <p>{category.skills}</p>
                </button>
              );
            })}
          </div>
        </section>

        <section className="professionals-section section-wrap" id="professionals">
          <div className="section-heading">
            <div>
              <div className="eyebrow">MEET THE TALENT</div>
              <h2>
                {customerLatitude !== null
                  ? "Professionals near you"
                  : "Professionals ready to help"}
              </h2>
              <p>
                {customerLatitude !== null
                  ? `Showing ${results.length} professionals within their service radius`
                  : searched
                    ? `Showing ${results.length} matching professionals`
                    : "Discover skilled people and the work they do."}
              </p>
            </div>
          </div>

          <div className="professional-grid">
            {loading ? (
              <div className="empty-state">Loading professionals...</div>
            ) : error ? (
              <div className="empty-state">
                Unable to load professionals: {error}
              </div>
            ) : results.length > 0 ? (
              results.map((person) => (
                <Link
                  to={`/professional/${person.id}`}
                  className="professional-card"
                  key={person.id}
                  style={{
                    textDecoration: "none",
                    color: "inherit",
                    cursor: "pointer",
                    display: "block",
                  }}
                >
                  <div className="professional-top">
                    <div className="professional-avatar">
                      {getInitials(person.display_name)}
                    </div>
                    <span className="verified">
                      <ShieldCheck size={14} /> Professional
                    </span>
                  </div>

                  <h3>{person.display_name}</h3>

                  <p className="professional-skill">
                    {person.professional_title}
                  </p>

                  {person.category && (
                    <p className="professional-meta">{person.category}</p>
                  )}

                  {person.location && (
                    <p className="professional-meta">
                      <MapPin size={15} /> {person.location}
                    </p>
                  )}

                  {customerLatitude !== null && person.distance !== null && (
                    <p className="professional-meta" style={{ color: "#16865d", fontWeight: 600 }}>
                      <MapPin size={15} /> {person.distance.toFixed(2)} km away
                    </p>
                  )}

                  <p className="professional-meta">
                    {formatExperience(person.experience_years)} experience
                  </p>

                  {person.skills && person.skills.length > 0 && (
                    <p className="professional-meta">
                      Skills: {person.skills.join(", ")}
                    </p>
                  )}

                  {person.about && (
                    <p className="professional-meta">{person.about}</p>
                  )}

                  <div className="professional-bottom">
                    <strong>
                      {person.starting_price != null
                        ? `₹${Number(person.starting_price).toLocaleString("en-IN")} onwards`
                        : "Price not specified"}
                    </strong>
                  </div>

                  <div style={{ marginTop: "12px", color: "#15966b", fontWeight: 600 }}>
                    View Profile →
                  </div>
                </Link>
              ))
            ) : (
              <div className="empty-state">
                {professionals.length === 0
                  ? "No professionals have registered yet. Be the first to join SkillConnect!"
                  : customerLatitude !== null
                    ? "No professionals are available within their service radius. Try manual location search by clearing GPS using a page refresh."
                    : "No professionals match your search. Try another skill or location."}
              </div>
            )}
          </div>
        </section>

        <section className="how-section" id="how-it-works">
          <div className="section-wrap">
            <div className="eyebrow">SIMPLE BY DESIGN</div>
            <h2>Good connections start here.</h2>

            <div className="how-grid">
              <div>
                <span>01</span>
                <h3>Discover</h3>
                <p>Search for the skill or service you need.</p>
              </div>
              <div>
                <span>02</span>
                <h3>Connect</h3>
                <p>Explore professional profiles and find the right match.</p>
              </div>
              <div>
                <span>03</span>
                <h3>Get it done</h3>
                <p>Connect with a professional and get started.</p>
              </div>
            </div>
          </div>
        </section>

        <section className="join-section section-wrap" id="join">
          <div>
            <div className="eyebrow">YOUR SKILL HAS VALUE</div>
            <h2>Turn your skills into opportunities.</h2>
            <p>
              Create a profile, showcase your work and connect with
              people who need your expertise.
            </p>
          </div>
          <Link to="/signup?role=professional" className="join-button">
            Join SkillConnect <ArrowRight size={18} />
          </Link>
        </section>
      </main>

      <footer>
        <a className="brand" href="#home">
          <span className="brand-icon">S</span>
          <span>skill<span className="brand-green">connect</span></span>
        </a>
        <p>Every skill deserves an opportunity.</p>
        <small>© 2026 SkillConnect. All rights reserved.</small>
      </footer>
    </>
  );
}

export default HomePage;
