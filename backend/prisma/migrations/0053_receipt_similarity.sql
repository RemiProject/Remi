-- Receipt matching requires strict_word_similarity and similarity on fresh installations.
CREATE EXTENSION IF NOT EXISTS pg_trgm WITH SCHEMA public;
