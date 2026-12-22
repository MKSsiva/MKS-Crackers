import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import api from "../../services/api";

const initialForm = {
  category_id: "",
  name: "",
  slug: "",
  sku: "",
  description: "",
  price: "",
  sale_price: "",
  stock_quantity: "0",
  unit: "piece",
  weight: "",
  status: "active",
  featured: false,
};

const LOW_STOCK_LIMIT = 10;

const makeSlug = (value) =>
  value
    .toLowerCase()
    .trim()
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-|-$/g, "");

const money = (value) =>
  `₹${Number(value || 0).toLocaleString("en-IN", {
    maximumFractionDigits: 2,
  })}`;

const getResponseData = (response) => response?.data ?? response;

const AdminProducts = () => {
  const [products, setProducts] = useState([]);
  const [categories, setCategories] = useState([]);
  const [images, setImages] = useState({});
  const [form, setForm] = useState(initialForm);

  const [editingId, setEditingId] = useState(null);
  const [search, setSearch] = useState("");
  const [categoryFilter, setCategoryFilter] = useState("all");
  const [statusFilter, setStatusFilter] = useState("all");

  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [uploading, setUploading] = useState(false);
  const [deletingId, setDeletingId] = useState(null);
  const [imageActionId, setImageActionId] = useState(null);

  const [selectedFiles, setSelectedFiles] = useState([]);
  const [error, setError] = useState("");
  const [message, setMessage] = useState("");

  const fileInputRef = useRef(null);

  const loadData = useCallback(async () => {
    setLoading(true);
    setError("");

    try {
      const [productsResponse, categoriesResponse] = await Promise.all([
        api.get("/products"),
        api.get("/categories"),
      ]);

      const productsData = getResponseData(productsResponse);
      const categoriesData = getResponseData(categoriesResponse);

      if (!productsData?.success) {
        throw new Error(productsData?.message || "Could not load products.");
      }

      const productList = Array.isArray(productsData.products)
        ? productsData.products
        : [];

      setProducts(productList);
      setCategories(categoriesData?.categories || []);

      // Load the existing Cloudinary image gallery for each product.
      const imageResults = await Promise.all(
        productList.map(async (product) => {
          try {
            const response = await api.get(
              `/product-images/product/${product.id}`
            );
            const data = getResponseData(response);

            return [
              product.id,
              Array.isArray(data?.images) ? data.images : [],
            ];
          } catch {
            return [product.id, []];
          }
        })
      );

      setImages(Object.fromEntries(imageResults));
    } catch (err) {
      setError(
        err.response?.data?.message ||
          err.message ||
          "Failed to load product management data."
      );
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    loadData();
  }, [loadData]);

  const resetForm = () => {
    setForm(initialForm);
    setEditingId(null);
    setSelectedFiles([]);

    if (fileInputRef.current) {
      fileInputRef.current.value = "";
    }
  };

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
      stock_quantity: product.stock_quantity ?? 0,
      unit: product.unit ?? "piece",
      weight: product.weight ?? "",
      status: product.status ?? "active",
      featured: Boolean(Number(product.featured)),
    });

    setSelectedFiles([]);
    setError("");
    setMessage("");

    window.scrollTo({ top: 0, behavior: "smooth" });
  };

  const refreshImages = async (productId) => {
    const response = await api.get(
      `/product-images/product/${productId}`
    );

    const data = getResponseData(response);

    setImages((current) => ({
      ...current,
      [productId]: Array.isArray(data?.images) ? data.images : [],
    }));
  };

  const uploadProductImages = async (productId, files) => {
    if (!files.length) return;

    setUploading(true);

    let uploaded = 0;
    const failed = [];

    try {
      for (const file of files) {
        const formData = new FormData();
        formData.append("image", file);

        try {
          await api.post(
            `/product-images/product/${productId}`,
            formData
          );
          uploaded += 1;
        } catch (err) {
          failed.push(
            `${file.name}: ${
              err.response?.data?.message || err.message || "Upload failed"
            }`
          );
        }
      }

      await refreshImages(productId);

      if (failed.length) {
        setMessage(
          `${uploaded} image(s) uploaded. ${failed.length} image(s) failed.`
        );
        setError(failed.join(" | "));
      } else if (uploaded) {
        setMessage(`${uploaded} product image(s) uploaded successfully.`);
      }
    } finally {
      setUploading(false);
      setSelectedFiles([]);

      if (fileInputRef.current) {
        fileInputRef.current.value = "";
      }
    }
  };

  const handleSubmit = async (event) => {
    event.preventDefault();

    setSaving(true);
    setError("");
    setMessage("");

    try {
      const price = Number(form.price);
      const salePrice =
        form.sale_price === "" ? null : Number(form.sale_price);

      if (!Number.isFinite(price) || price < 0) {
        throw new Error("Enter a valid product price.");
      }

      if (
        salePrice !== null &&
        (!Number.isFinite(salePrice) || salePrice < 0 || salePrice > price)
      ) {
        throw new Error(
          "Sale price must be a valid amount and cannot exceed the regular price."
        );
      }

      const payload = {
        ...form,
        category_id: Number(form.category_id),
        slug: form.slug || makeSlug(form.name),
        price,
        sale_price: salePrice,
        stock_quantity: Number(form.stock_quantity || 0),
        weight: form.weight === "" ? null : Number(form.weight),
        featured: form.featured ? 1 : 0,
      };

      const response = editingId
        ? await api.put(`/products/${editingId}`, payload)
        : await api.post("/products", payload);

      const data = getResponseData(response);

      if (!data?.success) {
        throw new Error(data?.message || "Could not save product.");
      }

      const savedProductId = editingId || data.product?.id;

      resetForm();

      let successMessage = editingId
        ? "Product updated successfully."
        : "Product created successfully.";

      if (savedProductId && selectedFiles.length) {
        await uploadProductImages(savedProductId, selectedFiles);

        successMessage += " Image upload completed.";
      }

      await loadData();

      if (!selectedFiles.length) {
        setMessage(successMessage);
      } else if (!error) {
        setMessage(successMessage);
      }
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
      const data = getResponseData(response);

      if (!data?.success) {
        throw new Error(data?.message || "Could not delete product.");
      }

      if (editingId === product.id) resetForm();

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

  const handlePrimaryImage = async (productId, imageId) => {
    setImageActionId(imageId);
    setError("");
    setMessage("");

    try {
      const response = await api.put(
        `/product-images/${productId}/${imageId}/primary`
      );

      const data = getResponseData(response);

      if (!data?.success) {
        throw new Error(data?.message || "Could not set primary image.");
      }

      await refreshImages(productId);
      setMessage("Primary product image updated successfully.");
    } catch (err) {
      setError(
        err.response?.data?.message ||
          err.message ||
          "Failed to update primary image."
      );
    } finally {
      setImageActionId(null);
    }
  };

  const handleDeleteImage = async (productId, image) => {
    const confirmed = window.confirm(
      "Are you sure you want to delete this product image?"
    );

    if (!confirmed) return;

    setImageActionId(image.id);
    setError("");
    setMessage("");

    try {
      const response = await api.delete(
        `/product-images/${image.id}`
      );

      const data = getResponseData(response);

      if (!data?.success) {
        throw new Error(data?.message || "Could not delete image.");
      }

      await refreshImages(productId);
      setMessage("Product image deleted successfully.");
    } catch (err) {
      setError(
        err.response?.data?.message ||
          err.message ||
          "Failed to delete product image."
      );
    } finally {
      setImageActionId(null);
    }
  };

  const filteredProducts = useMemo(() => {
    const term = search.trim().toLowerCase();

    return products.filter((product) => {
      const matchesSearch =
        !term ||
        String(product.name || "").toLowerCase().includes(term) ||
        String(product.sku || "").toLowerCase().includes(term) ||
        String(product.slug || "").toLowerCase().includes(term);

      const matchesCategory =
        categoryFilter === "all" ||
        Number(product.category_id) === Number(categoryFilter);

      const matchesStatus =
        statusFilter === "all" || product.status === statusFilter;

      return matchesSearch && matchesCategory && matchesStatus;
    });
  }, [products, search, categoryFilter, statusFilter]);

  const stats = useMemo(() => {
    return {
      total: products.length,
      active: products.filter((p) => p.status === "active").length,
      inactive: products.filter((p) => p.status === "inactive").length,
      lowStock: products.filter(
        (p) =>
          Number(p.stock_quantity || 0) <= LOW_STOCK_LIMIT &&
          p.status !== "inactive"
      ).length,
      outOfStock: products.filter(
        (p) =>
          Number(p.stock_quantity || 0) === 0 ||
          p.status === "out_of_stock"
      ).length,
    };
  }, [products]);

  const categoryName = (categoryId) =>
    categories.find((category) => Number(category.id) === Number(categoryId))
      ?.name || "Unassigned";

  const getProductImage = (product) => {
    const productImages = images[product.id] || [];

    const primary = productImages.find(
      (image) => Number(image.is_primary) === 1
    );

    return (
      primary?.image_url ||
      productImages[0]?.image_url ||
      product.image_url ||
      product.image ||
      ""
    );
  };

  const fieldClass =
    "admin-3d-input min-h-11 w-full min-w-0 rounded-xl px-3 py-3 text-sm text-white outline-none placeholder:text-gray-500";

  const statCards = [
    {
      label: "Total Products",
      value: stats.total,
      icon: "🛍️",
      color: "from-blue-500/20 to-cyan-500/5",
    },
    {
      label: "Active Products",
      value: stats.active,
      icon: "✅",
      color: "from-green-500/20 to-emerald-500/5",
    },
    {
      label: "Inactive Products",
      value: stats.inactive,
      icon: "⏸️",
      color: "from-gray-500/20 to-slate-500/5",
    },
    {
      label: "Low Stock",
      value: stats.lowStock,
      icon: "⚠️",
      color: "from-orange-500/20 to-amber-500/5",
    },
  ];

  return (
    <div className="min-w-0 space-y-6">
      {/* Page heading */}
      <section className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <p className="text-xs font-bold uppercase tracking-[0.2em] text-orange-400">
            Store Management / Inventory
          </p>

          <h1 className="mt-2 text-2xl font-black text-white sm:text-3xl">
            Product Management
          </h1>

          <p className="mt-2 text-sm text-gray-400">
            Manage your MKS Crackers products, images, pricing and inventory.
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
      </section>

      {/* Feedback */}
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

      {/* Statistics */}
      <section className="grid grid-cols-1 gap-3 sm:grid-cols-2 xl:grid-cols-4">
        {statCards.map((stat) => (
          <article
            key={stat.label}
            className={`admin-3d-stat rounded-2xl border border-white/10 bg-gradient-to-br ${stat.color} p-5 transition duration-300 hover:-translate-y-1 hover:border-orange-400/30`}
          >
            <div className="flex items-center justify-between">
              <p className="text-sm font-semibold text-gray-400">
                {stat.label}
              </p>
              <span className="text-2xl">{stat.icon}</span>
            </div>

            <p className="mt-4 text-3xl font-black text-white">
              {loading ? "—" : stat.value}
            </p>
          </article>
        ))}
      </section>

      {/* Additional inventory alert */}
      {stats.outOfStock > 0 && (
        <div className="flex items-start gap-3 rounded-xl border border-red-500/30 bg-red-500/10 p-4 text-sm text-red-300">
          <span className="text-xl">🚨</span>
          <div>
            <p className="font-bold">Out-of-stock alert</p>
            <p className="mt-1 text-red-200/80">
              {stats.outOfStock} product(s) currently have zero stock or an
              out-of-stock status.
            </p>
          </div>
        </div>
      )}

      {/* Product form */}
      <section className="admin-3d-card min-w-0 rounded-2xl p-4 sm:p-6">
        <div className="mb-5 flex flex-wrap items-center justify-between gap-3">
          <div>
            <p className="text-xs font-bold uppercase tracking-widest text-orange-400">
              Product Information
            </p>

            <h2 className="mt-1 text-xl font-black text-white">
              {editingId ? "Edit Product" : "Create New Product"}
            </h2>

            <p className="mt-1 text-sm text-gray-400">
              Fill in the product details and inventory information.
            </p>
          </div>

          {editingId && (
            <span className="rounded-full border border-blue-400/30 bg-blue-500/10 px-3 py-1 text-xs font-bold text-blue-300">
              Editing #{editingId}
            </span>
          )}
        </div>

        <form
          onSubmit={handleSubmit}
          className="grid min-w-0 grid-cols-1 gap-4 sm:grid-cols-2 xl:grid-cols-3"
        >
          <div>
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

          <div>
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

          <div>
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

          <div>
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

          <div>
            <label className="mb-2 block text-sm font-semibold text-gray-300">
              Regular Price (₹) *
            </label>

            <input
              name="price"
              type="number"
              min="0"
              step="0.01"
              value={form.price}
              onChange={handleChange}
              placeholder="Product price"
              required
              className={fieldClass}
            />
          </div>

          <div>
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

          <div>
            <label className="mb-2 block text-sm font-semibold text-gray-300">
              Stock Quantity *
            </label>

            <input
              name="stock_quantity"
              type="number"
              min="0"
              value={form.stock_quantity}
              onChange={handleChange}
              required
              className={fieldClass}
            />
          </div>

          <div>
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

          <div>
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

          <div>
            <label className="mb-2 block text-sm font-semibold text-gray-300">
              Product Status
            </label>

            <select
              name="status"
              value={form.status}
              onChange={handleChange}
              className={fieldClass}
            >
              <option value="active">Active</option>
              <option value="inactive">Inactive</option>
              <option value="out_of_stock">Out of Stock</option>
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
              Featured product ⭐
            </label>
          </div>

          <div className="sm:col-span-2 xl:col-span-3">
            <label className="mb-2 block text-sm font-semibold text-gray-300">
              Product Description
            </label>

            <textarea
              name="description"
              value={form.description}
              onChange={handleChange}
              placeholder="Enter product description..."
              rows={4}
              className={fieldClass}
            />
          </div>

          {/* Image selection */}
          <div className="rounded-xl border border-orange-400/20 bg-orange-500/[0.04] p-4 sm:col-span-2 xl:col-span-3">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <div>
                <h3 className="font-bold text-white">
                  ☁️ Cloudinary Product Images
                </h3>

                <p className="mt-1 text-xs text-gray-400">
                  Select multiple images. They will be uploaded individually.
                </p>
              </div>

              {editingId && (
                <span className="text-xs text-green-300">
                  Product #{editingId}
                </span>
              )}
            </div>

            <input
              ref={fileInputRef}
              type="file"
              accept="image/*"
              multiple
              onChange={(event) =>
                setSelectedFiles(Array.from(event.target.files || []))
              }
              className="mt-4 block w-full text-sm text-gray-300 file:mr-3 file:rounded-lg file:border-0 file:bg-orange-500 file:px-4 file:py-2 file:font-bold file:text-white hover:file:bg-orange-400"
            />

            {selectedFiles.length > 0 && (
              <p className="mt-3 text-xs text-orange-300">
                {selectedFiles.length} image(s) selected. Save the product to
                upload.
              </p>
            )}

            {!editingId && (
              <p className="mt-2 text-xs text-gray-500">
                Images will upload automatically after the new product is
                created.
              </p>
            )}

            {editingId && (
              <div className="mt-4">
                <h4 className="mb-3 text-sm font-bold text-gray-300">
                  Existing Image Gallery
                </h4>

                {(images[editingId] || []).length === 0 ? (
                  <p className="text-xs text-gray-500">
                    No images uploaded for this product yet.
                  </p>
                ) : (
                  <div className="grid grid-cols-2 gap-3 sm:grid-cols-3 lg:grid-cols-4">
                    {(images[editingId] || []).map((image) => (
                      <div
                        key={image.id}
                        className="overflow-hidden rounded-xl border border-white/10 bg-black/20"
                      >
                        <div className="relative aspect-square">
                          <img
                            src={image.image_url}
                            alt="Product"
                            className="h-full w-full object-cover"
                          />

                          {Number(image.is_primary) === 1 && (
                            <span className="absolute left-2 top-2 rounded-full bg-green-500 px-2 py-1 text-[10px] font-black text-white">
                              PRIMARY
                            </span>
                          )}
                        </div>

                        <div className="space-y-2 p-2">
                          {Number(image.is_primary) !== 1 && (
                            <button
                              type="button"
                              disabled={imageActionId === image.id}
                              onClick={() =>
                                handlePrimaryImage(editingId, image.id)
                              }
                              className="w-full rounded-lg bg-blue-500/15 px-2 py-2 text-xs font-bold text-blue-300 disabled:opacity-50"
                            >
                              Set Primary
                            </button>
                          )}

                          <button
                            type="button"
                            disabled={imageActionId === image.id}
                            onClick={() =>
                              handleDeleteImage(editingId, image)
                            }
                            className="w-full rounded-lg bg-red-500/15 px-2 py-2 text-xs font-bold text-red-300 disabled:opacity-50"
                          >
                            {imageActionId === image.id
                              ? "Please wait..."
                              : "Delete Image"}
                          </button>
                        </div>
                      </div>
                    ))}
                  </div>
                )}
              </div>
            )}
          </div>

          <div className="flex flex-col gap-2 sm:col-span-2 sm:flex-row xl:col-span-3">
            <button
              type="submit"
              disabled={saving || uploading}
              className="admin-3d-button min-h-11 w-full rounded-xl px-6 py-3 text-sm font-bold text-white disabled:cursor-not-allowed disabled:opacity-50 sm:w-auto"
            >
              {saving
                ? "Saving Product..."
                : uploading
                  ? "Uploading Images..."
                  : editingId
                    ? "Update Product"
                    : "Create Product"}
            </button>

            {editingId && (
              <button
                type="button"
                onClick={resetForm}
                disabled={saving || uploading}
                className="min-h-11 rounded-xl border border-white/15 px-5 py-3 text-sm font-bold text-gray-300 transition hover:bg-white/10"
              >
                Cancel Edit
              </button>
            )}
          </div>
        </form>
      </section>

      {/* Inventory management */}
      <section className="admin-3d-card min-w-0 overflow-hidden rounded-2xl">
        <div className="border-b border-white/10 p-4 sm:p-6">
          <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
            <div>
              <h2 className="text-xl font-black text-white">
                Product Inventory
              </h2>

              <p className="mt-1 text-sm text-gray-400">
                Showing {filteredProducts.length} of {products.length} products.
              </p>
            </div>

            <button
              type="button"
              onClick={loadData}
              disabled={loading}
              className="rounded-lg border border-white/15 px-4 py-2 text-sm font-bold text-gray-300 transition hover:border-orange-400/40 hover:text-orange-300 disabled:opacity-50"
            >
              ↻ Refresh
            </button>
          </div>

          {/* Search and filters */}
          <div className="mt-5 grid grid-cols-1 gap-3 md:grid-cols-3">
            <input
              type="search"
              value={search}
              onChange={(event) => setSearch(event.target.value)}
              placeholder="Search product name, SKU or slug..."
              className={fieldClass}
            />

            <select
              value={categoryFilter}
              onChange={(event) => setCategoryFilter(event.target.value)}
              className={fieldClass}
            >
              <option value="all">All Categories</option>
              {categories.map((category) => (
                <option key={category.id} value={category.id}>
                  {category.name}
                </option>
              ))}
            </select>

            <select
              value={statusFilter}
              onChange={(event) => setStatusFilter(event.target.value)}
              className={fieldClass}
            >
              <option value="all">All Statuses</option>
              <option value="active">Active</option>
              <option value="inactive">Inactive</option>
              <option value="out_of_stock">Out of Stock</option>
            </select>
          </div>
        </div>

        {loading ? (
          <div className="grid grid-cols-1 gap-4 p-4 sm:grid-cols-2 xl:grid-cols-3">
            {[1, 2, 3, 4, 5, 6].map((item) => (
              <div
                key={item}
                className="h-64 animate-pulse rounded-xl border border-white/10 bg-white/[0.04]"
              />
            ))}
          </div>
        ) : filteredProducts.length === 0 ? (
          <div className="px-5 py-14 text-center">
            <div className="text-5xl">🎆</div>

            <h3 className="mt-4 font-bold text-white">
              No matching products
            </h3>

            <p className="mt-2 text-sm text-gray-400">
              Try another search or filter, or create a new product.
            </p>
          </div>
        ) : (
          <div className="grid grid-cols-1 gap-4 p-3 sm:grid-cols-2 sm:p-5 xl:grid-cols-3">
            {filteredProducts.map((product) => {
              const stock = Number(product.stock_quantity || 0);
              const productImage = getProductImage(product);
              const isLowStock =
                stock <= LOW_STOCK_LIMIT && product.status !== "inactive";

              return (
                <article
                  key={product.id}
                  className="group min-w-0 overflow-hidden rounded-2xl border border-white/10 bg-white/[0.035] transition duration-300 hover:-translate-y-1 hover:border-orange-400/30 hover:bg-white/[0.06] hover:shadow-xl hover:shadow-orange-500/5"
                >
                  <div className="relative aspect-[16/10] overflow-hidden bg-gradient-to-br from-slate-800 to-slate-950">
                    {productImage ? (
                      <img
                        src={productImage}
                        alt={product.name}
                        loading="lazy"
                        className="h-full w-full object-cover transition duration-500 group-hover:scale-105"
                      />
                    ) : (
                      <div className="flex h-full items-center justify-center text-5xl">
                        🎆
                      </div>
                    )}

                    <div className="absolute left-3 top-3 flex flex-wrap gap-2">
                      <span
                        className={`rounded-full px-3 py-1 text-[10px] font-black uppercase ${
                          product.status === "active"
                            ? "bg-green-500 text-white"
                            : product.status === "out_of_stock"
                              ? "bg-red-500 text-white"
                              : "bg-gray-600 text-white"
                        }`}
                      >
                        {product.status}
                      </span>

                      {product.featured && (
                        <span className="rounded-full bg-amber-400 px-3 py-1 text-[10px] font-black text-black">
                          ⭐ FEATURED
                        </span>
                      )}
                    </div>

                    <span className="absolute bottom-3 right-3 rounded-full border border-white/10 bg-black/70 px-3 py-1 text-xs font-bold text-white backdrop-blur">
                      #{product.id}
                    </span>
                  </div>

                  <div className="space-y-4 p-4">
                    <div>
                      <p className="text-[10px] font-bold uppercase tracking-widest text-orange-400">
                        {categoryName(product.category_id)}
                      </p>

                      <h3 className="mt-1 line-clamp-2 min-h-12 font-black text-white">
                        {product.name}
                      </h3>

                      <p className="mt-1 text-xs text-gray-500">
                        SKU: {product.sku}
                      </p>
                    </div>

                    <div className="grid grid-cols-2 gap-3 rounded-xl bg-black/20 p-3">
                      <div>
                        <p className="text-[10px] text-gray-500">
                          Regular Price
                        </p>
                        <p className="mt-1 font-bold text-white">
                          {money(product.price)}
                        </p>
                      </div>

                      <div>
                        <p className="text-[10px] text-gray-500">
                          Sale Price
                        </p>
                        <p className="mt-1 font-bold text-orange-300">
                          {product.sale_price
                            ? money(product.sale_price)
                            : "—"}
                        </p>
                      </div>

                      <div>
                        <p className="text-[10px] text-gray-500">
                          Available Stock
                        </p>

                        <p
                          className={`mt-1 font-black ${
                            stock === 0
                              ? "text-red-400"
                              : isLowStock
                                ? "text-orange-300"
                                : "text-green-300"
                          }`}
                        >
                          {stock} {product.unit || "piece"}
                        </p>
                      </div>

                      <div>
                        <p className="text-[10px] text-gray-500">
                          Images
                        </p>

                        <p className="mt-1 font-bold text-white">
                          {(images[product.id] || []).length}
                        </p>
                      </div>
                    </div>

                    {isLowStock && (
                      <div className="rounded-lg border border-orange-400/20 bg-orange-500/10 px-3 py-2 text-xs font-bold text-orange-300">
                        ⚠️ {stock === 0 ? "Out of stock" : "Low stock alert"}
                      </div>
                    )}

                    <div className="grid grid-cols-2 gap-2">
                      <button
                        type="button"
                        onClick={() => handleEdit(product)}
                        className="rounded-lg border border-blue-400/20 bg-blue-500/10 px-3 py-2.5 text-sm font-bold text-blue-300 transition hover:bg-blue-500/20"
                      >
                        ✏️ Edit
                      </button>

                      <button
                        type="button"
                        onClick={() => handleDelete(product)}
                        disabled={deletingId === product.id}
                        className="rounded-lg border border-red-400/20 bg-red-500/10 px-3 py-2.5 text-sm font-bold text-red-300 transition hover:bg-red-500/20 disabled:opacity-50"
                      >
                        {deletingId === product.id
                          ? "Deleting..."
                          : "🗑 Delete"}
                      </button>
                    </div>
                  </div>
                </article>
              );
            })}
          </div>
        )}
      </section>
    </div>
  );
};

export default AdminProducts;
