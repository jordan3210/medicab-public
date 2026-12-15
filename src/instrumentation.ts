// Exécuté au démarrage du serveur Next : fixe le fuseau horaire avant toute requête.
export function register() {
  process.env.TZ = process.env.APP_TZ || "Africa/Casablanca";
}
