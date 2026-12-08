
import cloudinary from "../config/cloudinary.js";

const homepagePromoImageController = async (req, res) => {
  try {
    if (!req.file) {
      return res.status(400).json({
        success: false,
        message: "Please select an image to upload.",
      });
    }

    const uploadResult = await new Promise((resolve, reject) => {
      const stream = cloudinary.uploader.upload_stream(
        {
          folder: "mks-crackers/homepage-promotions",
          resource_type: "image",
          allowed_formats: ["jpg", "jpeg", "png", "webp"],
        },
        (error, result) => {
          if (error) return reject(error);
          resolve(result);
        }
      );

      stream.end(req.file.buffer);
    });

    return res.status(200).json({
      success: true,
      message: "Promotion image uploaded successfully.",
      image: uploadResult.secure_url,
      public_id: uploadResult.public_id,
    });
  } catch (error) {
    console.error("Homepage promo image upload error:", error);

    return res.status(500).json({
      success: false,
      message: "Unable to upload promotion image.",
    });
  }
};

export default homepagePromoImageController;
