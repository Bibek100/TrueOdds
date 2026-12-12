// Visitor counting with GoatCounter (no cookies, no personal data). It does
// nothing until REACT_APP_GOATCOUNTER holds the site code chosen at sign-up,
// for example "trueodds" for trueodds.goatcounter.com.
const CODE = process.env.REACT_APP_GOATCOUNTER;

export function startAnalytics() {
  if (!CODE || typeof document === 'undefined') return;
  const path = () => `${window.location.pathname}${window.location.hash.replace(/^#/, '') || '/'}`;
  // Pages are addressed after the #, so each one is counted by hand.
  window.goatcounter = { no_onload: true };
  const script = document.createElement('script');
  script.async = true;
  script.src = 'https://gc.zgo.at/count.js';
  script.dataset.goatcounter = `https://${CODE}.goatcounter.com/count`;
  script.onload = () => {
    window.goatcounter.count({ path: path() });
    window.addEventListener('hashchange', () => window.goatcounter.count({ path: path() }));
  };
  document.head.appendChild(script);
}
