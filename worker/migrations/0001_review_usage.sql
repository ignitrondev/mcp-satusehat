-- Count requests, not source code. No patient data or review content is stored.
CREATE TABLE IF NOT EXISTS review_usage (
  day TEXT NOT NULL,
  account_key TEXT NOT NULL,
  attempts INTEGER NOT NULL CHECK (attempts BETWEEN 1 AND 3),
  PRIMARY KEY (day, account_key)
) STRICT;
