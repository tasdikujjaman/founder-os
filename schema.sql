-- Run this in your Supabase SQL Editor

-- 1. Add user_id column to existing tables
ALTER TABLE conversations ADD COLUMN IF NOT EXISTS user_id UUID REFERENCES auth.users(id);
CREATE INDEX IF NOT EXISTS idx_conversations_user_id ON conversations(user_id);

ALTER TABLE messages ADD COLUMN IF NOT EXISTS user_id UUID REFERENCES auth.users(id);
CREATE INDEX IF NOT EXISTS idx_messages_user_id ON messages(user_id);

ALTER TABLE memories ADD COLUMN IF NOT EXISTS user_id UUID REFERENCES auth.users(id);
CREATE INDEX IF NOT EXISTS idx_memories_user_id ON memories(user_id);

-- 2. Update search_memories RPC to filter by user_id
CREATE OR REPLACE FUNCTION search_memories(
  query_embedding vector(1024),
  match_count int DEFAULT 5,
  user_id_filter UUID DEFAULT NULL
)
RETURNS TABLE(
  id UUID,
  content TEXT,
  tags TEXT[],
  importance_score FLOAT,
  access_count INT,
  last_accessed TIMESTAMPTZ,
  user_id UUID,
  created_at TIMESTAMPTZ,
  similarity FLOAT
)
LANGUAGE plpgsql AS $$
BEGIN
  RETURN QUERY
  SELECT
    m.id,
    m.content,
    m.tags,
    m.importance_score,
    m.access_count,
    m.last_accessed,
    m.user_id,
    m.created_at,
    1 - (m.embedding <=> query_embedding) AS similarity
  FROM memories m
  WHERE (user_id_filter IS NULL OR m.user_id = user_id_filter)
  ORDER BY m.embedding <=> query_embedding
  LIMIT match_count;
END;
$$;

-- 3. Fix new accounts seeing old chats: after adding user_id column,
-- old conversations/memories with NULL user_id won't show up.
-- Optionally delete them:
-- DELETE FROM messages WHERE conversation_id IN (SELECT id FROM conversations WHERE user_id IS NULL);
-- DELETE FROM conversations WHERE user_id IS NULL;
-- DELETE FROM memories WHERE user_id IS NULL;
