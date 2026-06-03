# Alibaba Cloud Deployment Proof

## Deployment

FounderOS backend is deployed on Alibaba Cloud ECS (Singapore region).

- **Instance type:** ecs.t6-c1m1.large
- **OS:** Ubuntu 22.04
- **Region:** ap-southeast-1 (Singapore)

## Live URL

https://founderos.flasho.app

Running on Alibaba Cloud ECS - Singapore region (ap-southeast-1)
Instance: ecs.t6-c1m1.large - Ubuntu 22.04

## Proof Recording

[![Watch Deployment Proof](https://img.youtube.com/vi/b9peSUwCeME/maxresdefault.jpg)](https://youtu.be/b9peSUwCeME)

## Alibaba Cloud Services Used

### 1. Alibaba Cloud ECS
The entire Next.js application including all API routes runs on Alibaba Cloud ECS.

### 2. Qwen Cloud API (via Alibaba Cloud)
All AI inference and embeddings run through Qwen Cloud, which is part of Alibaba Cloud's AI platform.

    import OpenAI from 'openai'

    export const qwen = new OpenAI({
      apiKey: process.env.QWEN_API_KEY,
      baseURL: 'https://dashscope-intl.aliyuncs.com/compatible-mode/v1',
    })

    export async function getEmbedding(text: string): Promise<number[]> {
      const response = await qwen.embeddings.create({
        model: 'text-embedding-v3',
        input: text,
      })
      return response.data[0].embedding
    }

### 3. Memory Retrieval with Qwen Embeddings
Every memory stored and retrieved uses Qwen's text-embedding-v3 model hosted on Alibaba Cloud infrastructure.