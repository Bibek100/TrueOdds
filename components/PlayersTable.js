import React from "react";
import { Table, TableHead, TableBody, TableRow, TableCell, Typography } from "@mui/material";
import { C } from "../brand";
import { PlayerName } from "./PlayerProfile";

const PlayersTable = ({ data, statType }) => (
  <Table size="small" sx={{
    '& .MuiTableCell-root': { px: 0.75 },
    '& tr > *:first-of-type': { pl: 0 },
    '& tr > *:not(:first-of-type)': { textAlign: 'right', width: 56, fontVariantNumeric: 'tabular-nums' },
    '& thead .MuiTableCell-root': { color: C.muted, fontWeight: 600, fontSize: '0.78rem' },
    '& tbody tr:last-of-type .MuiTableCell-root': { borderBottom: 0 }
  }}>
    <TableHead>
      <TableRow>
        <TableCell sx={{ fontWeight: 'bold' }}>Player</TableCell>
        <TableCell sx={{ fontWeight: 'bold' }}>Yards</TableCell>
        <TableCell sx={{ fontWeight: 'bold' }}>TD</TableCell>
      </TableRow>
    </TableHead>
    <TableBody>
      {data.length === 0 ? (
        <TableRow>
          <TableCell colSpan={3} align="center" sx={{ color: C.muted }}>-</TableCell>
        </TableRow>
      ) : (
        data.map((player, idx) => (
          <TableRow key={player.name + statType + idx}>
            <TableCell>
              <Typography sx={{ fontSize: '0.92rem', fontWeight: player.td > 0 ? 700 : 400 }}>
                <PlayerName id={player.id} name={player.name} sport="nfl" />
              </Typography>
            </TableCell>
            <TableCell>{player.yards}</TableCell>
            <TableCell sx={{ 
              fontWeight: player.td > 0 ? 700 : 400, 
              color: player.td > 0 ? C.good : undefined 
            }}>
              {player.td}
            </TableCell>
          </TableRow>
        ))
      )}
    </TableBody>
  </Table>
);

export default PlayersTable;
