
import { useEffect, useState } from "react";
import { Link } from "react-router-dom";
import {
  Search,
  MapPin,
  BriefcaseBusiness,
  IndianRupee,
} from "lucide-react";
import { supabase } from "./lib/supabase";
import "./Professionals.css";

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
};

export default function Professionals() {
  const [professionals, setProfessionals] = useState<Professional[]>([]);
  const [search, setSearch] = useState("");
  const [category, setCategory] = useState("All Categories");
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  useEffect(() => {
    async function fetchProfessionals() {
      try {
        const { data, error: fetchError } = await supabase
          .from("professional_profiles")
          .select("*")
          .order("created_at", { ascending: false });

        if (fetchError) throw fetchError;

        setProfessionals((data || []) as Professional[]);
      } catch (err) {
        console.error("Unable to fetch professionals:", err);
        setError(
          err instanceof Error
            ? err.message
            : "Unable to load professionals."
        );
      } finally {
        setLoading(false);
      }
    }

    fetchProfessionals();
  }, []);

  const categories = [
    "All Categories",
    ...Array.from(
      new Set(professionals.map((person) => person.category).filter(Boolean))
    ),
  ];

  const filteredProfessionals = professionals.filter((person) => {
    const searchText = search.toLowerCase();

    const matchesSearch =
      person.display_name?.toLowerCase().includes(searchText) ||
      person.professional_title?.toLowerCase().includes(searchText) ||
      person.location?.toLowerCase().includes(searchText) ||
      person.skills?.some((skill) =>
        skill.toLowerCase().includes(searchText)
      );

    const matchesCategory =
      category === "All Categories" || person.category === category;

    return matchesSearch && matchesCategory;
  });

  return (
    <div className="professionals-page">
      <header className="professionals-header">
        <Link to="/" className="professionals-logo">
          <span>S</span> SkillConnect
        </Link>

        <Link to="/" className="back-home">
          Back to Home
        </Link>
      </header>

      <main className="professionals-container">
        <section className="professionals-heading">
          <h1>Find the right professional for your needs</h1>
          <p>
            Discover skilled professionals and services near you.
          </p>
        </section>

        <section className="professional-search">
          <div className="search-box">
            <Search size={20} />
            <input
              type="text"
              placeholder="Search by name, profession, skill or location..."
              value={search}
              onChange={(e) => setSearch(e.target.value)}
            />
          </div>

          <select
            value={category}
            onChange={(e) => setCategory(e.target.value)}
          >
            {categories.map((item) => (
              <option key={item} value={item}>
                {item}
              </option>
            ))}
          </select>
        </section>

        <div className="professional-results-heading">
          <h2>Available Professionals</h2>
          <span>{filteredProfessionals.length} found</span>
        </div>

        {loading && (
          <p className="professional-message">
            Loading professionals...
          </p>
        )}

        {error && (
          <p className="professional-error">{error}</p>
        )}

        {!loading && !error && filteredProfessionals.length === 0 && (
          <div className="professional-empty">
            <BriefcaseBusiness size={35} />
            <h3>No professionals found</h3>
            <p>Try another search term or category.</p>
          </div>
        )}

        <section className="professional-cards">
          {filteredProfessionals.map((person) => (
            <article className="professional-card" key={person.id}>
              <div className="professional-card-top">
                <div className="professional-avatar">
                  {person.display_name?.charAt(0).toUpperCase() || "P"}
                </div>

                <div>
                  <h3>{person.display_name}</h3>
                  <p>{person.professional_title}</p>
                </div>
              </div>

              <span className="professional-category">
                {person.category}
              </span>

              <div className="professional-info">
                <p>
                  <MapPin size={16} />
                  {person.location}
                </p>

                <p>
                  <BriefcaseBusiness size={16} />
                  {person.experience_years === 0
                    ? "Fresher"
                    : `${person.experience_years}+ years experience`}
                </p>

                <p>
                  <IndianRupee size={16} />
                  Starting at ₹{person.starting_price}
                </p>
              </div>

              <div className="professional-skills">
                {person.skills?.map((skill) => (
                  <span key={skill}>{skill}</span>
                ))}
              </div>

              <p className="professional-about">
                {person.about}
              </p>

              <button
                className="professional-view-button"
                onClick={() =>
                  alert("Professional details page coming next!")
                }
              >
                View Profile
              </button>
            </article>
          ))}
        </section>
      </main>
    </div>
  );
}
