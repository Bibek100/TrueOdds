import React from 'react';
import { Accordion, AccordionSummary, AccordionDetails } from '@mui/material';
import { C } from '../brand';
import { PlayerName } from './PlayerProfile';
import { ExpandMore } from '@mui/icons-material';
import {
  Card, CardContent, Typography, Box, Table, TableBody,
  TableRow, TableCell, TableHead
} from '@mui/material';

const PlayerWeeklyProgression = ({ weeklyData, teamName }) => {
  // Collect all unique players and their weekly stats
  const collectPlayerStats = () => {
    const players = {};

    weeklyData.forEach(week => {
      // Passing
      week.passing?.forEach(p => {
        if (!players['Passing ' + p.name]) {
          players['Passing ' + p.name] = {
            name: p.name,
            id: p.id,
            type: 'Passing',
            yards: {},
            tds: {}
          };
        }
        players['Passing ' + p.name].yards[week.week] = p.yards || 0;
        players['Passing ' + p.name].tds[week.week] = p.td || 0;
      });

      // Rushing
      week.rushing?.forEach(p => {
        if (!players['Rushing ' + p.name]) {
          players['Rushing ' + p.name] = {
            name: p.name,
            id: p.id,
            type: 'Rushing',
            yards: {},
            tds: {}
          };
        }
        players['Rushing ' + p.name].yards[week.week] = p.yards || 0;
        players['Rushing ' + p.name].tds[week.week] = p.td || 0;
      });

      // Receiving
      week.receiving?.forEach(p => {
        if (!players['Receiving ' + p.name]) {
          players['Receiving ' + p.name] = {
            name: p.name,
            id: p.id,
            type: 'Receiving',
            yards: {},
            tds: {}
          };
        }
        players['Receiving ' + p.name].yards[week.week] = p.yards || 0;
        players['Receiving ' + p.name].tds[week.week] = p.td || 0;
      });
    });

    return Object.values(players);
  };

  const players = collectPlayerStats();
  // Only include weeks with completed games
  const completedWeeks = weeklyData
    .filter(w => w.gameStatus === 'post' || w.result) // Only completed games
    .map(w => w.week);
  const allWeeks = [...new Set(completedWeeks)].sort((a, b) => a - b);

  // Filter out players who have too many weeks with 0 TDs
  const filteredPlayers = players.filter(player => {
    const tdValues = allWeeks.map(week => player.tds[week] || 0);
    const totalTDs = tdValues.reduce((sum, val) => sum + val, 0);
    const weeksWithTDs = tdValues.filter(td => td > 0).length;

    // Only show players who have at least some TD production
    // OR if they're a QB (passing) with significant yards
    if (player.type === 'Passing') {
      return totalTDs > 0; // Show QBs who threw at least 1 TD
    }

    // For RBs and WRs, only show if they have TDs in at least 2 weeks OR total TDs >= 2
    return weeksWithTDs >= 2 || totalTDs >= 2;
  });

  if (filteredPlayers.length === 0) return null;

  return (
    <Accordion disableGutters elevation={0} sx={{ mt: 4, borderRadius: '12px !important', backgroundColor: C.surface, border: `1px solid ${C.line}`, '&:before': { display: 'none' } }}>
      <AccordionSummary expandIcon={<ExpandMore />} sx={{ px: 3 }}>
        <Box>
          <Typography variant="h6" sx={{ fontWeight: 700 }}>Player numbers, week by week</Typography>
          <Typography variant="body2" color="text.secondary">Yards in every game for the regular scorers, with touchdowns in green underneath.</Typography>
        </Box>
      </AccordionSummary>
      <AccordionDetails sx={{ px: 3, pb: 3 }}>

        <Box sx={{ overflowX: 'auto' }}>
          <Table size="small" sx={{ '& .MuiTableCell-root': { px: 0.75 }, '& tbody tr:last-of-type .MuiTableCell-root': { borderBottom: 0 } }}>
            <TableHead>
              <TableRow>
                <TableCell sx={{ position: 'sticky', left: 0, zIndex: 1, backgroundColor: C.surface, color: C.muted, minWidth: 130 }}>Player</TableCell>
                {allWeeks.map(week => <TableCell key={week} align="right" title={`Week ${week}`} sx={{ color: C.muted, minWidth: 44 }}>W{week}</TableCell>)}
                <TableCell align="right" sx={{ fontWeight: 700, minWidth: 60 }}>Total</TableCell>
              </TableRow>
            </TableHead>
            <TableBody>
              {filteredPlayers.map(player => {
                const total = (values) => allWeeks.reduce((sum, week) => sum + (Number(values[week]) || 0), 0);
                const cell = (yards, tds, strong) => (
                  <>
                    <Box component="span" sx={{ display: 'block', fontWeight: strong ? 800 : 500, color: yards || strong ? C.text : C.faint }}>{yards ?? '–'}</Box>
                    <Box component="span" sx={{ display: 'block', minHeight: '1.2em', fontSize: '0.74rem', fontWeight: 700, color: C.good, whiteSpace: 'nowrap' }}>{Number(tds) > 0 ? `${tds} TD` : ''}</Box>
                  </>
                );
                return (
                  <TableRow key={`${player.type} ${player.name}`} sx={{ '& .MuiTableCell-root': { verticalAlign: 'top', fontVariantNumeric: 'tabular-nums' } }}>
                    <TableCell sx={{ position: 'sticky', left: 0, zIndex: 1, backgroundColor: C.surface, fontWeight: 700 }}>
                      <PlayerName id={player.id} name={player.name} sport="nfl" />
                      <Typography variant="caption" sx={{ display: 'block', color: 'text.secondary' }}>{player.type}</Typography>
                    </TableCell>
                    {allWeeks.map(week => <TableCell key={week} align="right">{cell(player.yards[week], player.tds[week])}</TableCell>)}
                    <TableCell align="right">{cell(total(player.yards).toLocaleString('en-US'), total(player.tds), true)}</TableCell>
                  </TableRow>
                );
              })}
            </TableBody>
          </Table>
        </Box>
      </AccordionDetails>
    </Accordion>
  );
};

export default PlayerWeeklyProgression;
