import OpenAI from 'openai'

export const qwen = new OpenAI({
  apiKey: process.env.QWEN_API_KEY!,
  baseURL: 'https://dashscope-intl.aliyuncs.com/compatible-mode/v1',
})

export async function getEmbedding(text: string): Promise<number[]> {
  const response = await qwen.embeddings.create({
    model: 'text-embedding-v3',
    input: text,
  })
  return response.data[0].embedding
}