
import { GoogleGenAI } from "@google/genai";
import { RestorationMode, RestorationRequest } from "../types";

export async function restorePhoto(request: RestorationRequest): Promise<string> {
  const ai = new GoogleGenAI({ apiKey: process.env.API_KEY as string });
  
  let prompt = "";
  switch (request.mode) {
    case 'colorize':
      prompt = "Đây là một bức ảnh đen trắng cũ. Hãy tô màu cho nó một cách tự nhiên, chân thực và sống động. Đảm bảo tông màu da và phong cảnh trông hài hòa.";
      break;
    case 'repair':
      prompt = "Bức ảnh này bị hư hại, có vết rách, trầy xước hoặc vết ố. Hãy sửa chữa các phần bị hỏng, lấp đầy các khoảng trống và làm mịn các vết xước mà vẫn giữ nguyên chi tiết gốc.";
      break;
    case 'full-restore':
      prompt = "Hãy thực hiện phục chế toàn diện: tô màu cho ảnh nếu là đen trắng, sửa chữa mọi vết rách/xước, và tăng cường độ sắc nét, chi tiết cho khuôn mặt và bối cảnh.";
      break;
    default:
      prompt = "Hãy phục chế bức ảnh này để nó trông như mới.";
  }

  if (request.description) {
    prompt += ` Lưu ý thêm từ người dùng: ${request.description}`;
  }

  const response = await ai.models.generateContent({
    model: 'gemini-2.5-flash-image',
    contents: {
      parts: [
        {
          inlineData: {
            mimeType: 'image/jpeg',
            data: request.image.split(',')[1] || request.image,
          },
        },
        { text: prompt },
      ],
    },
  });

  const imagePart = response.candidates?.[0]?.content?.parts.find(p => p.inlineData);
  
  if (!imagePart || !imagePart.inlineData) {
    throw new Error("Không thể phục chế ảnh. Vui lòng thử lại với mô tả chi tiết hơn.");
  }

  return `data:${imagePart.inlineData.mimeType};base64,${imagePart.inlineData.data}`;
}
