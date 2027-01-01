-- Membership changes found by the daily bloc check. Rows are never deleted: a
-- published change stays in the history, and a pending one that no source
-- reports any more simply stops being shown.
CREATE TABLE bloc_changes (
  bloc TEXT NOT NULL,
  code TEXT NOT NULL,
  change TEXT NOT NULL CHECK (change IN ('joined', 'left')),
  year INTEGER NOT NULL,
  status TEXT NOT NULL CHECK (status IN ('published', 'pending')),
  sources TEXT NOT NULL,
  found INTEGER NOT NULL,
  agreed INTEGER,
  checked INTEGER NOT NULL,
  PRIMARY KEY (bloc, code, change, year)
);
CREATE TABLE bloc_checks (
  bloc TEXT PRIMARY KEY,
  checked INTEGER NOT NULL,
  official TEXT NOT NULL CHECK (official IN ('read', 'unreadable'))
);
