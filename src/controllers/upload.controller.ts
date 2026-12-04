import type { Request, Response } from "express";

interface ImgBBResponse {
  success?: boolean;
  data?: {
    url?: string;
    display_url?: string;
  };
  error?: {
    message?: string;
  };
}

export const uploadServiceImage = async (
  req: Request,
  res: Response
) => {
  try {
    const apiKey = process.env.IMGBB_API_KEY;

    if (!apiKey) {
      return res.status(500).json({
        success: false,
        message: "Image hosting configuration is missing.",
      });
    }

    if (!req.file) {
      return res.status(400).json({
        success: false,
        message: "Please select an image.",
      });
    }

    const formData = new FormData();

    formData.append(
      "image",
      new Blob([new Uint8Array(req.file.buffer)], {
        type: req.file.mimetype,
      }),
      req.file.originalname
    );

    const response = await fetch(
      `https://api.imgbb.com/1/upload?key=${encodeURIComponent(apiKey)}`,
      {
        method: "POST",
        body: formData,
      }
    );

    const result = (await response.json()) as ImgBBResponse;

    if (!response.ok || !result.success || !result.data?.url) {
      console.error("ImgBB upload error:", result.error?.message);

      return res.status(502).json({
        success: false,
        message: "Image upload failed. Please try again.",
      });
    }

    return res.status(200).json({
      success: true,
      message: "Image uploaded successfully.",
      imageUrl: result.data.url,
    });
  } catch (error) {
    console.error("Image upload error:", error);

    return res.status(500).json({
      success: false,
      message: "Something went wrong while uploading the image.",
    });
  }
};