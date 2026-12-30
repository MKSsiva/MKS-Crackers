import { useEffect, useState } from "react";
import api from "../../services/api";
import {
  getCategories,
  createCategory,
  updateCategory,
  deleteCategory,
} from "../../services/api";

const emptyForm = {
  name: "",
  slug: "",
  description: "",
  image: "",
  status: "active",
  sort_order: 0,
};

const Categories = () => {
  const [categories, setCategories] = useState([]);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [deletingId, setDeletingId] = useState(null);
  const [error, setError] = useState("");
  const [success, setSuccess] = useState("");
  const [showForm, setShowForm] = useState(false);
  const [editingId, setEditingId] = useState(null);
  const [form, setForm] = useState(emptyForm);
  const [imageFile, setImageFile] = useState(null);
const [imagePreview, setImagePreview] = useState("");

  const loadCategories = async () => {
    try {
      setLoading(true);
      setError("");

      const response = await getCategories();
      const data = response?.data ?? response;

      if (data?.success && Array.isArray(data.categories)) {
        setCategories(data.categories);
      } else {
        setCategories([]);
        setError(data?.message || "Failed to load categories.");
      }
    } catch (err) {
      console.error("Failed to load categories:", err);
      setCategories([]);
      setError(
        err.response?.data?.message || "Failed to load categories."
      );
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadCategories();
  }, []);

  const clearSelectedImage = () => {
  if (imagePreview?.startsWith("blob:")) {
    URL.revokeObjectURL(imagePreview);
  }

  setImageFile(null);
  setImagePreview("");
};

  const handleChange = (event) => {
    const { name, value } = event.target;
    setForm((previous) => ({ ...previous, [name]: value }));
  };

  const generateSlug = (value) =>
    value
      .toLowerCase()
      .trim()
      .replace(/[^a-z0-9]+/g, "-")
      .replace(/^-+|-+$/g, "");

  const handleNameChange = (event) => {
    const value = event.target.value;
    setForm((previous) => ({
      ...previous,
      name: value,
      slug: editingId !== null ? previous.slug : generateSlug(value),
    }));
  };

  const openCreateForm = () => {
    setEditingId(null);
    setForm(emptyForm);
    setError("");
    setSuccess("");
    setShowForm(true);
    clearSelectedImage();
  };

  const openEditForm = (category) => {
    setEditingId(category.id);
    setForm({
      name: category.name || "",
      slug: category.slug || "",
      description: category.description || "",
      image: category.image || "",
      status: category.status || "active",
      sort_order: category.sort_order ?? 0,
    });
    clearSelectedImage();
setImagePreview(category.image || "");
    setError("");
    setSuccess("");
    setShowForm(true);
    window.scrollTo({ top: 0, behavior: "smooth" });
  };

  const closeForm = () => {
    if (saving) return;
    setShowForm(false);
    setEditingId(null);
    setForm(emptyForm);
    clearSelectedImage();
  };

 const handleSubmit = async (event) => {
  event.preventDefault();

  if (!form.name.trim() || !form.slug.trim()) {
    setError("Category name and slug are required.");
    return;
  }

  try {
    setSaving(true);
    setError("");
    setSuccess("");

    const payload = new FormData();

    payload.append("name", form.name.trim());
    payload.append("slug", form.slug.trim());
    payload.append("description", form.description.trim());
    payload.append("status", form.status);
    payload.append("sort_order", String(Number(form.sort_order) || 0));

    if (imageFile) {
      payload.append("image", imageFile);
    }

    const response =
      editingId !== null
        ? await api.put(`/categories/${editingId}`, payload)
        : await api.post("/categories", payload);

    const data = response?.data ?? response;

    if (!data?.success) {
      throw new Error(data?.message || "Failed to save category.");
    }

    setSuccess(
      editingId !== null
        ? "Category updated successfully."
        : "Category created successfully."
    );

    clearSelectedImage();
    setShowForm(false);
    setEditingId(null);
    setForm(emptyForm);

    await loadCategories();
  } catch (err) {
    console.error("Save category error:", err);

    setError(
      err.response?.data?.message ||
        err.message ||
        "Failed to save category."
    );
  } finally {
    setSaving(false);
  }
};

  const handleDelete = async (id) => {
    if (!window.confirm("Are you sure you want to delete this category?")) {
      return;
    }

    try {
      setDeletingId(id);
      setError("");
      setSuccess("");

      const response = await deleteCategory(id);
      const data = response?.data ?? response;

      if (!data?.success) {
        setError(data?.message || "Failed to delete category.");
        return;
      }

      setSuccess("Category deleted successfully.");
      await loadCategories();
    } catch (err) {
      console.error("Delete category error:", err);
      setError(
        err.response?.data?.message || "Failed to delete category."
      );
    } finally {
      setDeletingId(null);
    }
  };

  const fieldClass =
    "admin-3d-input w-full min-w-0 rounded-xl px-4 py-3 text-sm text-white outline-none placeholder:text-gray-500";

  return (
    <div className="min-w-0 space-y-5 sm:space-y-6">
      <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
        <div className="min-w-0">
          <p className="text-xs font-bold uppercase tracking-[0.2em] text-orange-400">
            Store Management
          </p>
          <h1 className="mt-1 text-2xl font-black text-white sm:text-3xl">
            Categories
          </h1>
          <p className="mt-2 text-sm text-gray-400">
            Manage product categories displayed on your MKS Crackers website.
          </p>
        </div>

        <button
          type="button"
          onClick={openCreateForm}
          className="admin-3d-button w-full rounded-xl px-5 py-3 text-sm font-bold text-white sm:w-auto"
        >
          + Add Category
        </button>
      </div>

      {success && (
        <div className="rounded-xl border border-green-500/30 bg-green-500/10 px-4 py-3 text-sm font-semibold text-green-300">
          {success}
        </div>
      )}

      {error && (
        <div className="break-words rounded-xl border border-red-500/30 bg-red-500/10 px-4 py-3 text-sm font-semibold text-red-300">
          {error}
        </div>
      )}

      {showForm && (
        <section className="admin-3d-card min-w-0 rounded-2xl p-4 sm:p-6">
          <div className="mb-5 flex items-start justify-between gap-3">
            <div className="min-w-0">
              <h2 className="text-lg font-black text-white sm:text-xl">
                {editingId !== null ? "Edit Category" : "Add Category"}
              </h2>
              <p className="mt-1 text-sm text-gray-400">
                {editingId !== null
                  ? "Update category information."
                  : "Create a new product category."}
              </p>
            </div>

            <button
              type="button"
              onClick={closeForm}
              disabled={saving}
              className="shrink-0 rounded-lg border border-white/10 px-3 py-2 text-sm font-semibold text-gray-300 transition hover:bg-white/10 disabled:opacity-50"
            >
              Cancel
            </button>
          </div>

          <form onSubmit={handleSubmit} className="grid min-w-0 grid-cols-1 gap-4 sm:grid-cols-2">
            <div className="min-w-0">
              <label className="mb-2 block text-sm font-bold text-gray-300">
                Category Name *
              </label>
              <input
                type="text"
                name="name"
                value={form.name}
                onChange={handleNameChange}
                placeholder="Example: Sparklers"
                className={fieldClass}
                required
              />
            </div>

            <div className="min-w-0">
              <label className="mb-2 block text-sm font-bold text-gray-300">
                Slug *
              </label>
              <input
                type="text"
                name="slug"
                value={form.slug}
                onChange={handleChange}
                placeholder="example: sparklers"
                className={fieldClass}
                required
              />
            </div>

            <div className="min-w-0 sm:col-span-2">
              <label className="mb-2 block text-sm font-bold text-gray-300">
                Description
              </label>
              <textarea
                name="description"
                value={form.description}
                onChange={handleChange}
                rows={4}
                placeholder="Describe this category..."
                className={fieldClass}
              />
            </div>

            <div className="min-w-0 sm:col-span-2">
  <label className="mb-2 block text-sm font-bold text-gray-300">
    Category Image
  </label>

  <div className="rounded-2xl border border-dashed border-orange-400/30 bg-white/[0.03] p-4 transition duration-300 hover:border-orange-400/70 hover:bg-orange-500/[0.04]">
    <input
      type="file"
      accept="image/jpeg,image/png,image/webp"
      onChange={(event) => {
        const file = event.target.files?.[0];

        if (!file) return;

        if (file.size > 5 * 1024 * 1024) {
          setError("Image must be 5 MB or smaller.");
          event.target.value = "";
          return;
        }

        clearSelectedImage();

        setImageFile(file);
        setImagePreview(URL.createObjectURL(file));
        setError("");
      }}
      className="block w-full text-sm text-gray-300 file:mr-4 file:rounded-lg file:border-0 file:bg-gradient-to-r file:from-orange-500 file:to-red-500 file:px-4 file:py-2 file:font-bold file:text-white hover:file:opacity-90"
    />

    <p className="mt-2 text-xs text-gray-500">
      JPG, PNG or WEBP · Maximum size 5 MB
    </p>

    {imagePreview && (
      <div className="mt-4 flex flex-wrap items-center gap-4">
        <img
          src={imagePreview}
          alt="Category preview"
          className="h-28 w-28 rounded-xl border border-orange-400/20 object-cover shadow-lg shadow-orange-500/10"
        />

        <div className="min-w-0">
          <p className="text-sm font-bold text-green-300">
            {imageFile ? "New image selected" : "Current category image"}
          </p>

          <p className="mt-1 text-xs text-gray-400">
            {imageFile
              ? imageFile.name
              : "Upload a new image to replace this one."}
          </p>

          {imageFile && (
            <button
              type="button"
              onClick={clearSelectedImage}
              className="mt-2 text-xs font-bold text-red-300 hover:text-red-200"
            >
              Remove selected image
            </button>
          )}
        </div>
      </div>
    )}
  </div>
</div>

            <div className="min-w-0">
              <label className="mb-2 block text-sm font-bold text-gray-300">
                Sort Order
              </label>
              <input
                type="number"
                name="sort_order"
                value={form.sort_order}
                onChange={handleChange}
                min="0"
                className={fieldClass}
              />
            </div>

            {form.image.trim() && (
              <div className="min-w-0 sm:col-span-2">
                <p className="mb-2 text-sm font-semibold text-gray-300">
                  Image Preview
                </p>
                <img
                  src={form.image}
                  alt="Category preview"
                  className="h-32 w-32 rounded-xl border border-white/10 object-cover"
                  onError={(event) => {
                    event.currentTarget.style.display = "none";
                  }}
                />
              </div>
            )}

            <div className="min-w-0">
              <label className="mb-2 block text-sm font-bold text-gray-300">
                Status
              </label>
              <select
                name="status"
                value={form.status}
                onChange={handleChange}
                className={fieldClass}
              >
                <option value="active">Active</option>
                <option value="inactive">Inactive</option>
              </select>
            </div>

            <div className="flex min-w-0 items-end">
              <button
                type="submit"
                disabled={saving}
                className="admin-3d-button min-h-11 w-full rounded-xl px-5 py-3 text-sm font-bold text-white disabled:cursor-not-allowed disabled:opacity-50"
              >
                {saving
                  ? "Saving..."
                  : editingId !== null
                    ? "Update Category"
                    : "Create Category"}
              </button>
            </div>
          </form>
        </section>
      )}

      <section className="admin-3d-card min-w-0 overflow-hidden rounded-2xl">
        <div className="flex flex-col gap-1 border-b border-white/10 px-4 py-4 sm:px-6">
          <h2 className="font-black text-white">All Categories</h2>
          <p className="text-sm text-gray-400">
            {categories.length} categor{categories.length === 1 ? "y" : "ies"} found
          </p>
        </div>

        {loading ? (
          <div className="grid grid-cols-1 gap-3 p-4 sm:grid-cols-2 lg:grid-cols-3">
            {[1, 2, 3].map((item) => (
              <div
                key={item}
                className="h-28 animate-pulse rounded-xl bg-white/5"
              />
            ))}
          </div>
        ) : categories.length === 0 ? (
          <div className="px-5 py-12 text-center">
            <div className="text-5xl">📂</div>
            <h3 className="mt-4 font-bold text-white">No categories found</h3>
            <p className="mt-1 text-sm text-gray-400">
              Create your first category.
            </p>
          </div>
        ) : (
          <>
            {/* Mobile category cards */}
            <div className="grid grid-cols-1 gap-3 p-3 sm:grid-cols-2 sm:p-4 lg:hidden">
              {categories.map((category, index) => (
                <article
                  key={category.id}
                  className="min-w-0 rounded-xl border border-white/10 bg-white/[0.04] p-4"
                >
                  <div className="flex min-w-0 items-start gap-3">
                    <div className="flex h-14 w-14 shrink-0 items-center justify-center overflow-hidden rounded-xl bg-white/10 text-2xl">
                      {category.image ? (
                        <img
                          src={category.image}
                          alt={category.name}
                          className="h-full w-full object-cover"
                        />
                      ) : (
                        "📂"
                      )}
                    </div>

                    <div className="min-w-0 flex-1">
                      <div className="flex flex-wrap items-center justify-between gap-2">
                        <h3 className="break-words font-bold text-white">
                          {category.name}
                        </h3>
                        <span
                          className={`rounded-full px-2.5 py-1 text-[10px] font-bold uppercase ${
                            category.status === "active"
                              ? "bg-green-500/15 text-green-300"
                              : "bg-gray-500/15 text-gray-300"
                          }`}
                        >
                          {category.status}
                        </span>
                      </div>
                      <p className="mt-1 break-all text-xs text-gray-400">
                        /{category.slug}
                      </p>
                      <p className="mt-1 text-xs text-gray-500">
                        ID #{category.id} · Sort {category.sort_order ?? 0} · Row {index + 1}
                      </p>
                    </div>
                  </div>

                  {category.description && (
                    <p className="mt-3 line-clamp-2 break-words text-xs text-gray-400">
                      {category.description}
                    </p>
                  )}

                  <div className="mt-4 grid grid-cols-2 gap-2">
                    <button
                      type="button"
                      onClick={() => openEditForm(category)}
                      className="min-h-10 rounded-lg border border-blue-400/20 bg-blue-500/10 px-3 py-2 text-sm font-bold text-blue-300"
                    >
                      Edit
                    </button>
                    <button
                      type="button"
                      onClick={() => handleDelete(category.id)}
                      disabled={deletingId === category.id}
                      className="min-h-10 rounded-lg border border-red-400/20 bg-red-500/10 px-3 py-2 text-sm font-bold text-red-300 disabled:opacity-50"
                    >
                      {deletingId === category.id ? "Deleting..." : "Delete"}
                    </button>
                  </div>
                </article>
              ))}
            </div>

            {/* Desktop category table */}
            <div className="hidden overflow-x-auto lg:block">
              <table className="admin-3d-table w-full min-w-[760px]">
                <thead>
                  <tr>
                    <th className="px-5 py-4 text-left">ID</th>
                    <th className="px-5 py-4 text-left">Category</th>
                    <th className="px-5 py-4 text-left">Slug</th>
                    <th className="px-5 py-4 text-left">Sort</th>
                    <th className="px-5 py-4 text-left">Status</th>
                    <th className="px-5 py-4 text-right">Actions</th>
                  </tr>
                </thead>
                <tbody>
                  {categories.map((category, index) => (
                    <tr key={category.id}>
                      <td className="px-5 py-4 text-gray-400">#{index + 1}</td>
                      <td className="px-5 py-4">
                        <div className="flex items-center gap-3">
                          <div className="flex h-11 w-11 items-center justify-center overflow-hidden rounded-lg bg-white/10 text-xl">
                            {category.image ? (
                              <img
                                src={category.image}
                                alt={category.name}
                                className="h-full w-full object-cover"
                              />
                            ) : (
                              "📂"
                            )}
                          </div>
                          <div className="min-w-0">
                            <p className="font-bold text-white">{category.name}</p>
                            {category.description && (
                              <p className="max-w-xs truncate text-xs text-gray-400">
                                {category.description}
                              </p>
                            )}
                          </div>
                        </div>
                      </td>
                      <td className="px-5 py-4 text-sm text-gray-400">{category.slug}</td>
                      <td className="px-5 py-4 text-sm text-gray-300">{category.sort_order ?? 0}</td>
                      <td className="px-5 py-4">
                        <span className="admin-3d-badge">{category.status}</span>
                      </td>
                      <td className="px-5 py-4">
                        <div className="flex justify-end gap-2">
                          <button
                            type="button"
                            onClick={() => openEditForm(category)}
                            className="rounded-lg border border-blue-400/20 bg-blue-500/10 px-3 py-2 text-sm font-bold text-blue-300"
                          >
                            Edit
                          </button>
                          <button
                            type="button"
                            onClick={() => handleDelete(category.id)}
                            disabled={deletingId === category.id}
                            className="rounded-lg border border-red-400/20 bg-red-500/10 px-3 py-2 text-sm font-bold text-red-300 disabled:opacity-50"
                          >
                            {deletingId === category.id ? "Deleting..." : "Delete"}
                          </button>
                        </div>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </>
        )}
      </section>
    </div>
  );
};

export default Categories;