// ESPN publishes a second set of team badges drawn for dark backgrounds. A few
// clubs have none, so the image goes back to the normal badge when it is missing.
export const darkLogo = (url) => ({
  src: url ? url.replace(/\/teamlogos\/(nfl|soccer)\/500\//, '/teamlogos/$1/500-dark/') : url,
  onError: (e) => { if (url && e.currentTarget.src !== url) e.currentTarget.src = url; },
});
