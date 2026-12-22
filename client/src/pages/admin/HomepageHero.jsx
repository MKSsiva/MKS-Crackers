import { useEffect, useState } from "react";

import {
  getAdminHomepageHero,
  updateHomepageHero,
} from "../../services/api";

const HomepageHero = () => {
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);

  const [error, setError] = useState("");
  const [success, setSuccess] = useState("");

  const [formData, setFormData] = useState({
    badge: "",
    title: "",
    subtitle: "",
    primary_button_text: "",
    primary_button_link: "",
    secondary_button_text: "",
    secondary_button_link: "",
    image: "",
    status: "active",
  });

  useEffect(() => {
    const loadHero = async () => {
      try {
        setLoading(true);
        setError("");

        const response =
          await getAdminHomepageHero();

        if (response.success && response.hero) {
          setFormData({
            badge: response.hero.badge || "",
            title: response.hero.title || "",
            subtitle:
              response.hero.subtitle || "",
            primary_button_text:
              response.hero.primary_button_text || "",
            primary_button_link:
              response.hero.primary_button_link || "",
            secondary_button_text:
              response.hero.secondary_button_text || "",
            secondary_button_link:
              response.hero.secondary_button_link || "",
            image: response.hero.image || "",
            status:
              response.hero.status || "active",
          });
        }
      } catch (error) {
        console.error(
          "Load homepage hero error:",
          error
        );

        setError(
          error.response?.data?.message ||
            "Failed to load homepage hero."
        );
      } finally {
        setLoading(false);
      }
    };

    loadHero();
  }, []);

  const handleChange = (event) => {
    const { name, value } = event.target;

    setFormData((previous) => ({
      ...previous,
      [name]: value,
    }));
  };

  const handleSubmit = async (event) => {
    event.preventDefault();

    setError("");
    setSuccess("");

    if (!formData.title) {
      setError("Hero title is required.");
      return;
    }

    try {
      setSaving(true);

      const response =
        await updateHomepageHero(formData);

      if (response.success) {
        setSuccess(
          "Homepage hero updated successfully."
        );
      } else {
        setError(
          response.message ||
            "Failed to update homepage hero."
        );
      }
    } catch (error) {
      console.error(
        "Update homepage hero error:",
        error
      );

      setError(
        error.response?.data?.message ||
          "Failed to update homepage hero."
      );
    } finally {
      setSaving(false);
    }
  };

  if (loading) {
    return (
      <div className="flex items-center justify-center py-20">
        <div className="text-center">
          <div className="mx-auto mb-4 h-8 w-8 animate-spin rounded-full border-4 border-gray-200 border-t-red-600"></div>

          <p className="text-sm text-gray-500">
            Loading homepage hero...
          </p>
        </div>
      </div>
    );
  }

  
return (
  <div className="admin-form-page space-y-6">
    <div>
      <p className="text-xs font-black uppercase tracking-[0.25em] text-orange-400">
        MKS Control Center / Homepage
      </p>
      <h1 className="admin-form-heading mt-2 text-3xl">
        Homepage Hero
      </h1>
      <p className="admin-form-description mt-2 text-sm">
        Manage the main hero section displayed on your customer homepage.
      </p>
    </div>

    {error && (
      <div className="admin-form-message admin-form-error">{error}</div>
    )}

    {success && (
      <div className="admin-form-message admin-form-success">{success}</div>
    )}

    <form
      onSubmit={handleSubmit}
      className="admin-form-card space-y-6 p-5 sm:p-7"
    >
      <div className="grid grid-cols-1 gap-5 md:grid-cols-2">
        {[
          { name: "badge", label: "Badge", placeholder: "MKS Crackers", wide: true },
          { name: "title", label: "Hero Title", placeholder: "Premium Quality Crackers", wide: true },
          { name: "subtitle", label: "Subtitle", placeholder: "Celebrate Every Moment With Joy", wide: true, textarea: true },
          { name: "primary_button_text", label: "Primary Button Text", placeholder: "Shop Now" },
          { name: "primary_button_link", label: "Primary Button Link", placeholder: "/products" },
          { name: "secondary_button_text", label: "Secondary Button Text", placeholder: "Explore Categories" },
          { name: "secondary_button_link", label: "Secondary Button Link", placeholder: "/products" },
          { name: "image", label: "Hero Image URL", placeholder: "Cloudinary image URL" },
        ].map((field) => (
          <div key={field.name} className={field.wide ? "md:col-span-2" : ""}>
            <label htmlFor={field.name} className="admin-form-label">
              {field.label}
            </label>

            {field.textarea ? (
              <textarea
                id={field.name}
                name={field.name}
                value={formData[field.name]}
                onChange={handleChange}
                rows={3}
                placeholder={field.placeholder}
                className="admin-form-textarea"
              />
            ) : (
              <input
                id={field.name}
                name={field.name}
                value={formData[field.name]}
                onChange={handleChange}
                placeholder={field.placeholder}
                className="admin-form-input"
              />
            )}
          </div>
        ))}

        <div>
          <label htmlFor="status" className="admin-form-label">
            Status
          </label>
          <select
            id="status"
            name="status"
            value={formData.status}
            onChange={handleChange}
            className="admin-form-select"
          >
            <option value="active">Active</option>
            <option value="inactive">Inactive</option>
          </select>
        </div>
      </div>

      <div className="admin-form-divider border-t pt-5">
        <button type="submit" disabled={saving} className="admin-form-button">
          {saving ? "Saving..." : "✦ Save Hero"}
        </button>
      </div>
    </form>
  </div>
);
};
export default HomepageHero;