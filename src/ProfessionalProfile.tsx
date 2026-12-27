
import { useEffect, useState } from "react";
import type { ChangeEvent, FormEvent } from "react";
import { useNavigate, Link } from "react-router-dom";
import {
  BriefcaseBusiness,
  MapPin,
  Camera,
  User,
  ImagePlus,
  Trash2,
} from "lucide-react";
import { supabase } from "./lib/supabase";
import "./ProfessionalProfile.css";

type PortfolioItem = {
  id: string;
  title: string;
  description: string | null;
  image_url: string;
};

export default function ProfessionalProfile() {
  const navigate = useNavigate();

  const [loading, setLoading] = useState(false);
  const [initialLoading, setInitialLoading] = useState(true);
  const [message, setMessage] = useState("");
  const [error, setError] = useState("");

  const [latitude, setLatitude] = useState<number | null>(null);
  const [longitude, setLongitude] = useState<number | null>(null);
  const [locationLoading, setLocationLoading] = useState(false);
  const [locationMessage, setLocationMessage] = useState("");

  const [form, setForm] = useState({
    fullName: "",
    title: "",
    category: "",
    skills: "",
    experience: "",
    location: "",
    radius: "10",
    description: "",
    charges: "",
    phone: "",
    instagramUrl: "",
    facebookUrl: "",
    youtubeUrl: "",
    linkedinUrl: "",
    xUrl: "",
    hasPhysicalShop: false,
    shopName: "",
    shopAddress: "",
    shopLocationUrl: "",
  });

  const [profilePhoto, setProfilePhoto] = useState("");
  const [selectedPhoto, setSelectedPhoto] = useState<File | null>(null);
  const [photoPreview, setPhotoPreview] = useState("");

  const [portfolio, setPortfolio] = useState<PortfolioItem[]>([]);
  const [portfolioTitle, setPortfolioTitle] = useState("");
  const [portfolioDescription, setPortfolioDescription] = useState("");
  const [portfolioPhoto, setPortfolioPhoto] = useState<File | null>(null);
  const [portfolioPreview, setPortfolioPreview] = useState("");
  const [portfolioLoading, setPortfolioLoading] = useState(false);

  useEffect(() => {
    loadProfile();
  }, []);

  async function loadProfile() {
    setInitialLoading(true);
    setError("");

    const {
      data: { user },
      error: userError,
    } = await supabase.auth.getUser();

    if (userError || !user) {
      navigate("/login");
      return;
    }

    const { data: profile, error: profileError } = await supabase
      .from("professional_profiles")
      .select("*")
      .eq("user_id", user.id)
      .maybeSingle();

    if (profileError) {
      setError(profileError.message);
    }

    if (profile) {
      setForm({
        fullName: profile.display_name || "",
        title: profile.professional_title || "",
        category: profile.category || "",
        skills: Array.isArray(profile.skills)
          ? profile.skills.join(", ")
          : "",
        experience: profile.experience_years?.toString() || "",
        location: profile.location || "",
        radius: profile.service_radius_km?.toString() || "10",
        description: profile.about || "",
        charges: profile.starting_price?.toString() || "",
        phone: "",
        instagramUrl: profile.instagram_url || "",
        facebookUrl: profile.facebook_url || "",
        youtubeUrl: profile.youtube_url || "",
        linkedinUrl: profile.linkedin_url || "",
        xUrl: profile.x_url || "",
        hasPhysicalShop: profile.has_physical_shop || false,
        shopName: profile.shop_name || "",
        shopAddress: profile.shop_address || "",
        shopLocationUrl: profile.shop_location_url || "",
      });

      setProfilePhoto(profile.profile_photo_url || "");
      setPhotoPreview(profile.profile_photo_url || "");

      setLatitude(profile.latitude ?? null);
      setLongitude(profile.longitude ?? null);

      if (profile.latitude != null && profile.longitude != null) {
        setLocationMessage("Your GPS location is saved.");
      }
    }

    const { data: contact } = await supabase
      .from("professional_contacts")
      .select("phone")
      .eq("user_id", user.id)
      .maybeSingle();

    if (contact) {
      setForm((previous) => ({
        ...previous,
        phone: contact.phone || "",
      }));
    }

    await loadPortfolio(user.id);
    setInitialLoading(false);
  }

  async function loadPortfolio(userId: string) {
    const { data, error } = await supabase
      .from("professional_portfolio")
      .select("id, title, description, image_url")
      .eq("user_id", userId)
      .order("created_at", { ascending: false });

    if (error) {
      setError(error.message);
      return;
    }

    setPortfolio(data || []);
  }

  function handleChange(
    event: ChangeEvent<HTMLInputElement | HTMLTextAreaElement>
  ) {
    const { name, value } = event.target;

    setForm((previous) => ({
      ...previous,
      [name]: value,
    }));
  }

  function handleShopToggle(event: ChangeEvent<HTMLInputElement>) {
    setForm((previous) => ({
      ...previous,
      hasPhysicalShop: event.target.checked,
    }));
  }

  function getCurrentLocation() {
    setLocationMessage("");
    setError("");

    if (!navigator.geolocation) {
      setLocationMessage(
        "Your browser does not support location access."
      );
      return;
    }

    setLocationLoading(true);

    navigator.geolocation.getCurrentPosition(
      (position) => {
        const newLatitude = position.coords.latitude;
        const newLongitude = position.coords.longitude;

        setLatitude(newLatitude);
        setLongitude(newLongitude);

        setLocationMessage(
          "Location captured successfully! Save your profile to store it."
        );

        setLocationLoading(false);
      },
      (locationError) => {
        let errorMessage = "Unable to get your location.";

        if (locationError.code === 1) {
          errorMessage =
            "Location permission denied. Please allow location access in your browser.";
        } else if (locationError.code === 2) {
          errorMessage =
            "Your current location is unavailable. Please try again.";
        } else if (locationError.code === 3) {
          errorMessage =
            "Location request timed out. Please try again.";
        }

        setLocationMessage(errorMessage);
        setLocationLoading(false);
      },
      {
        enableHighAccuracy: true,
        timeout: 15000,
        maximumAge: 0,
      }
    );
  }

  function handlePhotoChange(event: ChangeEvent<HTMLInputElement>) {
    const file = event.target.files?.[0];

    if (!file) return;

    const allowedTypes = ["image/jpeg", "image/png", "image/webp"];

    if (!allowedTypes.includes(file.type)) {
      setError("Please select a JPG, PNG, or WEBP image.");
      event.target.value = "";
      return;
    }

    if (file.size > 5 * 1024 * 1024) {
      setError("Image size must be less than 5 MB.");
      event.target.value = "";
      return;
    }

    setError("");
    setSelectedPhoto(file);
    setPhotoPreview(URL.createObjectURL(file));
  }

  function handlePortfolioPhotoChange(
    event: ChangeEvent<HTMLInputElement>
  ) {
    const file = event.target.files?.[0];

    if (!file) return;

    const allowedTypes = ["image/jpeg", "image/png", "image/webp"];

    if (!allowedTypes.includes(file.type)) {
      setError("Portfolio image must be JPG, PNG, or WEBP.");
      event.target.value = "";
      return;
    }

    if (file.size > 5 * 1024 * 1024) {
      setError("Portfolio image must be less than 5 MB.");
      event.target.value = "";
      return;
    }

    setError("");
    setPortfolioPhoto(file);
    setPortfolioPreview(URL.createObjectURL(file));
  }

  async function uploadProfilePhoto(userId: string) {
    if (!selectedPhoto) return profilePhoto;

    const fileExtension =
      selectedPhoto.name.split(".").pop()?.toLowerCase() || "jpg";

    const filePath = `${userId}/profile/${crypto.randomUUID()}.${fileExtension}`;

    const { error: uploadError } = await supabase.storage
      .from("professional-media")
      .upload(filePath, selectedPhoto, {
        cacheControl: "3600",
        upsert: false,
      });

    if (uploadError) throw uploadError;

    const { data } = supabase.storage
      .from("professional-media")
      .getPublicUrl(filePath);

    return data.publicUrl;
  }

  async function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();

    setLoading(true);
    setError("");
    setMessage("");

    try {
      const {
        data: { user },
        error: userError,
      } = await supabase.auth.getUser();

      if (userError || !user) {
        throw new Error("Please log in again.");
      }

      if (
        form.hasPhysicalShop &&
        (!form.shopName.trim() || !form.shopAddress.trim())
      ) {
        throw new Error("Please enter your shop name and address.");
      }

      const photoUrl = await uploadProfilePhoto(user.id);

      const skillsArray = form.skills
        .split(",")
        .map((skill) => skill.trim())
        .filter(Boolean);

      const { error: profileError } = await supabase
        .from("professional_profiles")
        .upsert(
          {
            user_id: user.id,
            display_name: form.fullName.trim(),
            professional_title: form.title.trim(),
            category: form.category.trim(),
            skills: skillsArray,
            experience_years: Number(form.experience) || 0,
            location: form.location.trim(),
            service_radius_km: Number(form.radius) || 10,
            latitude: latitude,
            longitude: longitude,
            about: form.description.trim(),
            starting_price: Number(form.charges) || 0,
            profile_photo_url: photoUrl,
            instagram_url: form.instagramUrl.trim(),
            facebook_url: form.facebookUrl.trim(),
            youtube_url: form.youtubeUrl.trim(),
            linkedin_url: form.linkedinUrl.trim(),
            x_url: form.xUrl.trim(),
            has_physical_shop: form.hasPhysicalShop,
            shop_name: form.hasPhysicalShop ? form.shopName.trim() : null,
            shop_address: form.hasPhysicalShop ? form.shopAddress.trim() : null,
            shop_location_url: form.hasPhysicalShop
              ? form.shopLocationUrl.trim()
              : null,
            updated_at: new Date().toISOString(),
          },
          { onConflict: "user_id" }
        );

      if (profileError) throw profileError;

      const { error: contactError } = await supabase
        .from("professional_contacts")
        .upsert(
          {
            user_id: user.id,
            phone: form.phone.trim(),
          },
          { onConflict: "user_id" }
        );

      if (contactError) throw contactError;

      setProfilePhoto(photoUrl);
      setSelectedPhoto(null);
      setMessage("Profile saved successfully!");
      navigate("/professional-dashboard");
    } catch (err) {
      setError(
        err instanceof Error ? err.message : "Something went wrong."
      );
    } finally {
      setLoading(false);
    }
  }

  async function handlePortfolioSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();

    if (!portfolioPhoto) {
      setError("Please select a portfolio photo.");
      return;
    }

    if (!portfolioTitle.trim()) {
      setError("Please enter a project title.");
      return;
    }

    setPortfolioLoading(true);
    setError("");
    setMessage("");

    try {
      const {
        data: { user },
        error: userError,
      } = await supabase.auth.getUser();

      if (userError || !user) {
        throw new Error("Please log in again.");
      }

      const extension =
        portfolioPhoto.name.split(".").pop()?.toLowerCase() || "jpg";

      const filePath = `${user.id}/portfolio/${crypto.randomUUID()}.${extension}`;

      const { error: uploadError } = await supabase.storage
        .from("professional-media")
        .upload(filePath, portfolioPhoto, {
          cacheControl: "3600",
          upsert: false,
        });

      if (uploadError) throw uploadError;

      const { data: publicData } = supabase.storage
        .from("professional-media")
        .getPublicUrl(filePath);

      const { error: insertError } = await supabase
        .from("professional_portfolio")
        .insert({
          user_id: user.id,
          title: portfolioTitle.trim(),
          description: portfolioDescription.trim(),
          image_url: publicData.publicUrl,
        });

      if (insertError) throw insertError;

      await loadPortfolio(user.id);

      setPortfolioTitle("");
      setPortfolioDescription("");
      setPortfolioPhoto(null);
      setPortfolioPreview("");
      setMessage("Portfolio photo uploaded successfully!");
    } catch (err) {
      setError(
        err instanceof Error ? err.message : "Portfolio upload failed."
      );
    } finally {
      setPortfolioLoading(false);
    }
  }

  async function deletePortfolioItem(item: PortfolioItem) {
    const confirmed = window.confirm(
      "Are you sure you want to delete this portfolio photo?"
    );

    if (!confirmed) return;

    const { error: deleteError } = await supabase
      .from("professional_portfolio")
      .delete()
      .eq("id", item.id);

    if (deleteError) {
      setError(deleteError.message);
      return;
    }

    setPortfolio((previous) =>
      previous.filter((photo) => photo.id !== item.id)
    );

    setMessage("Portfolio photo deleted.");
  }

  if (initialLoading) {
    return <div className="profile-page">Loading your profile...</div>;
  }

  return (
    <div className="profile-page">
      <div className="profile-container">
        <div className="profile-header">
          <h1>Professional Profile</h1>
          <p>Build your profile so customers can discover your services.</p>
        </div>

        <form className="profile-form" onSubmit={handleSubmit}>
          <section className="form-section">
            <h2>Basic Information</h2>

            <div className="form-grid">
              <div className="form-group">
                <label>Full Name</label>
                <input name="fullName" value={form.fullName} onChange={handleChange} required />
              </div>

              <div className="form-group">
                <label>Professional Title</label>
                <input name="title" value={form.title} onChange={handleChange} placeholder="Example: Electrician" required />
              </div>

              <div className="form-group">
                <label>Category</label>
                <input name="category" value={form.category} onChange={handleChange} placeholder="Example: Home Services" required />
              </div>

              <div className="form-group">
                <label>Years of Experience</label>
                <input type="number" min="0" name="experience" value={form.experience} onChange={handleChange} />
              </div>
            </div>
          </section>

          <section className="profile-photo-section">
            <h2>Profile Picture</h2>
            <p>Add a clear photo so customers can recognize you.</p>

            <div className="profile-photo-content">
              <div className="profile-photo-preview">
                {photoPreview ? (
                  <img src={photoPreview} alt="Profile preview" />
                ) : (
                  <User size={42} />
                )}
              </div>

              <div className="profile-photo-controls">
                <label htmlFor="profile-photo-upload" className="profile-photo-upload-button">
                  <Camera size={18} />
                  Upload Profile Picture
                </label>

                <input
                  id="profile-photo-upload"
                  className="profile-photo-input"
                  type="file"
                  accept="image/jpeg,image/png,image/webp"
                  onChange={handlePhotoChange}
                />

                <p className="profile-photo-help">JPG, PNG or WEBP. Maximum size: 5 MB.</p>
              </div>
            </div>
          </section>

          <section className="form-section">
            <h2>Skills and Services</h2>

            <div className="form-group">
              <label>Skills</label>
              <input name="skills" value={form.skills} onChange={handleChange} placeholder="Wiring, Repairs, Installation" />
              <small>Separate multiple skills with commas.</small>
            </div>

            <div className="form-group">
              <label>About Your Work</label>
              <textarea name="description" value={form.description} onChange={handleChange} rows={4} />
            </div>
          </section>

          <section className="form-section">
            <h2>Location and Pricing</h2>

            <div className="form-grid">
              <div className="form-group">
                <label><MapPin size={16} /> Location</label>
                <input name="location" value={form.location} onChange={handleChange} required />
              </div>

              <div className="form-group">
                <label>Service Radius (KM)</label>
                <input type="number" min="1" name="radius" value={form.radius} onChange={handleChange} />
              </div>

              <div className="form-group">
                <label>Starting Price (₹)</label>
                <input type="number" min="0" name="charges" value={form.charges} onChange={handleChange} />
              </div>

              <div className="form-group">
                <label>Phone Number</label>
                <input type="tel" name="phone" value={form.phone} onChange={handleChange} />
                <small>Phone OTP verification will be added separately.</small>
              </div>
            </div>

            <div className="gps-location-box">
              <h3><MapPin size={19} /> Service Base GPS Location</h3>
              <p>
                Share your current location so customers nearby can discover
                your services based on your service radius.
              </p>

              <button
                type="button"
                className="save-profile-button"
                onClick={getCurrentLocation}
                disabled={locationLoading}
              >
                <MapPin size={17} />
                {locationLoading ? "Getting Location..." : "Get My Current Location"}
              </button>

              {latitude !== null && longitude !== null && (
                <p className="gps-coordinates">
                  Latitude: {latitude.toFixed(6)}<br />
                  Longitude: {longitude.toFixed(6)}
                </p>
              )}

              {locationMessage && (
                <p className="gps-location-message">
                  {locationMessage}
                </p>
              )}
            </div>
          </section>

          <section className="form-section shop-form-section">
            <h2>Shop / Business Details</h2>
            <p>Do you operate from a physical shop or business location?</p>

            <label className="shop-checkbox-label">
              <input
                type="checkbox"
                checked={form.hasPhysicalShop}
                onChange={handleShopToggle}
              />
              Yes, I have a physical shop / business.
            </label>

            {form.hasPhysicalShop && (
              <div className="shop-fields">
                <div className="form-group">
                  <label>Shop / Business Name</label>
                  <input
                    name="shopName"
                    value={form.shopName}
                    onChange={handleChange}
                    placeholder="Example: Sri Sai Electrical Works"
                    required
                  />
                </div>

                <div className="form-group">
                  <label>Complete Shop Address</label>
                  <textarea
                    name="shopAddress"
                    value={form.shopAddress}
                    onChange={handleChange}
                    placeholder="Enter shop number, street, area, city, district and PIN code"
                    rows={4}
                    required
                  />
                </div>

                <div className="form-group">
                  <label>Google Maps Location Link (Optional)</label>
                  <input
                    type="url"
                    name="shopLocationUrl"
                    value={form.shopLocationUrl}
                    onChange={handleChange}
                    placeholder="https://maps.google.com/..."
                  />
                  <small>
                    Open your shop in Google Maps, select Share, and paste the link here.
                  </small>
                </div>
              </div>
            )}
          </section>

          <section className="form-section">
            <h2>Social Media Profiles</h2>
            <p>Add your social media profile links. Customers will be able to open these profiles.</p>

            <div className="form-grid">
              <div className="form-group">
                <label>Instagram</label>
                <input type="url" name="instagramUrl" value={form.instagramUrl} onChange={handleChange} placeholder="https://instagram.com/yourprofile" />
              </div>

              <div className="form-group">
                <label>Facebook</label>
                <input type="url" name="facebookUrl" value={form.facebookUrl} onChange={handleChange} placeholder="https://facebook.com/yourprofile" />
              </div>

              <div className="form-group">
                <label>YouTube</label>
                <input type="url" name="youtubeUrl" value={form.youtubeUrl} onChange={handleChange} placeholder="https://youtube.com/@yourchannel" />
              </div>

              <div className="form-group">
                <label>LinkedIn</label>
                <input type="url" name="linkedinUrl" value={form.linkedinUrl} onChange={handleChange} placeholder="https://linkedin.com/in/yourprofile" />
              </div>

              <div className="form-group">
                <label>X (Twitter)</label>
                <input type="url" name="xUrl" value={form.xUrl} onChange={handleChange} placeholder="https://x.com/yourprofile" />
              </div>
            </div>

            <small>Enter the complete profile URL, including https://. Leave blank if you don't use a platform.</small>
          </section>

          {error && <p className="form-error">{error}</p>}
          {message && <p className="form-success">{message}</p>}

          <div className="form-actions">
            <Link to="/professional-dashboard" className="cancel-button">Cancel</Link>
            <button type="submit" className="save-profile-button" disabled={loading}>
              {loading ? "Saving..." : "Save Profile"}
            </button>
          </div>
        </form>

        <section className="portfolio-section">
          <div className="portfolio-heading">
            <h2><BriefcaseBusiness size={22} /> Previous Work / Portfolio</h2>
            <p>Upload photos of projects you have completed.</p>
          </div>

          <form className="portfolio-upload-form" onSubmit={handlePortfolioSubmit}>
            <div className="form-group">
              <label>Project Title</label>
              <input
                value={portfolioTitle}
                onChange={(event) => setPortfolioTitle(event.target.value)}
                placeholder="Example: Home Electrical Installation"
                required
              />
            </div>

            <div className="form-group">
              <label>Project Description</label>
              <textarea
                value={portfolioDescription}
                onChange={(event) => setPortfolioDescription(event.target.value)}
                placeholder="Describe the work you completed..."
                rows={3}
              />
            </div>

            <div className="portfolio-image-preview">
              {portfolioPreview ? (
                <img src={portfolioPreview} alt="Portfolio preview" />
              ) : (
                <ImagePlus size={42} />
              )}
            </div>

            <label htmlFor="portfolio-photo-upload" className="portfolio-upload-button">
              <Camera size={18} />
              Choose Project Photo
            </label>

            <input
              id="portfolio-photo-upload"
              type="file"
              accept="image/jpeg,image/png,image/webp"
              className="portfolio-file-input"
              onChange={handlePortfolioPhotoChange}
            />

            <p className="profile-photo-help">JPG, PNG or WEBP. Maximum size: 5 MB.</p>

            <button type="submit" className="save-profile-button" disabled={portfolioLoading}>
              {portfolioLoading ? "Uploading..." : "Upload Portfolio Photo"}
            </button>
          </form>

          <div className="portfolio-grid">
            {portfolio.map((item) => (
              <div className="portfolio-card" key={item.id}>
                <img src={item.image_url} alt={item.title} />
                <div className="portfolio-card-content">
                  <h3>{item.title}</h3>
                  <p>{item.description}</p>
                  <button
                    type="button"
                    onClick={() => deletePortfolioItem(item)}
                    className="portfolio-delete-button"
                  >
                    <Trash2 size={16} /> Delete
                  </button>
                </div>
              </div>
            ))}
          </div>

          {portfolio.length === 0 && (
            <p className="portfolio-empty">You haven't uploaded any project photos yet.</p>
          )}
        </section>
      </div>
    </div>
  );
}
