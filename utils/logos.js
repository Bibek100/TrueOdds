// ESPN publishes a second set of NFL logos drawn for dark backgrounds.
export const onDark = (url) => (url ? url.replace('/teamlogos/nfl/500/', '/teamlogos/nfl/500-dark/') : url);
