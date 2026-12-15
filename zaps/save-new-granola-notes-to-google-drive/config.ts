// This zap's settings. Each "REPLACE_…" value is set per person before deploying; its comment says how to get it.
// The other values are defaults you can change.

export const GRANOLA_API_KEY = "REPLACE_GRANOLA_API_KEY"; // Ask the user to create a personal API key in the Granola desktop app (Settings, Connectors, API keys) with the Personal notes scope. Granola's Business and Enterprise plans include API access; anyone who can read the workflow's source can read the key.
export const DRIVE_FOLDER_ID = "REPLACE_DRIVE_FOLDER_ID"; // Ask the user which Google Drive folder should hold the Markdown files, then look up its ID with their google-drive connection.

// Each run reads the notes that changed in this many minutes. It matches the hourly trigger in triggers/every-hour.ts; change both together.
export const WINDOW_MINUTES = 60;
// A note counts as new only if its meeting started within this many hours, so an older note edited today isn't saved again.
export const LOOKBACK_HOURS = 48;
// Characters of transcript written per note. A longer transcript is cut from the end.
export const MAX_TRANSCRIPT_CHARS = 120000;
// Prepended to each Drive file name so duplicates are easy to spot in the folder.
export const FILENAME_PREFIX = "[granola] ";
