import React from 'react';
import { Box, Typography } from '@mui/material';
import { C } from '../brand';
import { getNflDivisions } from '../services/espn';
import { darkLogo } from '../utils/logos';

// Every NFL team under its division, best record first. If the standings are
// not available the teams are listed A to Z instead.
export default function NflTeams({ teams, onPick }) {
  const [divisions, setDivisions] = React.useState(null);
  React.useEffect(() => {
    let cancelled = false;
    getNflDivisions().then((d) => { if (!cancelled) setDivisions(d); }).catch(() => {});
    return () => { cancelled = true; };
  }, []);
  const byId = new Map(teams.map((t) => [String(t.id), t]));
  const complete = divisions && divisions.flatMap((d) => d.teams).filter((t) => byId.has(t.id)).length === teams.length;
  const groups = complete ? divisions : [{ name: null, teams: [...teams].sort((a, b) => a.name.localeCompare(b.name)).map((t) => ({ id: String(t.id), record: '' })) }];
  if (!teams.length) return null;

  return (
    <Box component="section" sx={{ mb: 5 }}>
      <Typography variant="h4" component="h2" sx={{ color: C.text, fontWeight: 800, letterSpacing: '-0.025em', fontSize: { xs: '1.6rem', md: '2.1rem' } }}>Teams</Typography>
      <Typography sx={{ color: C.muted, mt: 0.5, mb: 2.5 }}>Open a team to see its next game, win chance and week-by-week stats.</Typography>
      <Box sx={{ display: 'grid', gap: 2, gridTemplateColumns: complete ? { xs: '1fr', sm: 'repeat(2, 1fr)', lg: 'repeat(4, 1fr)' } : '1fr' }}>
        {groups.map((g) => (
          <Box key={g.name || 'all'} sx={{ p: 1.5, borderRadius: 3, backgroundColor: C.surface, border: `1px solid ${C.line}` }}>
            {g.name && <Typography component="h3" sx={{ color: C.muted, fontWeight: 700, fontSize: '0.88rem', px: 1, pt: 0.5, pb: 1 }}>{g.name}</Typography>}
            <Box sx={complete ? undefined : { display: 'grid', gridTemplateColumns: { xs: '1fr', sm: 'repeat(2, 1fr)', md: 'repeat(4, 1fr)' } }}>
              {g.teams.map(({ id, record }) => {
                const team = byId.get(id);
                return (
                  <Box key={id} component="button" type="button" onClick={() => onPick(team)} sx={{ display: 'flex', alignItems: 'center', gap: 1.25, width: '100%', px: 1, py: 0.9, border: 0, borderRadius: 2, background: 'none', color: C.text, font: 'inherit', textAlign: 'left', cursor: 'pointer', '&:hover, &:focus-visible': { backgroundColor: 'rgba(74,155,220,0.18)', outline: 'none' } }}>
                    <Box component="img" {...darkLogo(team.logo)} alt="" loading="lazy" sx={{ width: 36, height: 36, objectFit: 'contain', flexShrink: 0 }} />
                    <Typography noWrap sx={{ flex: 1, minWidth: 0, fontWeight: 700, fontSize: '0.9rem' }}>{team.name}</Typography>
                    <Typography sx={{ color: C.muted, fontSize: '0.88rem', fontWeight: 600, fontVariantNumeric: 'tabular-nums' }}>{record}</Typography>
                  </Box>
                );
              })}
            </Box>
          </Box>
        ))}
      </Box>
    </Box>
  );
}
