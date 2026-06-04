# FounderOS - Decision Memory System for Startups

> Remembers every decision your startup has ever made - and stops you from repeating mistakes.

[![License: MIT](https://img.shields.io/badge/License-MIT-blue.svg)](LICENSE)

## Overview

FounderOS is an AI-powered decision intelligence platform built for early-stage founders. It automatically logs decisions, detects contradictions, scores memory importance, and surfaces relevant context when you need it most - powered by Qwen Cloud.

Built for the [Global AI Hackathon Series with Qwen Cloud](https://qwencloud-hackathon.devpost.com/) - Track 4: Autopilot.

## The Problem

Founders lose thousands of decisions every year. Customer feedback gets buried in chats. Pivot reasons disappear. Failed experiments are forgotten. Teams repeat costly mistakes because organizational memory does not exist.

## The Solution

FounderOS acts as your startup's second brain. Every decision you log is stored, scored, and connected. When you're about to repeat a mistake, FounderOS stops you - automatically.

## Demo Video

[![Watch Demo](https://img.youtube.com/vi/ccz46mreugg/maxresdefault.jpg)](https://youtu.be/ccz46mreugg)

## Live Demo

[founderos.flasho.app](https://founderos.flasho.app)

## Proof of Alibaba Cloud Deployment

See [ALIBABA_CLOUD_PROOF.md](ALIBABA_CLOUD_PROOF.md) for deployment proof and Alibaba Cloud service usage.

[![Watch Deployment Proof](https://img.youtube.com/vi/b9peSUwCeME/maxresdefault.jpg)](https://youtu.be/b9peSUwCeME)

## Key Features

**Memory Engine**
- Semantic vector search using Qwen text-embedding-v3
- Importance scoring (0–10) that increases with recall frequency
- Memory decay for outdated information
- Memory promotion for frequently accessed decisions
- Duplicate detection before storing

**Decision Intelligence**
- Automatic intent classification: decision, question, or thought
- Proactive contradiction detection before you repeat mistakes
- Conflict detection with confirmation before overwriting
- Context-aware responses drawing from all past decisions

**Memory Dashboard**
- Importance distribution chart
- Memory timeline grouped by week
- Search across all stored decisions
- Delete individual memories
- Per-memory importance progress bars and recall counts

**Persistent Conversations**
- Full chat history across sessions
- Each conversation linked to the shared memory bank
- Sidebar navigation between past conversations

**Auth**
- Email and password authentication via Supabase Auth
- Each founder has their own isolated memory bank

## How It Works

1. Founder logs a decision: "We decided not to target enterprise customers"
2. FounderOS classifies intent, generates embeddings via Qwen, stores with importance score 5.0
3. Three weeks later, founder asks: "Should we target enterprise?"
4. FounderOS retrieves the relevant memory via vector similarity search
5. Agent responds with full context, citing the past decision
6. If a new message contradicts a stored memory, a proactive warning is shown

## Memory Scoring

retrieval_score = (importance_score × 0.4) + (semantic_similarity × 0.6)

Importance increases by 0.5 on every recall. Decays by 1.0 after 30 days of no access.

## Tech Stack

- **Frontend:** Next.js 15, TypeScript, Tailwind CSS
- **AI:** Qwen Cloud (qwen-plus, text-embedding-v3)
- **Database:** Supabase (PostgreSQL + pgvector)
- **Auth:** Supabase Auth
- **Deployment:** Alibaba Cloud ECS

## Architecture

![FounderOS Architecture](architecture.png)

See full system design in [ARCHITECTURE.md](ARCHITECTURE.md).

## Setup

```bash
git clone https://github.com/tasdikujjaman/founder-os
cd founder-os
npm install
```

Create `.env.local`:

```env
NEXT_PUBLIC_SUPABASE_URL=your_url
NEXT_PUBLIC_SUPABASE_ANON_KEY=your_anon_key
SUPABASE_SERVICE_KEY=your_service_key
QWEN_API_KEY=your_qwen_key
```

```bash
npm run dev
```

Open [http://localhost:3000](http://localhost:3000).

## License

MIT - see [LICENSE](LICENSE) for details.