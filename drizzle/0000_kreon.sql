CREATE TABLE IF NOT EXISTS studio (
  id INTEGER PRIMARY KEY,
  config TEXT NOT NULL,
  rev INTEGER NOT NULL
);
--> statement-breakpoint
CREATE TABLE IF NOT EXISTS quotes (
  id TEXT PRIMARY KEY,
  created TEXT NOT NULL,
  name TEXT NOT NULL,
  contact TEXT NOT NULL,
  notes TEXT NOT NULL,
  items TEXT NOT NULL,
  status TEXT NOT NULL DEFAULT 'Nueva'
);
--> statement-breakpoint
CREATE TABLE IF NOT EXISTS events (
  day TEXT NOT NULL,
  event TEXT NOT NULL,
  total INTEGER NOT NULL DEFAULT 0,
  PRIMARY KEY (day, event)
);
