import React from 'react';
import { Box, Typography } from '@mui/material';
import { C } from '../brand';
import { getNflDivisions } from '../services/espn';
import { darkLogo } from '../utils/logos';
import Segmented from './Segmented';
import { NflPlayoffRound } from './PlayoffRound';

const num = { fontVariantNumeric: 'tabular-nums', whiteSpace: 'nowrap' };
const panel = { borderRadius: 3, backgroundColor: C.surface, border: `1px solid ${C.line}`, overflow: 'hidden' };
const cell = { px: 0.75, py: 1, textAlign: 'right', fontSize: '0.88rem', ...num };
const head = { ...cell, py: 0.9, color: C.muted, fontWeight: 600, fontSize: '0.76rem' };
// Columns that are dropped on narrow screens, so the team name always fits.
const wide = { display: { xs: 'none', sm: 'table-cell' } };
const rowSx = { cursor: 'pointer', borderTop: `1px solid ${C.line}`, '&:hover, &:focus-within': { backgroundColor: 'rgba(74,155,220,0.14)' } };

const signed = (n) => (n > 0 ? `+${n}` : String(n));
const status = (t) => (t.clincher === 'e' ? 'Out' : t.clincher ? 'Clinched' : null);

function TeamCell({ team, tag, onPick }) {
  return (
    <Box component="th" scope="row" sx={{ py: 0.6, pl: 1.5, pr: 0.5, textAlign: 'left', fontWeight: 'inherit', maxWidth: 0 }}>
      <Box component="button" type="button" onClick={(e) => { e.stopPropagation(); onPick(team); }} sx={{ display: 'flex', alignItems: 'center', gap: 1.1, width: '100%', minWidth: 0, p: 0, border: 0, background: 'none', color: C.text, font: 'inherit', textAlign: 'left', cursor: 'pointer', '&:focus-visible': { outline: `2px solid ${C.skyLight}`, outlineOffset: 2, borderRadius: 1 } }}>
        <Box component="img" {...darkLogo(team.logo)} alt="" loading="lazy" sx={{ width: 30, height: 30, objectFit: 'contain', flexShrink: 0 }} />
        <Typography noWrap sx={{ minWidth: 0, fontWeight: 700, fontSize: '0.9rem' }}>{team.name}</Typography>
        {tag && <Box component="span" sx={{ display: { xs: 'none', sm: 'inline' }, flexShrink: 0, px: 0.75, py: 0.15, borderRadius: 1, border: `1px solid ${C.line}`, color: C.muted, fontSize: '0.7rem', fontWeight: 700 }}>{tag}</Box>}
      </Box>
    </Box>
  );
}

function DivisionTable({ division, byId, onPick }) {
  const ties = division.teams.some((t) => t.ties > 0);
  return (
    <Box sx={panel}>
      <Box component="table" sx={{ width: '100%', tableLayout: 'fixed', borderCollapse: 'collapse', color: C.text }}>
        <thead>
          <tr>
            <Box component="th" scope="col" sx={{ ...head, textAlign: 'left', pl: 1.5, color: C.text, fontSize: '0.88rem', fontWeight: 800 }}>{division.name}</Box>
            <Box component="th" scope="col" sx={{ ...head, width: { xs: 30, sm: 36 } }}><abbr title="Wins">W</abbr></Box>
            <Box component="th" scope="col" sx={{ ...head, width: { xs: 28, sm: 34 } }}><abbr title="Losses">L</abbr></Box>
            {ties && <Box component="th" scope="col" sx={{ ...head, width: 26 }}><abbr title="Ties">T</abbr></Box>}
            <Box component="th" scope="col" sx={{ ...head, ...wide, width: 48 }}><abbr title="Share of games won">Pct</abbr></Box>
            <Box component="th" scope="col" sx={{ ...head, ...wide, width: 42 }}><abbr title="Points scored">PF</abbr></Box>
            <Box component="th" scope="col" sx={{ ...head, ...wide, width: 42 }}><abbr title="Points allowed">PA</abbr></Box>
            <Box component="th" scope="col" sx={{ ...head, width: { xs: 46, sm: 54 } }}><abbr title="Points scored minus points allowed">Diff</abbr></Box>
            <Box component="th" scope="col" sx={{ ...head, pr: { xs: 1.25, sm: 1.5 }, width: { xs: 40, sm: 52 } }}><abbr title="Current run of wins or losses">Run</abbr></Box>
          </tr>
        </thead>
        <tbody>
          {division.teams.map((t, i) => {
            const team = byId.get(t.id);
            return (
              <Box component="tr" key={t.id} onClick={() => onPick(team)} sx={rowSx}>
                <TeamCell team={team} tag={status(t)} onPick={onPick} />
                <Box component="td" sx={{ ...cell, fontWeight: 700 }}>{t.wins}</Box>
                <Box component="td" sx={{ ...cell, fontWeight: 700 }}>{t.losses}</Box>
                {ties && <Box component="td" sx={cell}>{t.ties}</Box>}
                <Box component="td" sx={{ ...cell, ...wide, color: C.muted }}>{t.pctText}</Box>
                <Box component="td" sx={{ ...cell, ...wide, color: C.muted }}>{t.pointsFor}</Box>
                <Box component="td" sx={{ ...cell, ...wide, color: C.muted }}>{t.pointsAgainst}</Box>
                <Box component="td" sx={{ ...cell, fontWeight: 600, color: t.diff < 0 ? C.muted : C.text }}>{signed(t.diff)}</Box>
                <Box component="td" sx={{ ...cell, pr: 1.5, color: i === 0 ? C.text : C.muted }}>{t.streak}</Box>
              </Box>
            );
          })}
        </tbody>
      </Box>
    </Box>
  );
}

// One conference in playoff order: the seven places, then everyone chasing.
function SeedTable({ name, teams, byId, onPick }) {
  const row = (t) => {
    const team = byId.get(t.id);
    const place = t.clincher === 'e' ? 'Out' : t.seed <= 4 ? <><Box component="span" sx={{ display: { xs: 'none', sm: 'inline' } }}>Division </Box><Box component="span" sx={{ textTransform: { xs: 'capitalize', sm: 'none' } }}>leader</Box></> : t.seed <= 7 ? 'Wild card' : 'Chasing';
    return (
      <Box component="tr" key={t.id} onClick={() => onPick(team)} sx={{ ...rowSx, opacity: t.clincher === 'e' ? 0.6 : 1 }}>
        <Box component="td" sx={{ ...cell, pl: 1.5, pr: 0, width: 34, textAlign: 'left', fontWeight: 800, color: t.seed <= 7 ? C.skyLight : C.muted }}>{t.seed}</Box>
        <TeamCell team={team} onPick={onPick} />
        <Box component="td" sx={{ ...cell, fontWeight: 700 }}>{t.record}</Box>
        <Box component="td" sx={{ ...cell, ...wide, color: C.muted }}>{t.streak}</Box>
        <Box component="td" sx={{ ...cell, pr: 1.5, color: t.seed <= 7 ? C.text : C.muted }}>{place}</Box>
      </Box>
    );
  };
  return (
    <Box sx={panel}>
      <Box component="table" sx={{ width: '100%', tableLayout: 'fixed', borderCollapse: 'collapse', color: C.text }}>
        <thead>
          <tr>
            <Box component="th" scope="col" sx={{ ...head, width: 40, textAlign: 'left', pl: 1.5, pr: 0, color: C.text, fontSize: '0.88rem', fontWeight: 800 }}>{name}</Box>
            <td />
            <Box component="th" scope="col" sx={{ ...head, width: 66 }}>Record</Box>
            <Box component="th" scope="col" sx={{ ...head, ...wide, width: 44 }}>Run</Box>
            <Box component="th" scope="col" sx={{ ...head, pr: 1.5, width: { xs: 84, sm: 124 } }}>Place</Box>
          </tr>
        </thead>
        <tbody>
          {teams.filter((t) => t.seed <= 7).map(row)}
          {/* Four cells wide, not five: the Run column is hidden on phones, and a wider cell would add an empty column there. */}
          <Box component="tr" sx={{ borderTop: `2px solid ${C.sky}` }}><Box component="td" colSpan={4} sx={{ px: 1.5, py: 0.6, color: C.muted, fontSize: '0.76rem', fontWeight: 600 }}>Outside the playoff places</Box></Box>
          {teams.filter((t) => t.seed > 7).map(row)}
        </tbody>
      </Box>
    </Box>
  );
}

// NFL standings: by division with the full record, or each conference in
// playoff order. If the standings are not available the teams are listed A to Z.
export default function NflTeams({ teams, onPick }) {
  const [divisions, setDivisions] = React.useState(null);
  const [view, setView] = React.useState('division');
  React.useEffect(() => {
    let cancelled = false;
    getNflDivisions().then((d) => { if (!cancelled) setDivisions(d); }).catch(() => {});
    return () => { cancelled = true; };
  }, []);
  if (!teams.length) return null;
  const byId = new Map(teams.map((t) => [String(t.id), t]));
  const complete = divisions && divisions.flatMap((d) => d.teams).filter((t) => byId.has(t.id)).length === teams.length;
  const conferences = complete ? [...new Set(divisions.map((d) => d.conference))] : [];
  const seeded = complete && divisions.every((d) => d.teams.every((t) => t.seed < 99));

  return (
    <>
    <Box component="section" sx={{ mb: 5 }}>
      <Box sx={{ display: 'flex', alignItems: 'flex-end', flexWrap: 'wrap', gap: 2, mb: 2.5 }}>
        <Box sx={{ flex: '1 1 320px' }}>
          <Typography variant="h4" component="h2" sx={{ color: C.text, fontWeight: 800, letterSpacing: '-0.025em', fontSize: { xs: '1.6rem', md: '2.1rem' } }}>{complete ? 'Standings' : 'Teams'}</Typography>
          <Typography sx={{ color: C.muted, mt: 0.5 }}>
            {complete && view === 'playoffs' ? 'How the playoffs would line up if the season ended today. Seven teams from each conference go through.' : 'Open a team to see its next game, win chance and week-by-week stats.'}
          </Typography>
        </Box>
        {seeded && <Segmented label="Standings view" value={view} onChange={setView} options={[['division', 'By division'], ['playoffs', 'Playoff picture']]} />}
      </Box>

      {!complete && (
        <Box sx={{ ...panel, p: 1.5, display: 'grid', gridTemplateColumns: { xs: '1fr', sm: 'repeat(2, 1fr)', md: 'repeat(4, 1fr)' } }}>
          {[...teams].sort((a, b) => a.name.localeCompare(b.name)).map((team) => (
            <Box key={team.id} component="button" type="button" onClick={() => onPick(team)} sx={{ display: 'flex', alignItems: 'center', gap: 1.25, px: 1, py: 0.9, border: 0, borderRadius: 2, background: 'none', color: C.text, font: 'inherit', textAlign: 'left', cursor: 'pointer', '&:hover, &:focus-visible': { backgroundColor: 'rgba(74,155,220,0.18)', outline: 'none' } }}>
              <Box component="img" {...darkLogo(team.logo)} alt="" loading="lazy" sx={{ width: 36, height: 36, objectFit: 'contain', flexShrink: 0 }} />
              <Typography noWrap sx={{ fontWeight: 700, fontSize: '0.9rem' }}>{team.name}</Typography>
            </Box>
          ))}
        </Box>
      )}

      {complete && (
        <Box sx={{ display: 'grid', gap: 2, alignItems: 'start', gridTemplateColumns: { xs: '1fr', md: 'repeat(2, minmax(0, 1fr))' } }}>
          {conferences.map((conference) => {
            const own = divisions.filter((d) => d.conference === conference);
            return (
              <Box key={conference} sx={{ display: 'grid', gap: 2, minWidth: 0 }}>
                {view === 'playoffs' && seeded
                  ? <SeedTable name={conference} teams={own.flatMap((d) => d.teams).sort((a, b) => a.seed - b.seed)} byId={byId} onPick={onPick} />
                  : own.map((d) => <DivisionTable key={d.name} division={d} byId={byId} onPick={onPick} />)}
              </Box>
            );
          })}
        </Box>
      )}
      {complete && <Typography sx={{ color: C.muted, fontSize: '0.8rem', mt: 1.5 }}>Standings from ESPN, updated after every game.{divisions.some((d) => d.teams.some((t) => t.clincher)) ? ' Teams marked “Out” can no longer reach the playoffs.' : ''}</Typography>}
    </Box>
    {seeded && <NflPlayoffRound conferences={conferences.map((name) => ({ name, teams: divisions.filter((d) => d.conference === name).flatMap((d) => d.teams) }))} byId={byId} onPick={onPick} />}
    </>
  );
}
