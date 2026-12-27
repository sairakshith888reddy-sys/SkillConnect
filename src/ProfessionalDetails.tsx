
import { useEffect, useState } from "react";
import { Link, useParams } from "react-router-dom";
import {
  ArrowLeft,
  MapPin,
  Briefcase,
  IndianRupee,
  Phone,
  MessageCircle,
  User,
} from "lucide-react";
import { supabase } from "./lib/supabase";
import "./ProfessionalDetails.css";

type Professional = {
  id: string;
  user_id: string;
  display_name: string;
  professional_title: string;
  category: string;
  experience_years: number;
  skills: string[];
  location: string;
  service_radius_km: number;
  about: string;
  starting_price: number;
  profile_photo_url: string | null;
  instagram_url: string | null;
  facebook_url: string | null;
  youtube_url: string | null;
  linkedin_url: string | null;
  x_url: string | null;
  has_physical_shop: boolean;
  shop_name: string | null;
  shop_address: string | null;
  shop_location_url: string | null;
};

type Contact = {
  phone: string;
  show_contact: boolean;
};

type PortfolioItem = {
  id: string;
  title: string;
  description: string | null;
  image_url: string;
};

export default function ProfessionalDetails() {
  const { id } = useParams();

  const [professional, setProfessional] =
    useState<Professional | null>(null);
  const [contact, setContact] = useState<Contact | null>(null);
  const [portfolio, setPortfolio] = useState<PortfolioItem[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  useEffect(() => {
    if (id) {
      loadProfessional();
    }
  }, [id]);

  async function loadProfessional() {
    setLoading(true);
    setError("");

    const { data, error: profileError } = await supabase
      .from("professional_profiles")
      .select("*")
      .eq("id", id)
      .single();

    if (profileError || !data) {
      setError("Professional profile not found.");
      setLoading(false);
      return;
    }

    setProfessional(data as Professional);

    const [contactResult, portfolioResult] = await Promise.all([
      supabase
        .from("professional_contacts")
        .select("phone, show_contact")
        .eq("user_id", data.user_id)
        .maybeSingle(),

      supabase
        .from("professional_portfolio")
        .select("id, title, description, image_url")
        .eq("user_id", data.user_id)
        .order("created_at", { ascending: false }),
    ]);

    setContact(contactResult.data as Contact | null);

    if (portfolioResult.error) {
      setError(portfolioResult.error.message);
    } else {
      setPortfolio(portfolioResult.data || []);
    }

    setLoading(false);
  }

  if (loading) {
    return (
      <div className="details-page">
        <p className="details-loading">
          Loading professional details...
        </p>
      </div>
    );
  }

  if (!professional) {
    return (
      <div className="details-page">
        <div className="details-error">
          <h2>{error || "Professional not found."}</h2>
          <Link
            to="/find-professionals"
            className="details-back-button"
          >
            <ArrowLeft size={18} />
            Back to Professionals
          </Link>
        </div>
      </div>
    );
  }

  const phone = contact?.show_contact ? contact.phone : "";

  const whatsappLink = phone
    ? `https://wa.me/${phone.replace(/\D/g, "")}?text=${encodeURIComponent(
        `Hello ${professional.display_name}, I found your profile on SkillConnect. I would like to know more about your services.`
      )}`
    : "";

  const socialLinks = [
    {
      name: "Instagram",
      url: professional.instagram_url,
    },
    {
      name: "Facebook",
      url: professional.facebook_url,
    },
    {
      name: "YouTube",
      url: professional.youtube_url,
    },
    {
      name: "LinkedIn",
      url: professional.linkedin_url,
    },
    {
      name: "X (Twitter)",
      url: professional.x_url,
    },
  ].filter((item) => Boolean(item.url?.trim()));

  return (
    <div className="details-page">
      <div className="details-container">
        <Link
          to="/find-professionals"
          className="details-back-link"
        >
          <ArrowLeft size={18} />
          Back to Professionals
        </Link>

        <div className="details-card">
          <div className="details-profile-header">
            <div className="details-profile-photo">
              {professional.profile_photo_url ? (
                <img
                  src={professional.profile_photo_url}
                  alt={professional.display_name}
                />
              ) : (
                <User size={55} />
              )}
            </div>

            <div className="details-profile-heading">
              <h1>{professional.display_name}</h1>
              <p className="details-title">
                {professional.professional_title}
              </p>
              <span className="details-category">
                {professional.category}
              </span>
            </div>
          </div>

          <div className="details-info-grid">
            <div className="details-info-item">
              <Briefcase size={20} />
              <div>
                <span>Experience</span>
                <strong>
                  {professional.experience_years} years
                </strong>
              </div>
            </div>

            <div className="details-info-item">
              <MapPin size={20} />
              <div>
                <span>Location</span>
                <strong>{professional.location}</strong>
              </div>
            </div>

            <div className="details-info-item">
              <IndianRupee size={20} />
              <div>
                <span>Starting Price</span>
                <strong>₹{professional.starting_price}</strong>
              </div>
            </div>

            <div className="details-info-item">
              <MapPin size={20} />
              <div>
                <span>Service Radius</span>
                <strong>
                  {professional.service_radius_km} KM
                </strong>
              </div>
            </div>
          </div>

          {/* Shop / Business Details */}
          {professional.has_physical_shop && (
            <section className="details-shop-section">
              <h2>Shop / Business Details</h2>

              {professional.shop_name && (
                <div className="details-shop-item">
                  <strong>Business Name</strong>
                  <p>{professional.shop_name}</p>
                </div>
              )}

              {professional.shop_address && (
                <div className="details-shop-item">
                  <strong>Shop Address</strong>
                  <p>{professional.shop_address}</p>
                </div>
              )}

              {professional.shop_location_url && (
                <a
                  href={professional.shop_location_url}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="details-shop-map-link"
                >
                  View Shop on Google Maps ↗
                </a>
              )}
            </section>
          )}

          <section className="details-section">
            <h2>About</h2>
            <p>
              {professional.about ||
                "No description has been added yet."}
            </p>
          </section>

          <section className="details-section">
            <h2>Skills and Services</h2>

            <div className="details-skills">
              {professional.skills?.length ? (
                professional.skills.map((skill, index) => (
                  <span
                    key={index}
                    className="details-skill"
                  >
                    {skill}
                  </span>
                ))
              ) : (
                <p>No skills added yet.</p>
              )}
            </div>
          </section>

          <section className="details-portfolio-section">
            <h2>Previous Work / Portfolio</h2>

            <p className="details-portfolio-subtitle">
              Have a look at some of the projects completed by this
              professional.
            </p>

            {portfolio.length > 0 ? (
              <div className="details-portfolio-grid">
                {portfolio.map((item) => (
                  <div
                    className="details-portfolio-card"
                    key={item.id}
                  >
                    <img
                      src={item.image_url}
                      alt={item.title}
                    />

                    <div className="details-portfolio-content">
                      <h3>{item.title}</h3>
                      {item.description && (
                        <p>{item.description}</p>
                      )}
                    </div>
                  </div>
                ))}
              </div>
            ) : (
              <p className="details-portfolio-empty">
                This professional hasn't uploaded any previous-work
                photos yet.
              </p>
            )}
          </section>

          {socialLinks.length > 0 && (
            <section className="details-social-section">
              <h2>Social Media Profiles</h2>

              <p>
                Connect with this professional on social media.
              </p>

              <div className="details-social-links">
                {socialLinks.map((item) => (
                  <a
                    key={item.name}
                    href={item.url!}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="details-social-link"
                  >
                    {item.name}
                    <span>↗</span>
                  </a>
                ))}
              </div>
            </section>
          )}

          <div className="details-contact-section">
            <h2>Contact Professional</h2>

            {phone ? (
              <div className="details-contact-buttons">
                <a
                  href={`tel:${phone}`}
                  className="details-call-button"
                >
                  <Phone size={18} />
                  Call
                </a>

                <a
                  href={whatsappLink}
                  target="_blank"
                  rel="noreferrer"
                  className="details-whatsapp-button"
                >
                  <MessageCircle size={18} />
                  WhatsApp
                </a>
              </div>
            ) : (
              <p className="details-contact-message">
                Contact details are not publicly available.
              </p>
            )}
          </div>
        </div>
      </div>
    </div>
  );
}
