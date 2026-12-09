// Twitter (X) stats above the tweets: four stat tiles, same look as the Instagram ones.
// The numbers are monthly totals, written here by hand.
(function () {
  const tiles = document.getElementById("x-tiles");
  if (!tiles) return;
  const MONTHS = [
    { label: "Aug",     posts: 72, replies: 102, impressions: 135000,  likes: 3258, bookmarks: 45 },
    { label: "Sep",     posts: 63, replies: 237, impressions: 1590000, likes: 4490, bookmarks: 388 },
    { label: "Oct",     posts: 60, replies: 84,  impressions: 135000,  likes: 1859, bookmarks: 419 },
    { label: "Nov",     posts: 43, replies: 53,  impressions: 47000,   likes: 990,  bookmarks: 62 },
    { label: "Dec 1–7", posts: 15, replies: 30,  impressions: 85000,   likes: 852,  bookmarks: 192 },
  ];
  const total = (k) => MONTHS.reduce((t, m) => t + m[k], 0);
  const full = (n) => Math.round(n).toLocaleString("en-US");
  const short = (n) => (n >= 1e6 ? (n / 1e6).toFixed(2).replace(/\.?0+$/, "") + "M" : full(n));
  [
    ["Impressions", short(total("impressions"))],
    ["Likes", full(total("likes"))],
    ["Bookmarks", full(total("bookmarks"))],
    ["Posts + replies", full(total("posts") + total("replies"))],
  ].forEach(([label, value]) => {
    const d = document.createElement("div");
    d.className = "tile";
    d.innerHTML = '<span class="tile-label"></span><span class="tile-value"></span><span class="tile-sub">since Aug</span>';
    d.children[0].textContent = label;
    d.children[1].textContent = value;
    tiles.appendChild(d);
  });
})();
