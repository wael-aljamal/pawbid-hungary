// PawBid public browser configuration.
//
// Portable own-server mode is preferred for self-hosting:
// set apiBaseUrl to Wael's PawBid API, for example "https://api.example.com".
// When apiBaseUrl is set, the frontend uses the portable Node API and PostgreSQL.
//
// Hosted mode below uses the public Supabase publishable client key.
// This is a public browser key protected by Row Level Security.
// Never add a service-role key, database password or any other secret here.
window.PAWBID_CONFIG = {
  apiBaseUrl: "",
  supabaseUrl: "https://iwozmbzwyeccmcjhwrxh.supabase.co",
  supabaseAnonKey: "sb_publishable_MqD5Jk2D0aPG_lWABH7PJg_ZBRHHQcL"
};
