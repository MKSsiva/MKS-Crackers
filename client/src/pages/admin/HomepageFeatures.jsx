
import { useEffect, useMemo, useState } from "react";
import {
  createHomepageFeature,
  deleteHomepageFeature,
  getAdminHomepageFeatures,
  updateHomepageFeature,
} from "../../services/api";

import "../../styles/admin-homepage-features-3d.css";

const initialFormData = {
  icon: "",
  title: "",
  description: "",
  sort_order: 0,
  status: "active",
};

const unwrapResponse = (response) => {
  const result = response?.data ?? response;
  return result?.data ?? result;
};

const HomepageFeatures = () => {
  const [features, setFeatures] = useState([]);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [deletingId, setDeletingId] = useState(null);
  const [error, setError] = useState("");
  const [success, setSuccess] = useState("");
  const [editingId, setEditingId] = useState(null);
  const [formData, setFormData] = useState(initialFormData);

  const loadFeatures = async () => {
    try {
      setLoading(true);
      setError("");

      const response = await getAdminHomepageFeatures();
      const result = unwrapResponse(response);

      if (result?.success) {
        setFeatures(
          Array.isArray(result.features) ? result.features : []
        );
      } else {
        setError(result?.message || "Unable to load homepage features.");
      }
    } catch (err) {
      console.error("Load homepage features error:", err);
      setError(
        err?.response?.data?.message ||
          "Unable to load homepage features. Please try again."
      );
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadFeatures();
  }, []);

  const sortedFeatures = useMemo(
    () =>
      [...features].sort(
        (a, b) =>
          Number(a.sort_order || 0) - Number(b.sort_order || 0)
      ),
    [features]
  );

  const activeCount = useMemo(
    () => features.filter((item) => item.status === "active").length,
    [features]
  );

  const inactiveCount = features.length - activeCount;

  const resetForm = () => {
    setFormData(initialFormData);
    setEditingId(null);
    setError("");
    setSuccess("");
  };

  const handleChange = (event) => {
    const { name, value } = event.target;

    setFormData((previous) => ({
      ...previous,
      [name]: name === "sort_order" ? Number(value) : value,
    }));
  };

  const handleSubmit = async (event) => {
    event.preventDefault();
    setError("");
    setSuccess("");

    if (!formData.icon.trim() || !formData.title.trim()) {
      setError("Please enter an icon and feature title.");
      return;
    }

    try {
      setSaving(true);

      const payload = {
        ...formData,
        icon: formData.icon.trim(),
        title: formData.title.trim(),
        description: formData.description.trim(),
        sort_order: Number(formData.sort_order) || 0,
      };

      const response = editingId
        ? await updateHomepageFeature(editingId, payload)
        : await createHomepageFeature(payload);

      const result = unwrapResponse(response);

      if (result?.success) {
        setSuccess(
          editingId
            ? "Homepage feature updated successfully."
            : "Homepage feature created successfully."
        );

        setFormData(initialFormData);
        setEditingId(null);
        await loadFeatures();
      } else {
        setError(result?.message || "Unable to save homepage feature.");
      }
    } catch (err) {
      console.error("Save homepage feature error:", err);
      setError(
        err?.response?.data?.message || "Unable to save homepage feature."
      );
    } finally {
      setSaving(false);
    }
  };

  const handleEdit = (feature) => {
    setEditingId(feature.id);

    setFormData({
      icon: feature.icon || "",
      title: feature.title || "",
      description: feature.description || "",
      sort_order: Number(feature.sort_order) || 0,
      status: feature.status || "active",
    });

    setError("");
    setSuccess("");

    window.scrollTo({ top: 0, behavior: "smooth" });
  };

  const handleDelete = async (id) => {
    const confirmed = window.confirm(
      "Are you sure you want to delete this homepage feature?"
    );

    if (!confirmed) return;

    try {
      setDeletingId(id);
      setError("");
      setSuccess("");

      const response = await deleteHomepageFeature(id);
      const result = unwrapResponse(response);

      if (result?.success) {
        setSuccess("Homepage feature deleted successfully.");

        if (editingId === id) {
          setFormData(initialFormData);
          setEditingId(null);
        }

        await loadFeatures();
      } else {
        setError(result?.message || "Unable to delete homepage feature.");
      }
    } catch (err) {
      console.error("Delete homepage feature error:", err);
      setError(
        err?.response?.data?.message || "Unable to delete homepage feature."
      );
    } finally {
      setDeletingId(null);
    }
  };

  return (
    <main id="admin-homepage-features-root" className="admin-features-page">
      {/* HERO */}
      <section className="admin-features-hero">
        <div className="admin-features-hero-content">
          <div className="admin-features-breadcrumb">
            <span className="admin-features-live-dot" />
            ADMIN CONTROL CENTER
            <span className="admin-features-breadcrumb-path">
              / Homepage / Features
            </span>
          </div>

          <h1 className="admin-features-title">
            Homepage Features<span>.</span>
          </h1>

          <p className="admin-features-subtitle">
            Manage the trust-building feature cards displayed on your
            MKS Crackers customer homepage.
          </p>

          <div className="admin-features-hero-footer">
            <span>✦ LIVE DATABASE MANAGEMENT</span>
            <span>MKS CRACKERS ADMIN PANEL</span>
          </div>
        </div>

        <div className="admin-features-orb admin-features-orb-one" />
        <div className="admin-features-orb admin-features-orb-two" />

        <button
          type="button"
          onClick={loadFeatures}
          disabled={loading}
          className="admin-features-refresh"
        >
          <span className={loading ? "admin-features-spin" : ""}>↻</span>
          {loading ? "Refreshing..." : "Refresh"}
        </button>
      </section>

      {/* STATISTICS */}
      <section className="admin-features-stats">
        <article className="admin-features-stat-card">
          <div className="admin-features-stat-icon">✦</div>
          <div>
            <p>Total Features</p>
            <strong>{features.length}</strong>
            <small>Stored in database</small>
          </div>
          <span className="admin-features-stat-number">01</span>
        </article>

        <article className="admin-features-stat-card">
          <div className="admin-features-stat-icon green">✓</div>
          <div>
            <p>Active Features</p>
            <strong className="green-text">{activeCount}</strong>
            <small>Enabled for customers</small>
          </div>
          <span className="admin-features-stat-number">02</span>
        </article>

        <article className="admin-features-stat-card">
          <div className="admin-features-stat-icon purple">◷</div>
          <div>
            <p>Inactive Features</p>
            <strong>{inactiveCount}</strong>
            <small>Currently disabled</small>
          </div>
          <span className="admin-features-stat-number">03</span>
        </article>
      </section>

      {/* MESSAGES */}
      {error && (
        <div className="admin-features-alert error" role="alert">
          <span>⚠</span>
          {error}
        </div>
      )}

      {success && (
        <div className="admin-features-alert success" role="status">
          <span>✓</span>
          {success}
        </div>
      )}

      {/* FEATURE FORM */}
      <section className="admin-features-panel">
        <div className="admin-features-panel-header">
          <div className="admin-features-panel-heading">
            <div className="admin-features-panel-icon">
              {editingId ? "✎" : "✦"}
            </div>
            <div>
              <span className="admin-features-overline">
                FEATURE CONFIGURATION
              </span>
              <h2>{editingId ? "Edit Feature" : "Create New Feature"}</h2>
              <p>Configure how this feature appears on your store.</p>
            </div>
          </div>

          {editingId && (
            <span className="admin-features-editing-tag">
              EDITING #{editingId}
            </span>
          )}
        </div>

        <form onSubmit={handleSubmit} className="admin-features-form">
          <div className="admin-features-form-grid">
            <div className="admin-features-field">
              <label htmlFor="icon">
                Feature Icon <span>*</span>
              </label>

              <div className="admin-features-icon-input">
                <input
                  id="icon"
                  name="icon"
                  type="text"
                  value={formData.icon}
                  onChange={handleChange}
                  placeholder="Example: 🚚"
                  maxLength={50}
                  required
                />
                <div className="admin-features-icon-preview">
                  {formData.icon || "✨"}
                </div>
              </div>

              <small>Enter an emoji or icon text.</small>
            </div>

            <div className="admin-features-field">
              <label htmlFor="title">
                Feature Title <span>*</span>
              </label>

              <input
                id="title"
                name="title"
                type="text"
                value={formData.title}
                onChange={handleChange}
                placeholder="Example: Fast Delivery"
                maxLength={100}
                required
              />
            </div>

            <div className="admin-features-field full-width">
              <label htmlFor="description">Feature Description</label>

              <textarea
                id="description"
                name="description"
                value={formData.description}
                onChange={handleChange}
                placeholder="Example: Quick and reliable delivery to your doorstep."
                rows={4}
                maxLength={255}
              />

              <small className="admin-features-character-count">
                {formData.description.length}/255 characters
              </small>
            </div>

            <div className="admin-features-field">
              <label htmlFor="sort_order">Display Sort Order</label>

              <input
                id="sort_order"
                name="sort_order"
                type="number"
                min="0"
                value={formData.sort_order}
                onChange={handleChange}
              />

              <small>Lower numbers appear first.</small>
            </div>

            <div className="admin-features-field">
              <label htmlFor="status">Feature Status</label>

              <select
                id="status"
                name="status"
                value={formData.status}
                onChange={handleChange}
              >
                <option value="active">Active</option>
                <option value="inactive">Inactive</option>
              </select>

              <small>Inactive features can be hidden from customers.</small>
            </div>
          </div>

          {/* LIVE PREVIEW */}
          <div className="admin-features-preview-area">
            <div className="admin-features-preview-heading">
              <div>
                <span className="admin-features-overline">
                  REAL-TIME VIEW
                </span>
                <h3>Live Feature Preview</h3>
              </div>

              <span className="admin-features-preview-live">
                <span className="admin-features-live-dot" />
                LIVE PREVIEW
              </span>
            </div>

            <article className="admin-features-preview-card">
              <div className="admin-features-preview-card-icon">
                {formData.icon || "✨"}
              </div>

              <div className="admin-features-preview-card-content">
                <h4>{formData.title || "Your Feature Title"}</h4>
                <p>
                  {formData.description ||
                    "Your feature description will appear here."}
                </p>
              </div>

              <span
                className={`admin-features-status ${
                  formData.status === "active" ? "active" : "inactive"
                }`}
              >
                {formData.status}
              </span>
            </article>
          </div>

          {/* FORM ACTIONS */}
          <div className="admin-features-form-actions">
            <button
              type="submit"
              disabled={saving}
              className="admin-features-primary-button"
            >
              {saving
                ? "⏳ Saving..."
                : editingId
                  ? "✓ Update Feature"
                  : "＋ Add Homepage Feature"}
            </button>

            <button
              type="button"
              onClick={resetForm}
              disabled={saving}
              className="admin-features-secondary-button"
            >
              {editingId ? "Cancel Editing" : "Reset Form"}
            </button>
          </div>
        </form>
      </section>

      {/* EXISTING FEATURES */}
      <section className="admin-features-panel admin-features-records-panel">
        <div className="admin-features-panel-header">
          <div>
            <span className="admin-features-overline">
              DATABASE RECORDS
            </span>
            <h2>Existing Homepage Features</h2>
            <p>Manage the feature cards saved in your database.</p>
          </div>

          <span className="admin-features-count">
            {features.length} TOTAL
          </span>
        </div>

        {loading ? (
          <div className="admin-features-loading-list">
            {[1, 2, 3].map((item) => (
              <div className="admin-features-skeleton" key={item} />
            ))}
            <p>Loading homepage features...</p>
          </div>
        ) : sortedFeatures.length === 0 ? (
          <div className="admin-features-empty">
            <div>🏠</div>
            <h3>No Homepage Features Found</h3>
            <p>Create your first feature using the form above.</p>
          </div>
        ) : (
          <div className="admin-features-record-list">
            {sortedFeatures.map((feature, index) => (
              <article
                key={feature.id}
                className="admin-features-record"
              >
                <div className="admin-features-record-main">
                  <div className="admin-features-record-icon">
                    {feature.icon || "✨"}
                  </div>

                  <div className="admin-features-record-info">
                    <div className="admin-features-record-title">
                      <h3>{feature.title}</h3>

                      <span
                        className={`admin-features-status ${
                          feature.status === "active"
                            ? "active"
                            : "inactive"
                        }`}
                      >
                        {feature.status}
                      </span>
                    </div>

                    <p>
                      {feature.description || "No description provided."}
                    </p>

                    <div className="admin-features-record-meta">
                      <span>ID: #{feature.id}</span>
                      <span>Sort: {feature.sort_order ?? 0}</span>
                      <span>Position: {index + 1}</span>
                    </div>
                  </div>
                </div>

                <div className="admin-features-record-actions">
                  <button
                    type="button"
                    onClick={() => handleEdit(feature)}
                    disabled={saving || deletingId === feature.id}
                    className="admin-features-edit-button"
                  >
                    ✎ Edit
                  </button>

                  <button
                    type="button"
                    onClick={() => handleDelete(feature.id)}
                    disabled={deletingId === feature.id}
                    className="admin-features-delete-button"
                  >
                    {deletingId === feature.id
                      ? "Deleting..."
                      : "⌫ Delete"}
                  </button>
                </div>
              </article>
            ))}
          </div>
        )}
      </section>

      {/* FOOTER NOTE */}
      <div className="admin-features-footer-note">
        <strong>✦ Homepage Display</strong>
        <p>
          Changes are saved through your existing homepage features API.
          Only active features should be displayed on the customer homepage.
        </p>
      </div>
    </main>
  );
};

export default HomepageFeatures;
