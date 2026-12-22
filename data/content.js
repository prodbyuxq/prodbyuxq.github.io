/* ====== EDIT ONLY THIS FILE TO ADD YOUR CONTENT ======
   1) Upload your .mp3 / .wav files to assets/audio/beats/ or assets/audio/loops/
   2) Add one line to the matching array below.
   3) Drum kit covers go in assets/covers/ (square jpg/png).
   Optional: set "wallpaper" to your own image (e.g. "assets/wallpaper.jpg").
   ==================================================== */
window.CONTENT = {
  site: {
    name: "prodbyuxq",
    wallpaper: "assets/wallpaper.jpg"   // optional; falls back to the built-in wallpaper
  },

  /* Every external link on the site lives here. */
  links: {
    youtube:    { label: "YouTube",     url: "https://youtube.com/@prodbyuxq" },
    instagram:  { label: "Instagram",   url: "https://instagram.com/prodbyuxq" },
    traktrain:  { label: "Traktrain",   url: "https://traktrain.com/prodbyuxq",   icon: "assets/icons/traktrain.png" },   // optional: icon: "assets/icons/traktrain.png"
    email:      { label: "Email",       url: "mailto:xavi33figueroa@gmail.com" },
    spotify:    { label: "Spotify",     url: "https://open.spotify.com/artist/1Pr7WPYDepwu6wEsD1mjwR?si=h1wHzwlHS_62lkWwhB5CfA" },
    appleMusic: { label: "Apple Music", url: "https://music.apple.com/us/artist/prod-uxq/1796065506" }
  },

  beats: [
    { title: "Beat 01", file: "assets/audio/beats/beat01.mp3", info: "140 BPM · Am" },
    { title: "Beat 02", file: "assets/audio/beats/beat02.mp3", info: "135 BPM · Fm" }
  ],
  loops: [
    { title: "Loop 01", file: "assets/audio/loops/loop01.mp3", info: "128 BPM · Cm" },
    { title: "Loop 02", file: "assets/audio/loops/loop02.mp3", info: "140 BPM · Gm" }
  ],
  drumkits: [
    { title: "Drum Kit Vol. 1", desc: "Kicks, snares and hi-hats, ready to drag into your DAW.",
      cover: "assets/covers/kit1.jpg", url: "https://traktrain.com/prodbyuxq" },
    { title: "Drum Kit Vol. 2", desc: "One-shots and percussion for trap and ambient.",
      cover: "assets/covers/kit2.jpg", url: "https://traktrain.com/prodbyuxq" }
  ]
};
