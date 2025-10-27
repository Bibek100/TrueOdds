import React from "react";
import { Table, TableHead, TableBody, TableRow, TableCell, Typography } from "@mui/material";

const PlayersTable = ({ data, statType }) => (
  <Table size="small" sx={{
    mb: 2,
    border: '1px solid #eee',
    borderRadius: 1,
    background: statType ? '#fcfcfc' : undefined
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
          <TableCell colSpan={3} align="center" sx={{ color: "#aaa" }}>-</TableCell>
        </TableRow>
      ) : (
        data.map((player, idx) => (
          <TableRow key={player.name + statType + idx}>
            <TableCell>
              <Typography sx={{ fontWeight: player.td > 0 ? 700 : 400 }}>
                {player.name}
              </Typography>
            </TableCell>
            <TableCell>{player.yards}</TableCell>
            <TableCell sx={{ 
              fontWeight: player.td > 0 ? 700 : 400, 
              color: player.td > 0 ? "#388e3c" : undefined 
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
