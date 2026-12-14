// Gold shine. Elements opt in with dataSet={{ gold: '...' }}.
const FOIL = 'linear-gradient(105deg,#8a6a2a 0%,#c9a14a 30%,#f7e7b0 48%,#c9a14a 66%,#8a6a2a 100%)';
const GOLD = `
[data-gold="text"]{background-image:${FOIL};background-size:220% 100%;-webkit-background-clip:text;background-clip:text;color:transparent!important;animation:foil 6s linear infinite}
[data-gold="line"]{background-image:${FOIL};background-size:220% 100%;animation:foil 6s linear infinite}
[data-gold="button"]{background-image:linear-gradient(105deg,#b8903c 0%,#e6c877 35%,#fbefc4 50%,#e6c877 65%,#b8903c 100%);background-size:220% 100%;border-color:#c9a14a!important;transition:background-position .7s,box-shadow .3s}
[data-gold="button"]:hover{background-position:100% 0;box-shadow:0 6px 18px rgba(176,141,79,.45)}
[data-gold="frame"]{box-shadow:0 0 0 1px rgba(201,161,74,.55);transition:box-shadow .35s,transform .35s}
[data-gold="frame"]:hover{box-shadow:0 0 0 2px #c9a14a,0 10px 26px rgba(176,141,79,.35);transform:translateY(-3px)}
@keyframes foil{from{background-position:220% 0}to{background-position:-220% 0}}
@media (prefers-reduced-motion:reduce){[data-gold]{animation:none!important;transition:none!important}}
`;

export function loadFonts() {
  if (typeof document === 'undefined' || document.getElementById('shop-fonts')) return;
  const link = document.createElement('link');
  link.id = 'shop-fonts';
  link.rel = 'stylesheet';
  link.href = 'https://fonts.googleapis.com/css2?family=Cormorant+Garamond:ital,wght@0,400;0,500;0,600;1,500&family=Jost:wght@300;400;500&display=swap';
  document.head.appendChild(link);
  const style = document.createElement('style');
  style.textContent = GOLD;
  document.head.appendChild(style);
}
