import { GoogleGenAI } from '@google/genai';
import { Student, Grade, Subject } from '../types';

const DEFAULT_MODELS = [
  'gemini-3-pro-preview',
  'gemini-3-flash-preview',
  'gemini-2.5-flash'
];

function getApiKey() {
  return localStorage.getItem('edugrade_gemini_api_key') || '';
}

function getModelsToTry() {
  const selected = localStorage.getItem('edugrade_gemini_model') || 'gemini-3-pro-preview';
  // Move selected to front
  const models = [...DEFAULT_MODELS];
  const idx = models.indexOf(selected);
  if (idx > -1) {
    models.splice(idx, 1);
    models.unshift(selected);
  } else {
    models.unshift(selected);
  }
  // Remove duplicates just in case
  return Array.from(new Set(models));
}

async function callGeminiWithFallback(prompt: string): Promise<string> {
  const apiKey = getApiKey();
  if (!apiKey) throw new Error('Thiếu API Key để thực hiện tính năng AI.');

  const ai = new GoogleGenAI({ apiKey });
  const models = getModelsToTry();
  let lastError: any = null;

  for (const model of models) {
    try {
      const response = await ai.models.generateContent({
        model: model,
        contents: [{ parts: [{ text: prompt }] }],
      });
      return response.text || 'Không có phản hồi từ AI.';
    } catch (error: any) {
      console.warn(`Lỗi khi gọi model ${model}:`, error);
      lastError = error;
      // Tiếp tục thử model tiếp theo
    }
  }

  throw new Error(lastError?.message || 'Lỗi không xác định');
}

export async function analyzeStudentPerformance(
  studentName: string,
  grades: any[],
  subjectName: string
): Promise<string> {
  const prompt = `
    Dưới đây là kết quả học tập của học sinh ${studentName} môn ${subjectName}:
    ${grades.map(g => `- ${g.type}: ${g.value} (${g.date})${g.note ? ` - Lưu chú: ${g.note}` : ''}`).join('\n')}
    
    Hãy đóng vai là một giáo viên THCS giàu kinh nghiệm:
    1. Phân tích ngắn gọn điểm mạnh và điểm yếu dựa trên các đầu điểm.
    2. Đưa ra 3 lời khuyên cụ thể để học sinh cải thiện hoặc duy trì phong độ.
    3. Nhận xét về thái độ học tập nếu có điểm cộng/trừ.
    
    Yêu cầu trả về định dạng Markdown, ngôn ngữ tiếng Việt thân thiện và khích lệ.
  `;

  try {
    return await callGeminiWithFallback(prompt);
  } catch (error: any) {
    throw new Error('Lỗi AI: ' + error.message);
  }
}

export async function analyzeClassPerformance(
  className: string,
  students: Student[],
  grades: Grade[],
  subjects: Subject[]
): Promise<string> {
  const classAvg = grades.length > 0 
    ? (grades.reduce((a, b) => a + b.value, 0) / grades.length).toFixed(2)
    : '0';
    
  const prompt = `
    Phân tích tình hình học tập của lớp ${className}:
    - Tổng số học sinh: ${students.length}
    - Tổng số đầu điểm: ${grades.length}
    - Điểm trung bình toàn lớp: ${classAvg}
    - Các môn học: ${subjects.map(s => s.name).join(', ')}
    
    Hãy đóng vai là một giáo viên chủ nhiệm hoặc cố vấn học tập:
    1. Đánh giá tổng quan về năng lực học tập của lớp dựa trên điểm số.
    2. Chỉ ra các nhóm học sinh cần chú ý (nếu có dữ liệu về điểm thấp hoặc thái độ).
    3. Đề xuất chiến lược cải thiện chất lượng giảng dạy và học tập cho lớp trong thời gian tới.
    
    Yêu cầu trả về định dạng Markdown, ngôn ngữ tiếng Việt chuyên nghiệp, khách quan và mang tính xây dựng.
  `;

  try {
    return await callGeminiWithFallback(prompt);
  } catch (error: any) {
    throw new Error('Lỗi AI: ' + error.message);
  }
}

export async function askAITutor(question: string, context?: string): Promise<string> {
  const prompt = `Bạn là một trợ lý ảo hỗ trợ giáo viên THCS. ${context ? `Ngữ cảnh: ${context}` : ''}\n\nCâu hỏi: ${question}`;
  try {
    return await callGeminiWithFallback(prompt);
  } catch (error: any) {
    throw new Error('Lỗi AI: ' + error.message);
  }
}
