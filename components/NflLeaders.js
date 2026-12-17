import React from 'react';
import { Box, Typography } from '@mui/material';
import { C } from '../brand';
import { getNflLeaders } from '../services/espn';
import { darkLogo } from '../utils/logos';
import Segmented from './Segmented';
import { usePlayer } from './PlayerProfile';

const fmt = (v) => (v % 1 ? v.toFixed(1) : v.toLocaleString('en-US'));
const num = { fontVariantNumeric: 'tabular-nums' };

function Team({ team, abbr }) {
  return (
    <Box component="span" sx={{ display: 'inline-flex', alignItems: 'center', gap: 0.5, color: C.muted, fontSize: '0.8rem', fontWeight: 600 }}>
      {team?.logo && <Box component="img" {...darkLogo(team.logo)} alt="" loading="lazy" sx={{ width: 16, height: 16, objectFit: 'contain' }} />}
      {team?.abbreviation || abbr}
    </Box>
  );
}

function LeaderCard({ list, count, byId, onPick }) {
  const [first, ...rest] = list.rows.slice(0, count);
  const openPlayer = usePlayer();
  const open = (row) => openPlayer({ id: row.id, name: row.name, sport: 'nfl' });
  const rowButton = { display: 'flex', alignItems: 'center', width: '100%', border: 0, background: 'none', color: C.text, font: 'inherit', textAlign: 'left', cursor: 'pointer', '&:hover, &:focus-visible': { backgroundColor: 'rgba(74,155,220,0.14)', outline: 'none' } };
  return (
    <Box sx={{ borderRadius: 3, backgroundColor: C.surface, border: `1px solid ${C.line}`, overflow: 'hidden', minWidth: 0 }}>
      <Typography component="h3" sx={{ color: C.muted, fontWeight: 700, fontSize: '0.88rem', px: 2, pt: 1.5 }}>{list.label}</Typography>
      <Box component="button" type="button" onClick={() => open(first)} aria-label={`${first.name}, ${fmt(first.value)} ${list.label.toLowerCase()}. Open player profile`} sx={{ ...rowButton, gap: 1.5, px: 2, pt: 1, pb: 1.5 }}>
        <Box sx={{ width: 68, height: 68, flexShrink: 0, borderRadius: '50%', overflow: 'hidden', backgroundColor: C.raised, border: `1px solid ${C.lineStrong}` }}>
          {first.photo && <Box component="img" src={first.photo} alt="" loading="lazy" onError={(e) => { e.currentTarget.style.display = 'none'; }} sx={{ width: '100%', height: '100%', objectFit: 'cover', objectPosition: 'top' }} />}
        </Box>
        <Box sx={{ flex: 1, minWidth: 0 }}>
          <Typography noWrap sx={{ fontWeight: 800, fontSize: '1.05rem', lineHeight: 1.25 }}>{first.name}</Typography>
          <Team team={byId.get(first.teamId)} abbr={first.teamAbbr} />
        </Box>
        <Typography sx={{ ...num, fontWeight: 800, fontSize: '1.9rem', letterSpacing: '-0.02em', lineHeight: 1 }}>{fmt(first.value)}</Typography>
      </Box>
      <Box component="ol" start={2} sx={{ listStyle: 'none', m: 0, p: 0 }}>
        {rest.map((row, i) => (
          <Box component="li" key={row.id} sx={{ borderTop: `1px solid ${C.line}` }}>
            <Box component="button" type="button" onClick={() => open(row)} sx={{ ...rowButton, position: 'relative', gap: 1.25, px: 2, py: 0.85 }}>
              {/* A thin bar shows how close this player is to the leader. */}
              <Box aria-hidden sx={{ position: 'absolute', left: 0, bottom: 0, height: 2, width: `${Math.max(0, Math.min(100, (row.value / first.value) * 100))}%`, backgroundColor: C.sky, opacity: 0.55, borderRadius: '0 2px 2px 0' }} />
              <Typography sx={{ ...num, width: 18, color: C.muted, fontSize: '0.82rem', fontWeight: 700 }}>{i + 2}</Typography>
              <Typography noWrap sx={{ flex: 1, minWidth: 0, fontWeight: 600, fontSize: '0.9rem' }}>{row.name}</Typography>
              <Team team={byId.get(row.teamId)} abbr={row.teamAbbr} />
              <Typography sx={{ ...num, minWidth: 48, textAlign: 'right', fontWeight: 700, fontSize: '0.92rem' }}>{fmt(row.value)}</Typography>
            </Box>
          </Box>
        ))}
      </Box>
    </Box>
  );
}

// This season's player leaders, straight on the page: offence, defence and scoring.
export default function NflLeaders({ teams, onPick }) {
  const [data, setData] = React.useState(null);
  const [group, setGroup] = React.useState('Offence');
  const [all, setAll] = React.useState(false);
  React.useEffect(() => {
    let cancelled = false;
    getNflLeaders().then((d) => { if (!cancelled) setData(d); }).catch(() => {});
    return () => { cancelled = true; };
  }, []);
  if (!data?.lists.length) return null;
  const byId = new Map(teams.map((t) => [String(t.id), t]));
  const groups = [...new Set(data.lists.map((l) => l.group))];
  const shown = data.lists.filter((l) => l.group === (groups.includes(group) ? group : groups[0]));

  return (
    <Box component="section" sx={{ mb: 5 }}>
      <Box sx={{ display: 'flex', alignItems: 'flex-end', flexWrap: 'wrap', gap: 2, mb: 2.5 }}>
        <Box sx={{ flex: '1 1 320px' }}>
          <Typography variant="h4" component="h2" sx={{ color: C.text, fontWeight: 800, letterSpacing: '-0.025em', fontSize: { xs: '1.6rem', md: '2.1rem' } }}>Season leaders</Typography>
          <Typography sx={{ color: C.muted, mt: 0.5 }}>The best players of the {data.season ? `${data.season} ` : ''}season so far, across every team.</Typography>
        </Box>
        {groups.length > 1 && <Segmented label="Kind of stat" value={group} onChange={setGroup} options={groups.map((g) => [g, g])} />}
      </Box>
      <Box sx={{ display: 'grid', gap: 2, alignItems: 'start', gridTemplateColumns: { xs: '1fr', sm: 'repeat(2, minmax(0, 1fr))', lg: 'repeat(3, minmax(0, 1fr))' } }}>
        {shown.map((list) => <LeaderCard key={list.key} list={list} count={all ? 10 : 5} byId={byId} onPick={onPick} />)}
      </Box>
      <Box sx={{ display: 'flex', alignItems: 'center', flexWrap: 'wrap', gap: 2, mt: 2 }}>
        {shown.some((l) => l.rows.length > 5) && (
          <Box component="button" type="button" onClick={() => setAll(!all)} aria-expanded={all} sx={{ px: 2, py: 0.9, borderRadius: 2, border: `1px solid ${C.lineStrong}`, background: 'none', color: C.text, font: 'inherit', fontSize: '0.88rem', fontWeight: 700, cursor: 'pointer', '&:hover': { borderColor: C.skyLight, backgroundColor: 'rgba(124,192,242,0.14)' } }}>
            {all ? 'Show top 5' : 'Show top 10'}
          </Box>
        )}
        <Typography sx={{ color: C.muted, fontSize: '0.8rem' }}>Season totals from ESPN. Pick a player to open their team.</Typography>
      </Box>
    </Box>
  );
}
