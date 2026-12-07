import pool from "../config/db.js";
import "../config/cloudinary.js";
import { v2 as cloudinary } from "cloudinary";

// Convert MySQL JSON values safely into an array.
const parseImages = (images, legacyImage = "") => {
  let result = images;

  if (typeof result === "string") {
    try {
      result = JSON.parse(result);
    } catch {
      result = [];
    }
  }

  if (!Array.isArray(result)) {
    result = [];
  }

  // Keep the old single-image banner working.
  if (result.length === 0 && legacyImage) {
    result = [legacyImage];
  }

  return result.filter(
    (url) => typeof url === "string" && url.trim() !== ""
  ).slice(0, 3);
};

// CUSTOMER — GET ACTIVE PROMO
export const getHomepagePromo = async (req, res) => {
  try {
    const [rows] = await pool.query(`
      SELECT
        id,
        title,
        subtitle,
        offer_text,
        coupon_code,
        discount,
        button_text,
        button_link,
        image,
        images,
        status
      FROM homepage_promo_banners
      WHERE status = 'active'
      ORDER BY sort_order ASC, id ASC
      LIMIT 1
    `);

    if (!rows.length) {
      return res.json({
        success: true,
        promo: null,
      });
    }

    const promo = rows[0];

    promo.images = parseImages(promo.images, promo.image);

    // Preserve compatibility with components using promo.image.
    promo.image = promo.images[0] || promo.image || "";

    return res.json({
      success: true,
      promo,
    });
  } catch (error) {
    console.error("Homepage promo error:", error);

    return res.status(500).json({
      success: false,
      message: "Failed to load homepage promo banner.",
    });
  }
};

// ADMIN — GET PROMO
export const getAdminHomepagePromo = async (req, res) => {
  try {
    const [rows] = await pool.query(`
      SELECT
        id,
        title,
        subtitle,
        offer_text,
        coupon_code,
        discount,
        button_text,
        button_link,
        image,
        images,
        status,
        sort_order,
        created_at,
        updated_at
      FROM homepage_promo_banners
      ORDER BY sort_order ASC, id ASC
      LIMIT 1
    `);

    if (!rows.length) {
      return res.json({
        success: true,
        promo: null,
      });
    }

    const promo = rows[0];

    promo.images = parseImages(promo.images, promo.image);
    promo.image = promo.images[0] || promo.image || "";

    return res.json({
      success: true,
      promo,
    });
  } catch (error) {
    console.error("Admin homepage promo error:", error);

    return res.status(500).json({
      success: false,
      message: "Failed to load homepage promo banner.",
    });
  }
};

// ADMIN — CREATE OR UPDATE PROMO
export const updateHomepagePromo = async (req, res) => {
  try {
    const {
      title,
      subtitle,
      offer_text,
      coupon_code,
      discount,
      button_text,
      button_link,
      image,
      images,
      status,
      sort_order,
    } = req.body;

    if (!title || !title.trim()) {
      return res.status(400).json({
        success: false,
        message: "Promo banner title is required.",
      });
    }

    // Accept an array of Cloudinary URLs.
    const imageList = parseImages(images, image || "");

    const firstImage = imageList[0] || "";

    const values = [
      title.trim(),
      subtitle || null,
      offer_text || null,
      coupon_code || null,
      Number(discount) || 0,
      button_text || "SHOP NOW",
      button_link || "/products",
      firstImage,
      JSON.stringify(imageList),
      status || "active",
      Number(sort_order) || 0,
    ];

    const [existingRows] = await pool.query(`
      SELECT id
      FROM homepage_promo_banners
      ORDER BY sort_order ASC, id ASC
      LIMIT 1
    `);

    if (existingRows.length === 0) {
      const [result] = await pool.query(
        `
          INSERT INTO homepage_promo_banners (
            title,
            subtitle,
            offer_text,
            coupon_code,
            discount,
            button_text,
            button_link,
            image,
            images,
            status,
            sort_order
          )
          VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
        `,
        values
      );

      return res.status(201).json({
        success: true,
        message: "Homepage promotion created successfully.",
        id: result.insertId,
        images: imageList,
      });
    }

    const promoId = existingRows[0].id;

    await pool.query(
      `
        UPDATE homepage_promo_banners
        SET
          title = ?,
          subtitle = ?,
          offer_text = ?,
          coupon_code = ?,
          discount = ?,
          button_text = ?,
          button_link = ?,
          image = ?,
          images = ?,
          status = ?,
          sort_order = ?
        WHERE id = ?
      `,
      [...values, promoId]
    );

    return res.json({
      success: true,
      message: "Homepage promotion updated successfully.",
      id: promoId,
      images: imageList,
    });
  } catch (error) {
    console.error("Update homepage promo error:", error);

    return res.status(500).json({
      success: false,
      message: "Failed to save homepage promotion.",
    });
  }
};

// ADMIN — UPLOAD ONE IMAGE TO CLOUDINARY
export const uploadHomepagePromoImage = async (req, res) => {
  try {
    if (!req.file) {
      return res.status(400).json({
        success: false,
        message: "Please select an image.",
      });
    }

    const result = await new Promise((resolve, reject) => {
      const stream = cloudinary.uploader.upload_stream(
        {
          folder: "mks-crackers/homepage-promotions",
          resource_type: "image",
          transformation: [
            {
              quality: "auto",
              fetch_format: "auto",
            },
          ],
        },
        (error, uploadedImage) => {
          if (error) {
            reject(error);
          } else {
            resolve(uploadedImage);
          }
        }
      );

      stream.end(req.file.buffer);
    });

    return res.status(200).json({
      success: true,
      message: "Promo image uploaded successfully.",
      image: result.secure_url,
      image_url: result.secure_url,
      public_id: result.public_id,
    });
  } catch (error) {
    console.error("Homepage promo image upload error:", error);

    return res.status(500).json({
      success: false,
      message: "Unable to upload homepage banner image.",
    });
  }
};