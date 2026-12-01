-- Backend қолданушысын құру
DO $$
BEGIN
    IF NOT EXISTS (
        SELECT 1 FROM pg_roles
        WHERE rolname = 'qanun_app'
    ) THEN
        CREATE ROLE qanun_app LOGIN;
    END IF;
END
$$;

-- Деректер базасына қосылу
GRANT CONNECT ON DATABASE qanun_ai TO qanun_app;

-- Схеманы пайдалану
GRANT USAGE ON SCHEMA public TO qanun_app;

-- Тек оқу құқықтарын беру
GRANT SELECT ON
    legal_categories,
    legal_documents,
    legal_articles,
    legal_cases
TO qanun_app;