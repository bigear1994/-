
import { GoogleGenAI, Type } from "@google/genai";
import { Transaction, Summary, OCRResult } from "../types";

const ai = new GoogleGenAI({ apiKey: process.env.API_KEY });

export async function getHappinessInsights(summary: Summary, transactions: Transaction[]) {
  try {
    const context = {
      monthlyExpense: summary.expense,
      monthlyIncome: summary.income,
      topCategories: transactions
        .filter(t => t.type === 'expense')
        .slice(0, 5)
        .map(t => `${t.category}: ${t.amount}`),
      balance: summary.balance
    };

    const prompt = `你是一位智慧且温暖的家庭财务顾问。分析以下家庭账目数据：
      收入: ${context.monthlyIncome}
      支出: ${context.monthlyExpense}
      余额: ${context.balance}
      最新交易: ${JSON.stringify(context.topCategories)}

      请提供3条针对性的“幸福贴士”。关注财务健康、生活品质、习惯鼓励。
      每条贴士包含标题和50字以内的建议。`;

    const response = await ai.models.generateContent({
      model: "gemini-3-flash-preview",
      contents: prompt,
      config: {
        responseMimeType: "application/json",
        responseSchema: {
          type: Type.ARRAY,
          items: {
            type: Type.OBJECT,
            properties: {
              title: { type: Type.STRING },
              text: { type: Type.STRING },
              type: { type: Type.STRING, enum: ['success', 'warning', 'info', 'danger'] }
            },
            required: ['title', 'text', 'type']
          }
        }
      }
    });

    return JSON.parse(response.text || "[]");
  } catch (error) {
    console.error("Gemini Insight Error:", error);
    return [
      { title: "坚持记账", text: "记录是改变的开始，今天也是充满希望的一天！", type: "info" },
      { title: "理财建议", text: "合理规划大额支出，为未来的幸福生活蓄力。", type: "success" }
    ];
  }
}

/**
 * 利用 Gemini Vision 智能识别票据内容
 * @param base64Image 图片的 base64 数据
 */
export async function analyzeReceiptImage(base64Image: string): Promise<OCRResult | null> {
  try {
    const prompt = `你是一个专业的财务核算员。请 from 这张收据/发票图片中提取以下信息：
      1. 金额 (amount, 数字)
      2. 日期 (date, YYYY-MM-DD)
      3. 建议主分类 (category)
      4. 建议二级分类 (subCategory)
      5. 简短备注 (note)
      
      分类请从以下预设中选择最接近的：新家开销, 养娃成本, 人情世故, 日常吃穿, 生活品质。
      如果无法确定，分类设为"其他"。
      只输出 JSON 格式。`;

    const response = await ai.models.generateContent({
      model: "gemini-3-flash-preview",
      // Correct multi-part content structure according to @google/genai guidelines
      contents: {
        parts: [
          {
            inlineData: {
              mimeType: "image/jpeg",
              data: base64Image.split(',')[1] || base64Image
            }
          },
          { text: prompt }
        ]
      },
      config: {
        responseMimeType: "application/json",
        responseSchema: {
          type: Type.OBJECT,
          properties: {
            amount: { type: Type.NUMBER },
            date: { type: Type.STRING },
            category: { type: Type.STRING },
            subCategory: { type: Type.STRING },
            note: { type: Type.STRING },
            confidence: { type: Type.NUMBER }
          },
          required: ['amount', 'date', 'category', 'subCategory', 'note']
        }
      }
    });

    return JSON.parse(response.text || "null");
  } catch (error) {
    console.error("Gemini Vision Error:", error);
    return null;
  }
}
