
import { useEffect, useState } from "react";
import { Link } from "react-router-dom";
import { ArrowLeft, MapPin, Search, User } from "lucide-react";
import { supabase } from "./lib/supabase";
import "./FindProfessionals.css";

const PAGE_SIZE = 24;

type Professional = {
  id: string;
  display_name: string;
  professional_title: string;
  category: string | null;
  experience_years: number | null;
  location: string | null;
  starting_price: number | null;
  about: string | null;
  skills: string[] | null;
  profile_photo_url?: string | null;
  latitude: number | null;
  longitude: number | null;
  service_radius_km: number | null;
};

export default function FindProfessionals() {
  const [professionals, setProfessionals] = useState<Professional[]>([]);
  const [search, setSearch] = useState("");
  const [location, setLocation] = useState("");
  const [loading, setLoading] = useState(true);
  const [loadingMore, setLoadingMore] = useState(false);
  const [hasMore, setHasMore] = useState(true);
  const [error, setError] = useState("");

  const [customerLatitude, setCustomerLatitude] = useState<number | null>(null);
  const [customerLongitude, setCustomerLongitude] = useState<number | null>(null);
  const [gpsAccuracy, setGpsAccuracy] = useState<number | null>(null);
  const [locationLoading, setLocationLoading] = useState(false);
  const [locationMessage, setLocationMessage] = useState("");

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
          location,
          starting_price,
          about,
          skills,
          profile_photo_url,
          latitude,
          longitude,
          service_radius_km
        `)
        .order("created_at", { ascending: false })
        .range(0, PAGE_SIZE - 1);

      if (!active) return;

      if (error) {
        console.error("Error fetching professionals:", error.message);
        setError("Unable to load professionals. Please refresh the page.");
      } else {
        const results = (data || []) as Professional[];
        setProfessionals(results);
        setHasMore(results.length === PAGE_SIZE);
      }

      setLoading(false);
    }

    fetchProfessionals();

    return () => {
      active = false;
    };
  }, []);

  async function loadMoreProfessionals() {
    if (loadingMore || !hasMore) return;

    setLoadingMore(true);

    const from = professionals.length;
    const to = from + PAGE_SIZE - 1;

    const { data, error } = await supabase
      .from("professional_profiles")
      .select(`
        id,
        display_name,
        professional_title,
        category,
        experience_years,
        location,
        starting_price,
        about,
        skills,
        profile_photo_url,
        latitude,
        longitude,
        service_radius_km
      `)
      .order("created_at", { ascending: false })
      .range(from, to);

    if (error) {
      console.error("Error loading more professionals:", error.message);
      setError("Unable to load more professionals. Please try again.");
    } else {
      const results = (data || []) as Professional[];

      setProfessionals((previous) => [...previous, ...results]);
      setHasMore(results.length === PAGE_SIZE);
      setError("");
    }

    setLoadingMore(false);
  }

  function getCustomerLocation() {
    if (!navigator.geolocation) {
      setLocationMessage("Your browser does not support GPS location.");
      return;
    }

    setLocationLoading(true);
    setLocationMessage("Finding your most accurate GPS location...");

    setCustomerLatitude(null);
    setCustomerLongitude(null);
    setGpsAccuracy(null);

    navigator.geolocation.getCurrentPosition(
      (position) => {
        const accuracy = position.coords.accuracy;

        console.log("Customer GPS:", {
          latitude: position.coords.latitude,
          longitude: position.coords.longitude,
          accuracy,
        });

        if (accuracy > 100) {
          setLocationMessage(
            `GPS accuracy is currently ${Math.round(accuracy)} metres. Please move to an open area and try again.`
          );
          setLocationLoading(false);
          return;
        }

        setCustomerLatitude(position.coords.latitude);
        setCustomerLongitude(position.coords.longitude);
        setGpsAccuracy(accuracy);

        setLocationMessage(
          `Location detected. Estimated GPS accuracy: ${Math.round(accuracy)} metres.`
        );

        setLocationLoading(false);
      },
      (error) => {
        console.error("GPS error:", error.message);

        if (error.code === error.PERMISSION_DENIED) {
          setLocationMessage(
            "Location permission denied. Allow location access in your browser settings."
          );
        } else if (error.code === error.TIMEOUT) {
          setLocationMessage("GPS request timed out. Please try again.");
        } else {
          setLocationMessage("Unable to detect your location. Please try again.");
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

  const filteredProfessionals = professionals
    .map((person) => {
      if (
        customerLatitude === null ||
        customerLongitude === null ||
        person.latitude == null ||
        person.longitude == null
      ) {
        return { ...person, distance: null as number | null };
      }

      const distance = calculateDistance(
        customerLatitude,
        customerLongitude,
        Number(person.latitude),
        Number(person.longitude)
      );

      return { ...person, distance };
    })
    .filter((person) => {
      if (person.distance === null) return false;

      if (
        person.service_radius_km == null ||
        person.distance > Number(person.service_radius_km)
      ) {
        return false;
      }

      const term = search.trim().toLowerCase();

      const matchesSearch =
        !term ||
        person.display_name?.toLowerCase().includes(term) ||
        person.professional_title?.toLowerCase().includes(term) ||
        person.category?.toLowerCase().includes(term) ||
        person.skills?.some((skill) => skill.toLowerCase().includes(term));

      const locationTerm = location.trim().toLowerCase();

      const matchesLocation =
        !locationTerm ||
        person.location?.toLowerCase().includes(locationTerm);

      return matchesSearch && matchesLocation;
    });

  return (
    <div className="find-professionals-page">
      <header className="find-professionals-header">
        <div className="find-professionals-container">
          <Link to="/" className="back-home-link">
            <ArrowLeft size={18} />
            Back to Home
          </Link>

          <h1>Find Professionals</h1>
          <p>Find skilled professionals available in your service area.</p>
        </div>
      </header>

      <main className="find-professionals-container">
        <div className="find-professionals-search">
          <div className="search-input-wrapper">
            <Search size={20} />
            <input
              type="text"
              placeholder="Search by skill or profession..."
              value={search}
              onChange={(e) => setSearch(e.target.value)}
            />
          </div>

          <div className="search-input-wrapper">
            <MapPin size={20} />
            <input
              type="text"
              placeholder="Enter location..."
              value={location}
              onChange={(e) => setLocation(e.target.value)}
            />
          </div>
        </div>

        <div
          style={{
            margin: "20px 0",
            padding: "20px",
            border: "1px solid #dce9e3",
            borderRadius: "12px",
            background: "#f8fcfa",
          }}
        >
          <h3 style={{ marginTop: 0 }}>
            <MapPin size={18} style={{ verticalAlign: "middle" }} /> Find
            Professionals Near You
          </h3>

          <p>
            Share your current location to find professionals who serve your
            area.
          </p>

          <button
            type="button"
            onClick={getCustomerLocation}
            disabled={locationLoading}
            style={{
              padding: "11px 18px",
              border: "none",
              borderRadius: "8px",
              background: "#16865d",
              color: "#fff",
              cursor: locationLoading ? "not-allowed" : "pointer",
              opacity: locationLoading ? 0.7 : 1,
            }}
          >
            {locationLoading ? "Getting Accurate Location..." : "Share My Location"}
          </button>

          {locationMessage && (
            <p style={{ marginBottom: 0, color: "#16865d" }}>
              {locationMessage}
            </p>
          )}

          {gpsAccuracy !== null && (
            <p style={{ marginBottom: 0, fontSize: "13px" }}>
              Estimated GPS error: ±{Math.round(gpsAccuracy)} metres
            </p>
          )}
        </div>

        {loading ? (
          <p className="results-message">Loading professionals...</p>
        ) : error && professionals.length === 0 ? (
          <div className="no-professionals">
            <h2>Unable to load professionals</h2>
            <p>{error}</p>
          </div>
        ) : customerLatitude === null || customerLongitude === null ? (
          <div className="no-professionals">
            <h2>Share your location first</h2>
            <p>
              We need your GPS location to find professionals within their
              service radius.
            </p>
          </div>
        ) : filteredProfessionals.length === 0 ? (
          <div className="no-professionals">
            <h2>No professionals found nearby</h2>
            <p>
              Try another skill or location, or load more professionals to
              check additional profiles.
            </p>
          </div>
        ) : (
          <>
            <p className="results-count">
              {filteredProfessionals.length} professionals found near you
            </p>

            <div className="find-professionals-grid">
              {filteredProfessionals.map((person) => (
                <Link
                  to={`/professional/${person.id}`}
                  className="professional-card-link"
                  key={person.id}
                >
                  <div className="professional-card">
                    <div className="professional-card-profile">
                      <div className="professional-card-photo">
                        {person.profile_photo_url ? (
                          <img
                            src={person.profile_photo_url}
                            alt={`${person.display_name}'s profile`}
                            loading="lazy"
                          />
                        ) : (
                          <User size={38} />
                        )}
                      </div>

                      <div className="professional-card-heading">
                        <h2>{person.display_name}</h2>
                        <p className="professional-title">
                          {person.professional_title}
                        </p>
                      </div>
                    </div>

                    <p className="professional-category">
                      {person.category}
                    </p>

                    <p>{person.experience_years} years experience</p>

                    <p className="professional-location">
                      <MapPin size={16} />
                      {person.location}
                    </p>

                    <p style={{ color: "#16865d", fontWeight: 600 }}>
                      {person.distance?.toFixed(2)} km away
                    </p>

                    <p>Service radius: {person.service_radius_km} km</p>

                    {person.skills && person.skills.length > 0 && (
                      <div className="professional-skills">
                        {person.skills.map((skill) => (
                          <span key={skill}>{skill}</span>
                        ))}
                      </div>
                    )}

                    <p className="professional-about">{person.about}</p>

                    <p className="professional-price">
                      Starting at ₹{person.starting_price}
                    </p>
                  </div>
                </Link>
              ))}
            </div>
          </>
        )}

        {!loading && hasMore && (
          <div style={{ textAlign: "center", margin: "30px 0" }}>
            <button
              type="button"
              onClick={loadMoreProfessionals}
              disabled={loadingMore}
              style={{
                padding: "12px 24px",
                border: "none",
                borderRadius: "8px",
                background: "#16865d",
                color: "#fff",
                cursor: loadingMore ? "not-allowed" : "pointer",
                opacity: loadingMore ? 0.7 : 1,
              }}
            >
              {loadingMore ? "Loading..." : "Load More Professionals"}
            </button>
          </div>
        )}

        {error && professionals.length > 0 && (
          <p className="results-message">{error}</p>
        )}
      </main>
    </div>
  );
}
