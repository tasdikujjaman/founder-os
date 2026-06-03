![FounderOS Architecture](architecture.png)

# FounderOS — System Architecture

## Overview

FounderOS is a three-tier system: Next.js frontend, Next.js API backend, and Supabase database — with Qwen Cloud handling all AI inference and embeddings. Deployed on Alibaba Cloud ECS.

## System Flow

Founder sends a message → Next.js frontend → API routes → Memory Engine → Qwen Cloud (embeddings + inference) + Supabase pgvector (storage + retrieval) → response back to founder.

## Components

### Frontend
Next.js 15 with Tailwind. Chat interface, memory dashboard, auth pages, conversation sidebar.

### API Routes
- POST /api/chat — classifies intent, contradiction check, stores or retrieves memories, generates response
- GET /api/conversations — fetch all conversations
- GET /api/conversations/[id] — fetch messages
- GET /api/memories — fetch memories ranked by importance
- DELETE /api/memories/[id] — delete a memory

### Memory Engine
- storeMemory — Qwen embedding, duplicate check, store with importance 5.0
- retrieveMemories — vector similarity search, promote accessed memories
- detectConflict — semantic search + Qwen contradiction detection
- decayMemories — reduce importance of unused memories after 30 days

### Qwen Cloud
- qwen-plus for intent classification, conflict detection, response generation
- text-embedding-v3 for semantic vector embeddings

### Supabase
- PostgreSQL with pgvector extension
- Custom SQL functions: search_memories, promote_memories, decay_memories
- Supabase Auth for user isolation

## Deployment

Alibaba Cloud ECS — Singapore region — Ubuntu 22.04