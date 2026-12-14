import React from 'react';
import { Box, Typography } from '@mui/material';
import { C } from '../brand';
import { darkLogo } from '../utils/logos';
import { nflHalf, nflRound, uclHalves, uclRound } from '../utils/playoffs';
import Bracket from './Bracket';
import Segmented from './Segmented';

const VIEWS = [['bracket', 'Bracket'], ['list', 'Match list']];
const note = { color: C.muted, fontSize: '0.8rem', mt: 1.5 };

const card = { borderRadius: 3, backgroundColor: C.surface, border: `1px solid ${C.line}`, overflow: 'hidden', minWidth: 0 };
const small = { color: C.muted, fontSize: '0.78rem', fontWeight: 600 };

function Heading({ title, view, onView, children }) {
  return (
    <Box sx={{ display: 'flex', alignItems: 'flex-end', flexWrap: 'wrap', gap: 2, mb: 2.5 }}>
      <Box sx={{ flex: '1 1 320px' }}>
      <Typography variant="h4" component="h2" sx={{ color: C.text, fontWeight: 800, letterSpacing: '-0.025em', fontSize: { xs: '1.6rem', md: '2.1rem' } }}>{title}</Typography>
      <Typography sx={{ color: C.muted, mt: 0.5, maxWidth: 720 }}>{children}</Typography>
      </Box>
      <Segmented label="Playoff view" value={view} onChange={onView} options={VIEWS} />
    </Box>
  );
}

function TeamRow({ place, team, note, onPick }) {
  return (
    <Box component="button" type="button" onClick={() => onPick(team)} sx={{ display: 'flex', alignItems: 'center', gap: 1.1, width: '100%', minWidth: 0, px: 1.5, py: 0.8, border: 0, background: 'none', color: C.text, font: 'inherit', textAlign: 'left', cursor: 'pointer', '&:hover, &:focus-visible': { backgroundColor: 'rgba(74,155,220,0.14)', outline: 'none' } }}>
      <Typography component="span" sx={{ width: 20, flexShrink: 0, color: C.skyLight, fontWeight: 800, fontSize: '0.86rem', fontVariantNumeric: 'tabular-nums' }}>{place}</Typography>
      <Box component="img" {...darkLogo(team.logo)} alt="" loading="lazy" sx={{ width: 28, height: 28, objectFit: 'contain', flexShrink: 0 }} />
      <Typography component="span" noWrap sx={{ flex: 1, minWidth: 0, fontWeight: 700, fontSize: '0.92rem' }}>{team.name}</Typography>
      {note && <Typography component="span" sx={{ ...small, flexShrink: 0, fontVariantNumeric: 'tabular-nums' }}>{note}</Typography>}
    </Box>
  );
}

const Versus = () => (
  <Box aria-hidden sx={{ display: 'flex', alignItems: 'center', gap: 1, px: 1.5 }}>
    <Box sx={{ flex: 1, height: '1px', backgroundColor: C.line }} /><Typography sx={small}>v</Typography><Box sx={{ flex: 1, height: '1px', backgroundColor: C.line }} />
  </Box>
);

// conferences: [{ name, teams: [{ id, seed, record }] }]
export function NflPlayoffRound({ conferences, byId, onPick }) {
  const [view, setView] = React.useState('bracket');
  const rounds = conferences.map((c) => ({ name: c.name, round: nflRound(c.teams) }));
  if (rounds.some((r) => !r.round)) return null;
  const row = (t) => <TeamRow place={t.seed} team={byId.get(t.id)} note={t.record} onPick={onPick} />;
  return (
    <Box component="section" sx={{ mb: 5 }}>
      <Heading title="Possible playoffs" view={view} onView={setView}>The playoffs if the season ended today, with the higher place at home. This changes with every result until the regular season is over.</Heading>
      {view === 'bracket' && (
        <>
          <Bracket
            halves={conferences.map((c) => nflHalf(c.name, c.teams.map((t) => ({ ...t, ...byId.get(t.id), seed: t.seed })), (t) => t.name.split(' ').pop()))}
            rounds={['First round', 'Second round', 'Conference final']}
            final={{ name: 'Super Bowl', slots: conferences.map((c) => ({ text: `${c.name} champion` })) }}
            width={150}
            gap={16}
            onPick={(t) => onPick(byId.get(t.id))}
          />
          <Typography sx={note}>The 1st team skips the first round, then always meets the lowest-placed team left. The lines show the case where the better-placed teams win, so they can change.</Typography>
        </>
      )}
      <Box sx={{ display: view === 'list' ? 'grid' : 'none', gap: 3 }}>
        {rounds.map(({ name, round }) => (
          <Box key={name}>
            <Typography component="h3" sx={{ color: C.text, fontWeight: 800, mb: 1 }}>{name}</Typography>
            <Box sx={{ display: 'grid', gap: 1.5, gridTemplateColumns: { xs: '1fr', sm: 'repeat(2, minmax(0, 1fr))', lg: 'repeat(4, minmax(0, 1fr))' } }}>
              <Box sx={{ ...card, borderColor: C.sky, display: 'flex', flexDirection: 'column', py: 0.75 }}>
                {row(round.rests)}
                <Typography sx={{ ...small, px: 1.5, pb: 0.75, mt: 'auto' }}>Rests this round, then hosts the lowest-placed team still in.</Typography>
              </Box>
              {round.games.map((g) => <Box key={g.home.seed} sx={{ ...card, py: 0.75 }}>{row(g.home)}<Versus />{row(g.away)}</Box>)}
            </Box>
          </Box>
        ))}
      </Box>
    </Box>
  );
}

export function UclPlayoffRound({ teams, onPick }) {
  const [view, setView] = React.useState('bracket');
  const played = teams.map((t) => t.table?.played || 0);
  const groups = uclRound(teams);
  if (!groups || !Math.max(...played)) return null;
  const over = Math.min(...played) >= 8; // the league phase is eight matches each
  const row = (t) => <TeamRow key={t.id} place={t.table.position} team={t} note={`${t.table.points} pts`} onPick={(x) => onPick(x.id)} />;
  return (
    <Box component="section" sx={{ mb: 5, mt: 1 }}>
      <Heading title="Possible knockout rounds" view={view} onView={setView}>{over ? 'From the final league places.' : 'If the league phase ended today.'} Places 9 to 24 play two matches for a spot in the last 16, where the top eight are waiting.</Heading>
      {view === 'bracket' && (
        <>
          <Bracket halves={uclHalves(teams)} rounds={['Play-off', 'Last 16', 'Quarter-final', 'Semi-final']} final={{ name: 'Final', slots: [{ text: 'Not known yet' }, { text: 'Not known yet' }] }} width={114} gap={14} onPick={(t) => onPick(t.id)} />
          <Typography sx={note}>One possible draw. UEFA's draw can swap neighbouring places, such as 1 with 2 or 15 with 16. The match list shows everyone each team could meet.</Typography>
        </>
      )}
      <Box sx={{ display: view === 'list' ? 'grid' : 'none', gap: 2, gridTemplateColumns: { xs: '1fr', md: 'repeat(2, minmax(0, 1fr))' } }}>
        {groups.map((g) => (
          <Box key={g.seeded[0].id} sx={card}>
            <Box sx={{ display: 'grid', gridTemplateColumns: { xs: '1fr', sm: 'minmax(0, 1fr) 24px minmax(0, 1fr)' }, alignItems: 'center', py: 1 }}>
              <Box sx={{ minWidth: 0 }}><Typography sx={{ ...small, px: 1.5, pb: 0.25 }}>Seeded, second match at home</Typography>{g.seeded.map(row)}</Box>
              <Typography aria-hidden sx={{ ...small, textAlign: 'center', py: { xs: 0.25, sm: 0 } }}>v</Typography>
              <Box sx={{ minWidth: 0 }}><Typography sx={{ ...small, px: 1.5, pb: 0.25 }}>Unseeded</Typography>{g.unseeded.map(row)}</Box>
            </Box>
            <Box sx={{ borderTop: `1px solid ${C.line}`, backgroundColor: C.raised, py: 1 }}>
              <Typography sx={{ ...small, px: 1.5 }}>In the last 16, each winner plays one of these</Typography>
              <Box sx={{ display: 'grid', gridTemplateColumns: { xs: '1fr', sm: 'minmax(0, 1fr) 24px minmax(0, 1fr)' } }}>{row(g.waiting[0])}<Box sx={{ display: { xs: 'none', sm: 'block' } }} />{row(g.waiting[1])}</Box>
            </Box>
          </Box>
        ))}
      </Box>
      <Typography sx={{ ...note, mt: view === 'list' ? 1.5 : 0.5 }}>Worked out from the table, using UEFA's pairing of places. The real pairs are set by UEFA's draw after the last league match.</Typography>
    </Box>
  );
}
