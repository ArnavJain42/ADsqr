import axios from "axios";
import FormData from "form-data";
import s3 from "../config/S3.js";

export const generateAiImage = async (adPrompt) => {
  try {
    const formData = new FormData();
    formData.append("prompt", adPrompt);
    formData.append("output_format", "jpeg");
    formData.append("steps", "100");
    formData.append("width", "1024");
    formData.append("height", "1920");

    const aiResponse = await axios.post(
      "https://api.stability.ai/v2beta/stable-image/generate/core",
      formData,
      {
        headers: {
          ...formData.getHeaders(),
          Authorization: `Bearer sk-ymsgzJlGXWMXKaqko38ElnuFz7pOW8vGdbwWtNmaPsAeSw3l`,
          Accept: "image/*",
        },
        responseType: "arraybuffer",
      }
    );

    if (aiResponse.status === 200) {
      const imageBuffer = Buffer.from(aiResponse.data);

      const adImageKey = `ads/${Date.now()}_ai_generated.jpeg`;
      const s3Params = {
        Bucket: "adimages842676005764",
        Key: adImageKey,
        Body: imageBuffer,
        ContentType: "image/jpeg",
      };

      const s3UploadResult = await s3.upload(s3Params).promise();
      return s3UploadResult.Location;
    } else {
      console.error("Stability AI Response Error:", aiResponse.data);
      throw new Error("Failed to generate image from Stability AI.");
    }
  } catch (error) {
    if (error.response && error.response.data) {
      console.log(error.response.data);
      const errorMessage = Buffer.from(error.response.data).toString("utf-8");
      console.error("Stability AI API Error:", JSON.parse(errorMessage));
      throw new Error("Failed to generate image with Stability AI.");
    } else {
      console.error("Unexpected Error:", error);
      throw new Error(
        "An unexpected error occurred while generating the image."
      );
    }
  }
};
