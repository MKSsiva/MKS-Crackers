


import { useEffect, useState } from "react";
import api from "../../services/api";

const initialForm = {
  category_id: "",
  name: "",
  slug: "",
  sku: "",
  description: "",
  price: "",
  sale_price: "",
  stock_quantity: "",
  unit: "piece",
  weight: "",
  status: "active",
  featured: false,
};

const makeSlug = (value) =>
  value
    .toLowerCase()
    .trim()
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-|-$/g, "");

const AdminProducts = () => {
  const [products, setProducts] = useState([]);
  const [categories, setCategories] = useState([]);
  const [form, setForm] = useState(initialForm);
  const [editingId, setEditingId] = useState(null);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [deletingId, setDeletingId] = useState(null);
  const [error, setError] = useState("");
  const [message, setMessage] = useState("");

  const loadData = async () => {
    setLoading(true);
    setError("");

    try {
      const [productsResponse, categoriesResponse] = await Promise.all([
        api.get("/products"),
        api.get("/categories"),
      ]);

      const productsData = productsResponse.data ?? productsResponse;
      const categoriesData = categoriesResponse.data ?? categoriesResponse;

      if (!productsData.success) {
        throw new Error(productsData.message || "Could not load products.");
      }

      setProducts(productsData.products || []);
      setCategories(categoriesData.categories || []);
    } catch (err) {
      setError(
        err.response?.data?.message ||
          err.message ||
          "Failed to load products and categories."
      );
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadData();
  }, []);

  const handleChange = (event) => {
    const { name, value, type, checked } = event.target;

    setForm((current) => {
      const updated = {
        ...current,
        [name]: type === "checkbox" ? checked : value,
      };

      if (name === "name" && !editingId) {
        updated.slug = makeSlug(value);
      }

      return updated;
    });
  };

  const resetForm = () => {
    setForm(initialForm);
    setEditingId(null);
  };

  const handleEdit = (product) => {
    setEditingId(product.id);

    setForm({
      category_id: product.category_id ?? "",
      name: product.name ?? "",
      slug: product.slug ?? "",
      sku: product.sku ?? "",
      description: product.description ?? "",
      price: product.price ?? "",
      sale_price: product.sale_price ?? "",
      stock_quantity: product.stock_quantity ?? "",
      unit: product.unit ?? "piece",
      weight: product.weight ?? "",
      status: product.status ?? "active",
      featured: Boolean(product.featured),
    });

    setError("");
    setMessage("");
    window.scrollTo({ top: 0, behavior: "smooth" });
  };

  const handleSubmit = async (event) => {
    event.preventDefault();
    setSaving(true);
    setError("");
    setMessage("");

    try {
      const payload = {
        ...form,
        category_id: Number(form.category_id),
        slug: form.slug || makeSlug(form.name),
        price: Number(form.price),
        sale_price: form.sale_price === "" ? null : Number(form.sale_price),
        stock_quantity: Number(form.stock_quantity),
        weight: form.weight === "" ? null : Number(form.weight),
        featured: form.featured ? 1 : 0,
      };

      const response = editingId
        ? await api.put(`/products/${editingId}`, payload)
        : await api.post("/products", payload);

      const data = response.data ?? response;

      if (!data.success) {
        throw new Error(data.message || "Could not save product.");
      }

      setMessage(
        editingId
          ? "Product updated successfully."
          : "Product created successfully."
      );

      resetForm();
      await loadData();
    } catch (err) {
      setError(
        err.response?.data?.message ||
          err.message ||
          "Failed to save product."
      );
    } finally {
      setSaving(false);
    }
  };

  const handleDelete = async (product) => {
    const confirmed = window.confirm(
      `Are you sure you want to delete "${product.name}"?`
    );

    if (!confirmed) return;

    setDeletingId(product.id);
    setError("");
    setMessage("");

    try {
      const response = await api.delete(`/products/${product.id}`);
      const data = response.data ?? response;

      if (!data.success) {
        throw new Error(data.message || "Could not delete product.");
      }

      setMessage("Product deleted successfully.");
      await loadData();
    } catch (err) {
      setError(
        err.response?.data?.message ||
          err.message ||
          "Failed to delete product."
      );
    } finally {
      setDeletingId(null);
    }
  };

  const fieldClass =
    "admin-3d-input min-h-11 w-full min-w-0 rounded-xl px-3 py-3 text-sm text-white outline-none placeholder:text-gray-500";

  const categoryName = (categoryId) =>
    categories.find((category) => Number(category.id) === Number(categoryId))
      ?.name || "Unassigned";

  return (
    <div className="min-w-0 space-y-5 sm:space-y-6">
      <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
        <div className="min-w-0">
          <p className="text-xs font-bold uppercase tracking-[0.2em] text-orange-400">
            Store Management
          </p>
          <h1 className="mt-1 text-2xl font-black text-white sm:text-3xl">
            Product Management
          </h1>
          <p className="mt-2 text-sm text-gray-400">
            Create, update and manage your MKS Crackers products.
          </p>
        </div>

        <button
          type="button"
          onClick={() => {
            resetForm();
            setError("");
            setMessage("");
            window.scrollTo({ top: 0, behavior: "smooth" });
          }}
          className="admin-3d-button w-full rounded-xl px-5 py-3 text-sm font-bold text-white sm:w-auto"
        >
          + Add New Product
        </button>
      </div>

      {error && (
        <div className="break-words rounded-xl border border-red-500/30 bg-red-500/10 px-4 py-3 text-sm font-semibold text-red-300">
          {error}
        </div>
      )}

      {message && (
        <div className="rounded-xl border border-green-500/30 bg-green-500/10 px-4 py-3 text-sm font-semibold text-green-300">
          {message}
        </div>
      )}

      <section className="admin-3d-card min-w-0 rounded-2xl p-4 sm:p-6">
        <div className="mb-5">
          <h2 className="text-lg font-black text-white sm:text-xl">
            {editingId ? "Edit Product" : "Add New Product"}
          </h2>
          <p className="mt-1 text-sm text-gray-400">
            Enter the product details below.
          </p>
        </div>

        <form
          onSubmit={handleSubmit}
          className="grid min-w-0 grid-cols-1 gap-4 sm:grid-cols-2 xl:grid-cols-3"
        >
          <div className="min-w-0">
            <label className="mb-2 block text-sm font-semibold text-gray-300">
              Category *
            </label>
            <select
              name="category_id"
              value={form.category_id}
              onChange={handleChange}
              required
              className={fieldClass}
            >
              <option value="">Select category</option>
              {categories.map((category) => (
                <option key={category.id} value={category.id}>
                  {category.name}
                </option>
              ))}
            </select>
          </div>

          <div className="min-w-0">
            <label className="mb-2 block text-sm font-semibold text-gray-300">
              Product Name *
            </label>
            <input
              name="name"
              value={form.name}
              onChange={handleChange}
              placeholder="Product name"
              required
              className={fieldClass}
            />
          </div>

          <div className="min-w-0">
            <label className="mb-2 block text-sm font-semibold text-gray-300">
              Product Slug *
            </label>
            <input
              name="slug"
              value={form.slug}
              onChange={handleChange}
              placeholder="product-slug"
              required
              className={fieldClass}
            />
          </div>

          <div className="min-w-0">
            <label className="mb-2 block text-sm font-semibold text-gray-300">
              SKU *
            </label>
            <input
              name="sku"
              value={form.sku}
              onChange={handleChange}
              placeholder="MKS-001"
              required
              className={fieldClass}
            />
          </div>

          <div className="min-w-0">
            <label className="mb-2 block text-sm font-semibold text-gray-300">
              Price (₹) *
            </label>
            <input
              name="price"
              type="number"
              min="0"
              step="0.01"
              value={form.price}
              onChange={handleChange}
              placeholder="Price"
              required
              className={fieldClass}
            />
          </div>

          <div className="min-w-0">
            <label className="mb-2 block text-sm font-semibold text-gray-300">
              Sale Price (₹)
            </label>
            <input
              name="sale_price"
              type="number"
              min="0"
              step="0.01"
              value={form.sale_price}
              onChange={handleChange}
              placeholder="Optional sale price"
              className={fieldClass}
            />
          </div>

          <div className="min-w-0">
            <label className="mb-2 block text-sm font-semibold text-gray-300">
              Stock Quantity *
            </label>
            <input
              name="stock_quantity"
              type="number"
              min="0"
              value={form.stock_quantity}
              onChange={handleChange}
              placeholder="Stock quantity"
              required
              className={fieldClass}
            />
          </div>

          <div className="min-w-0">
            <label className="mb-2 block text-sm font-semibold text-gray-300">
              Unit
            </label>
            <input
              name="unit"
              value={form.unit}
              onChange={handleChange}
              placeholder="piece, pack, box"
              className={fieldClass}
            />
          </div>

          <div className="min-w-0">
            <label className="mb-2 block text-sm font-semibold text-gray-300">
              Weight
            </label>
            <input
              name="weight"
              type="number"
              min="0"
              step="0.001"
              value={form.weight}
              onChange={handleChange}
              placeholder="Optional weight"
              className={fieldClass}
            />
          </div>

          <div className="min-w-0">
            <label className="mb-2 block text-sm font-semibold text-gray-300">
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

          <div className="flex min-h-11 items-center rounded-xl border border-white/10 bg-white/[0.03] px-3">
            <label className="flex cursor-pointer items-center gap-3 text-sm font-semibold text-gray-300">
              <input
                type="checkbox"
                name="featured"
                checked={form.featured}
                onChange={handleChange}
                className="h-4 w-4 accent-orange-500"
              />
              Featured product
            </label>
          </div>

          <div className="min-w-0 sm:col-span-2 xl:col-span-3">
            <label className="mb-2 block text-sm font-semibold text-gray-300">
              Product Description
            </label>
            <textarea
              name="description"
              value={form.description}
              onChange={handleChange}
              placeholder="Product description"
              rows={4}
              className={fieldClass}
            />
          </div>

          <div className="flex min-w-0 flex-col gap-2 sm:col-span-2 sm:flex-row xl:col-span-3">
            <button
              type="submit"
              disabled={saving}
              className="admin-3d-button min-h-11 w-full rounded-xl px-5 py-3 text-sm font-bold text-white disabled:cursor-not-allowed disabled:opacity-50 sm:w-auto"
            >
              {saving
                ? "Saving..."
                : editingId
                  ? "Update Product"
                  : "Add Product"}
            </button>

            {editingId && (
              <button
                type="button"
                onClick={resetForm}
                disabled={saving}
                className="min-h-11 w-full rounded-xl border border-white/15 px-5 py-3 text-sm font-bold text-gray-300 transition hover:bg-white/10 sm:w-auto"
              >
                Cancel Edit
              </button>
            )}
          </div>
        </form>
      </section>

      <section className="admin-3d-card min-w-0 overflow-hidden rounded-2xl">
        <div className="border-b border-white/10 px-4 py-4 sm:px-6">
          <h2 className="font-black text-white">
            Products ({products.length})
          </h2>
          <p className="mt-1 text-sm text-gray-400">
            Your current product inventory.
          </p>
        </div>

        {loading ? (
          <div className="grid grid-cols-1 gap-3 p-4 sm:grid-cols-2 xl:grid-cols-3">
            {[1, 2, 3].map((item) => (
              <div
                key={item}
                className="h-36 animate-pulse rounded-xl bg-white/5"
              />
            ))}
          </div>
        ) : products.length === 0 ? (
          <div className="px-5 py-12 text-center">
            <div className="text-5xl">🎆</div>
            <h3 className="mt-4 font-bold text-white">No products found</h3>
            <p className="mt-1 text-sm text-gray-400">
              Add your first product using the form above.
            </p>
          </div>
        ) : (
          <>
            {/* Mobile and tablet product cards */}
            <div className="grid grid-cols-1 gap-3 p-3 sm:grid-cols-2 sm:p-4 xl:hidden">
              {products.map((product) => (
                <article
                  key={product.id}
                  className="min-w-0 rounded-xl border border-white/10 bg-white/[0.04] p-4"
                >
                  <div className="flex min-w-0 items-start justify-between gap-3">
                    <div className="min-w-0">
                      <h3 className="break-words font-bold text-white">
                        {product.name}
                      </h3>
                      <p className="mt-1 break-all text-xs text-gray-400">
                        SKU: {product.sku}
                      </p>
                      <p className="mt-1 text-xs text-gray-500">
                        {categoryName(product.category_id)}
                      </p>
                    </div>
                    <span
                      className={`shrink-0 rounded-full px-2.5 py-1 text-[10px] font-bold uppercase ${
                        product.status === "active"
                          ? "bg-green-500/15 text-green-300"
                          : "bg-gray-500/15 text-gray-300"
                      }`}
                    >
                      {product.status}
                    </span>
                  </div>

                  <div className="mt-4 grid grid-cols-2 gap-3 rounded-lg bg-black/20 p-3">
                    <div>
                      <p className="text-[11px] text-gray-500">Price</p>
                      <p className="mt-1 font-bold text-white">
                        ₹{Number(product.price || 0).toLocaleString("en-IN")}
                      </p>
                    </div>
                    <div>
                      <p className="text-[11px] text-gray-500">Sale Price</p>
                      <p className="mt-1 font-bold text-orange-300">
                        {product.sale_price
                          ? `₹${Number(product.sale_price).toLocaleString("en-IN")}`
                          : "—"}
                      </p>
                    </div>
                    <div>
                      <p className="text-[11px] text-gray-500">Stock</p>
                      <p className="mt-1 font-semibold text-white">
                        {product.stock_quantity ?? 0}
                      </p>
                    </div>
                    <div>
                      <p className="text-[11px] text-gray-500">Featured</p>
                      <p className="mt-1 font-semibold text-white">
                        {product.featured ? "Yes ⭐" : "No"}
                      </p>
                    </div>
                  </div>

                  <div className="mt-4 grid grid-cols-2 gap-2">
                    <button
                      type="button"
                      onClick={() => handleEdit(product)}
                      className="min-h-10 rounded-lg border border-blue-400/20 bg-blue-500/10 px-3 py-2 text-sm font-bold text-blue-300"
                    >
                      Edit
                    </button>
                    <button
                      type="button"
                      onClick={() => handleDelete(product)}
                      disabled={deletingId === product.id}
                      className="min-h-10 rounded-lg border border-red-400/20 bg-red-500/10 px-3 py-2 text-sm font-bold text-red-300 disabled:opacity-50"
                    >
                      {deletingId === product.id ? "Deleting..." : "Delete"}
                    </button>
                  </div>
                </article>
              ))}
            </div>

            {/* Desktop product table */}
            <div className="hidden overflow-x-auto xl:block">
              <table className="admin-3d-table w-full min-w-[1000px]">
                <thead>
                  <tr>
                    {[
                      "ID",
                      "Product",
                      "SKU",
                      "Price",
                      "Sale Price",
                      "Stock",
                      "Status",
                      "Actions",
                    ].map((heading) => (
                      <th key={heading} className="px-4 py-4 text-left">
                        {heading}
                      </th>
                    ))}
                  </tr>
                </thead>
                <tbody>
                  {products.map((product) => (
                    <tr key={product.id}>
                      <td className="px-4 py-4 text-gray-400">
                        #{product.id}
                      </td>
                      <td className="px-4 py-4">
                        <p className="font-bold text-white">{product.name}</p>
                        <p className="mt-1 text-xs text-gray-400">
                          {categoryName(product.category_id)}
                        </p>
                      </td>
                      <td className="px-4 py-4 text-sm text-gray-400">
                        {product.sku}
                      </td>
                      <td className="px-4 py-4 font-semibold text-white">
                        ₹{product.price}
                      </td>
                      <td className="px-4 py-4 text-orange-300">
                        {product.sale_price ? `₹${product.sale_price}` : "—"}
                      </td>
                      <td className="px-4 py-4 text-gray-300">
                        {product.stock_quantity}
                      </td>
                      <td className="px-4 py-4">
                        <span className="admin-3d-badge">
                          {product.status}
                        </span>
                      </td>
                      <td className="px-4 py-4">
                        <div className="flex gap-2">
                          <button
                            type="button"
                            onClick={() => handleEdit(product)}
                            className="rounded-lg border border-blue-400/20 bg-blue-500/10 px-3 py-2 text-sm font-bold text-blue-300"
                          >
                            Edit
                          </button>
                          <button
                            type="button"
                            onClick={() => handleDelete(product)}
                            disabled={deletingId === product.id}
                            className="rounded-lg border border-red-400/20 bg-red-500/10 px-3 py-2 text-sm font-bold text-red-300 disabled:opacity-50"
                          >
                            {deletingId === product.id ? "Deleting..." : "Delete"}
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

export default AdminProducts;


