import { useEffect, useMemo, useState } from "react";
import {
  getAdminHomepagePromo,
  updateHomepagePromo,
  uploadHomepagePromoImage,
} from "../../services/api";

const initialForm = {
  title: "",
  subtitle: "",
  offer_text: "",
  coupon_code: "",
  discount: 0,
  button_text: "SHOP NOW",
  button_link: "/products",
  image: "",
  images: [],
  status: "active",
  sort_order: 0,
};

const MAX_IMAGES = 3;
const MAX_FILE_SIZE = 5 * 1024 * 1024;

const HomepagePromo = () => {
  const [form, setForm] = useState(initialForm);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [uploading, setUploading] = useState(false);
  const [error, setError] = useState("");
  const [message, setMessage] = useState("");

  const [imageUrls, setImageUrls] = useState([]);
  const [selectedFiles, setSelectedFiles] = useState([]);

  const selectedPreviews = useMemo(
    () =>
      selectedFiles.map((file) => ({
        file,
        url: URL.createObjectURL(file),
      })),
    [selectedFiles]
  );

  useEffect(() => {
    return () => {
      selectedPreviews.forEach((item) =>
        URL.revokeObjectURL(item.url)
      );
    };
  }, [selectedPreviews]);

  useEffect(() => {
    loadPromo();
  }, []);

  const loadPromo = async () => {
    try {
      setLoading(true);
      setError("");

      const response = await api.get("/homepage/admin/promo");
      const data = response?.data ?? response;

      if (data.success && data.promo) {
        const promo = data.promo;

        let savedImages = promo.images;

        if (typeof savedImages === "string") {
          try {
            savedImages = JSON.parse(savedImages);
          } catch {
            savedImages = [];
          }
        }

        if (!Array.isArray(savedImages)) {
          savedImages = promo.image ? [promo.image] : [];
        }

        savedImages = savedImages
          .filter((url) => typeof url === "string" && url.trim())
          .slice(0, MAX_IMAGES);

        setImageUrls(savedImages);

        setForm({
          ...initialForm,
          ...promo,
          image: savedImages[0] || promo.image || "",
          images: savedImages,
          discount: Number(promo.discount || 0),
          sort_order: Number(promo.sort_order || 0),
        });
      } else {
        setForm(initialForm);
        setImageUrls([]);
      }

      setSelectedFiles([]);
    } catch (err) {
      console.error("Load homepage promo error:", err);
      setError(
        err.response?.data?.message ||
          "Unable to load homepage promotion."
      );
    } finally {
      setLoading(false);
    }
  };

  const handleChange = (event) => {
    const { name, value } = event.target;

    setForm((current) => ({
      ...current,
      [name]: value,
    }));

    setMessage("");
  };

  const handleFileChange = (event) => {
    const files = Array.from(event.target.files || []);
    event.target.value = "";

    if (!files.length) return;

    setError("");
    setMessage("");

    const remainingSlots =
      MAX_IMAGES - imageUrls.length - selectedFiles.length;

    if (remainingSlots <= 0) {
      setError("You can add a maximum of 3 banner images.");
      return;
    }

    const validFiles = [];

    for (const file of files) {
      if (!["image/jpeg", "image/png", "image/webp"].includes(file.type)) {
        setError(`${file.name}: Only JPG, PNG and WEBP are allowed.`);
        continue;
      }

      if (file.size > MAX_FILE_SIZE) {
        setError(`${file.name}: Image size must be 5 MB or less.`);
        continue;
      }

      validFiles.push(file);
    }

    if (validFiles.length) {
      setSelectedFiles((current) => [
        ...current,
        ...validFiles.slice(0, remainingSlots),
      ]);
    }

    if (files.length > remainingSlots) {
      setError("Only 3 banner images can be used. Extra files were ignored.");
    }
  };

  const removeSavedImage = (index) => {
    setImageUrls((current) =>
      current.filter((_, imageIndex) => imageIndex !== index)
    );
    setMessage("Image removed. Save the promotion to apply the change.");
  };

  const removeSelectedFile = (index) => {
    setSelectedFiles((current) =>
      current.filter((_, fileIndex) => fileIndex !== index)
    );
  };

 const uploadSelectedImages = async () => {
  if (!selectedFiles.length) {
    setError("Please choose images from your device first.");
    return;
  }

  if (imageUrls.length + selectedFiles.length > MAX_IMAGES) {
    setError("You can use a maximum of 3 images.");
    return;
  }

  try {
    setUploading(true);
    setError("");
    setMessage("");

    const uploadedUrls = [];

    for (const file of selectedFiles) {
      const data = await uploadHomepagePromoImage(file);

      const uploadedUrl = data.image || data.image_url;

      if (!data.success || !uploadedUrl) {
        throw new Error(
          data.message || `Upload failed for ${file.name}.`
        );
      }

      uploadedUrls.push(uploadedUrl);
    }

    const updatedImages = [
      ...imageUrls,
      ...uploadedUrls,
    ].slice(0, MAX_IMAGES);

    setImageUrls(updatedImages);
    setSelectedFiles([]);

    setForm((current) => ({
      ...current,
      image: updatedImages[0] || "",
      images: updatedImages,
    }));

    setMessage(
      `${uploadedUrls.length} image(s) uploaded successfully to Cloudinary. Now save the promotion.`
    );
  } catch (err) {
    console.error("Promo image upload error:", err);

    setError(
      err.response?.data?.message ||
      err.message ||
      "Unable to upload images."
    );
  } finally {
    setUploading(false);
  }
};

  const handleSubmit = async (event) => {
    event.preventDefault();

    if (selectedFiles.length) {
      setError("Please upload your selected images before saving.");
      return;
    }

    if (imageUrls.length > MAX_IMAGES) {
      setError("You can save a maximum of 3 images.");
      return;
    }

    try {
      setSaving(true);
      setError("");
      setMessage("");

      const payload = {
        ...form,
        image: imageUrls[0] || "",
        images: imageUrls,
        discount: Number(form.discount || 0),
        sort_order: Number(form.sort_order || 0),
      };

      const response = await api.put(
        "/homepage/admin/promo",
        payload
      );

      const data = response?.data ?? response;

      if (!data.success) {
        throw new Error(data.message || "Unable to save promotion.");
      }

      setMessage(
        data.message || "Homepage promotion saved successfully."
      );

      await loadPromo();
    } catch (err) {
      console.error("Save homepage promo error:", err);
      setError(
        err.response?.data?.message ||
          err.message ||
          "Unable to save promotion."
      );
    } finally {
      setSaving(false);
    }
  };

  if (loading) {
    return (
      <div className="p-6">
        <div className="animate-pulse rounded-2xl bg-gray-200 p-12" />
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-gray-100 p-4 md:p-8">
      <div className="mx-auto max-w-6xl">
        <div className="mb-8">
          <p className="text-sm font-bold uppercase tracking-widest text-orange-600">
            Homepage Management
          </p>

          <h1 className="mt-2 text-3xl font-black text-gray-900">
            Promotion Banner
          </h1>

          <p className="mt-2 text-sm text-gray-500">
            Manage up to 3 promotional images for your homepage slider.
          </p>
        </div>

        {error && (
          <div className="mb-5 rounded-xl border border-red-200 bg-red-50 p-4 text-sm font-medium text-red-700">
            {error}
          </div>
        )}

        {message && (
          <div className="mb-5 rounded-xl border border-green-200 bg-green-50 p-4 text-sm font-medium text-green-700">
            {message}
          </div>
        )}

        <form onSubmit={handleSubmit} className="space-y-7">
          {/* IMAGE MANAGEMENT */}
          <section className="rounded-2xl border border-gray-200 bg-white p-5 shadow-sm md:p-7">
            <div className="flex flex-wrap items-center justify-between gap-3">
              <div>
                <h2 className="text-xl font-black text-gray-900">
                  Promo Banner Images
                </h2>
                <p className="mt-1 text-sm text-gray-500">
                  Select 2–3 images. Each image can be up to 5 MB.
                </p>
              </div>

              <span className="rounded-full bg-orange-100 px-4 py-2 text-sm font-bold text-orange-700">
                {imageUrls.length + selectedFiles.length}/{MAX_IMAGES} images
              </span>
            </div>

            <div className="mt-6 rounded-2xl border-2 border-dashed border-orange-300 bg-orange-50/60 p-6 text-center">
              <div className="text-5xl">🖼️</div>

              <h3 className="mt-3 font-bold text-gray-800">
                Choose images from your device
              </h3>

              <p className="mt-2 text-xs text-gray-500">
                JPG, PNG or WEBP · Maximum 5 MB per image · Up to 3 images
              </p>

              <label className="mt-5 inline-flex cursor-pointer items-center justify-center rounded-xl bg-orange-600 px-6 py-3 font-bold text-white shadow transition hover:-translate-y-1 hover:bg-orange-700">
                + Choose Images

                <input
                  type="file"
                  accept="image/jpeg,image/png,image/webp"
                  multiple
                  onChange={handleFileChange}
                  disabled={
                    imageUrls.length + selectedFiles.length >= MAX_IMAGES
                  }
                  className="hidden"
                />
              </label>
            </div>

            {/* SAVED CLOUDINARY IMAGES */}
            {imageUrls.length > 0 && (
              <div className="mt-7">
                <h3 className="mb-4 font-bold text-gray-800">
                  Uploaded Cloudinary Images
                </h3>

                <div className="grid gap-5 sm:grid-cols-2 lg:grid-cols-3">
                  {imageUrls.map((url, index) => (
                    <div
                      key={`${url}-${index}`}
                      className="overflow-hidden rounded-2xl border border-gray-200 bg-white shadow-md transition duration-300 hover:-translate-y-1 hover:shadow-xl"
                    >
                      <img
                        src={url}
                        alt={`Promo banner ${index + 1}`}
                        className="h-44 w-full object-cover"
                      />

                      <div className="p-3">
                        <p className="text-sm font-bold text-gray-700">
                          Banner Image {index + 1}
                        </p>

                        <p className="mt-1 break-all text-xs text-gray-400">
                          {url}
                        </p>

                        <button
                          type="button"
                          onClick={() => removeSavedImage(index)}
                          className="mt-3 w-full rounded-lg bg-red-50 px-3 py-2 text-sm font-bold text-red-600 transition hover:bg-red-100"
                        >
                          Remove Image
                        </button>
                      </div>
                    </div>
                  ))}
                </div>
              </div>
            )}

            {/* LOCAL SELECTED IMAGES */}
            {selectedPreviews.length > 0 && (
              <div className="mt-7">
                <h3 className="mb-4 font-bold text-gray-800">
                  Selected Images — Not Uploaded Yet
                </h3>

                <div className="grid gap-5 sm:grid-cols-2 lg:grid-cols-3">
                  {selectedPreviews.map((item, index) => (
                    <div
                      key={`${item.file.name}-${index}`}
                      className="overflow-hidden rounded-2xl border border-orange-200 bg-white shadow-md"
                    >
                      <img
                        src={item.url}
                        alt={item.file.name}
                        className="h-44 w-full object-cover"
                      />

                      <div className="p-3">
                        <p className="truncate text-sm font-bold text-gray-700">
                          {item.file.name}
                        </p>

                        <button
                          type="button"
                          onClick={() => removeSelectedFile(index)}
                          className="mt-3 w-full rounded-lg bg-red-50 px-3 py-2 text-sm font-bold text-red-600 hover:bg-red-100"
                        >
                          Remove Selected Image
                        </button>
                      </div>
                    </div>
                  ))}
                </div>

                <button
                  type="button"
                  onClick={uploadSelectedImages}
                  disabled={uploading}
                  className="mt-5 w-full rounded-xl bg-slate-900 px-6 py-3 font-bold text-white shadow-lg transition hover:-translate-y-1 hover:bg-slate-700 disabled:opacity-50 md:w-auto"
                >
                  {uploading
                    ? "Uploading Images to Cloudinary..."
                    : "☁ Upload Selected Images"}
                </button>
              </div>
            )}
          </section>

          {/* PROMOTION DETAILS */}
          <section className="rounded-2xl border border-gray-200 bg-white p-5 shadow-sm md:p-7">
            <h2 className="text-xl font-black text-gray-900">
              Promotion Details
            </h2>

            <div className="mt-6 grid gap-5 md:grid-cols-2">
              <div className="md:col-span-2">
                <label className="mb-2 block text-sm font-bold text-gray-700">
                  Promotion Title
                </label>
                <input
                  name="title"
                  value={form.title}
                  onChange={handleChange}
                  placeholder="Mega Diwali Sale"
                  className="w-full rounded-xl border border-gray-300 px-4 py-3 outline-none focus:border-orange-500"
                  required
                />
              </div>

              <div>
                <label className="mb-2 block text-sm font-bold text-gray-700">
                  Subtitle
                </label>
                <input
                  name="subtitle"
                  value={form.subtitle}
                  onChange={handleChange}
                  placeholder="Special Festival Offer"
                  className="w-full rounded-xl border border-gray-300 px-4 py-3 outline-none focus:border-orange-500"
                />
              </div>

              <div>
                <label className="mb-2 block text-sm font-bold text-gray-700">
                  Offer Text
                </label>
                <input
                  name="offer_text"
                  value={form.offer_text}
                  onChange={handleChange}
                  placeholder="ON PREPAID ORDERS"
                  className="w-full rounded-xl border border-gray-300 px-4 py-3 outline-none focus:border-orange-500"
                />
              </div>

              <div>
                <label className="mb-2 block text-sm font-bold text-gray-700">
                  Coupon Code
                </label>
                <input
                  name="coupon_code"
                  value={form.coupon_code}
                  onChange={handleChange}
                  placeholder="MKS30"
                  className="w-full rounded-xl border border-gray-300 px-4 py-3 uppercase outline-none focus:border-orange-500"
                />
              </div>

              <div>
                <label className="mb-2 block text-sm font-bold text-gray-700">
                  Discount Percentage
                </label>
                <input
                  type="number"
                  name="discount"
                  min="0"
                  max="100"
                  value={form.discount}
                  onChange={handleChange}
                  className="w-full rounded-xl border border-gray-300 px-4 py-3 outline-none focus:border-orange-500"
                />
              </div>

              <div>
                <label className="mb-2 block text-sm font-bold text-gray-700">
                  Button Text
                </label>
                <input
                  name="button_text"
                  value={form.button_text}
                  onChange={handleChange}
                  placeholder="BUY NOW"
                  className="w-full rounded-xl border border-gray-300 px-4 py-3 outline-none focus:border-orange-500"
                />
              </div>

              <div>
                <label className="mb-2 block text-sm font-bold text-gray-700">
                  Button Link
                </label>
                <input
                  name="button_link"
                  value={form.button_link}
                  onChange={handleChange}
                  placeholder="/products"
                  className="w-full rounded-xl border border-gray-300 px-4 py-3 outline-none focus:border-orange-500"
                />
              </div>

              <div>
                <label className="mb-2 block text-sm font-bold text-gray-700">
                  Status
                </label>
                <select
                  name="status"
                  value={form.status}
                  onChange={handleChange}
                  className="w-full rounded-xl border border-gray-300 bg-white px-4 py-3 outline-none focus:border-orange-500"
                >
                  <option value="active">Active</option>
                  <option value="inactive">Inactive</option>
                </select>
              </div>

              <div>
                <label className="mb-2 block text-sm font-bold text-gray-700">
                  Sort Order
                </label>
                <input
                  type="number"
                  name="sort_order"
                  value={form.sort_order}
                  onChange={handleChange}
                  className="w-full rounded-xl border border-gray-300 px-4 py-3 outline-none focus:border-orange-500"
                />
              </div>
            </div>
          </section>

          {/* ACTIONS */}
          <div className="flex flex-wrap justify-end gap-3">
            <button
              type="button"
              onClick={loadPromo}
              disabled={saving || uploading}
              className="rounded-xl border border-gray-300 bg-white px-6 py-3 font-bold text-gray-700 transition hover:bg-gray-50"
            >
              Reload
            </button>

            <button
              type="submit"
              disabled={saving || uploading || selectedFiles.length > 0}
              className="rounded-xl bg-gradient-to-r from-orange-600 to-red-600 px-8 py-3 font-black text-white shadow-lg transition hover:-translate-y-1 hover:shadow-orange-300 disabled:cursor-not-allowed disabled:opacity-50"
            >
              {saving ? "Saving..." : "Save Promotion"}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
};

export default HomepagePromo;