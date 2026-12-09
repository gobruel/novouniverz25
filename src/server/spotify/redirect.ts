/** Endereço de volta cadastrado no app do Spotify (loopback; o Spotify não aceita "localhost"). */
export const SPOTIFY_REDIRECT_URI = process.env.SPOTIFY_REDIRECT_URI ?? "http://127.0.0.1:3000/api/spotify/callback";
