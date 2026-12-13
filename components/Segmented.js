import React from 'react';
import { ToggleButton, ToggleButtonGroup } from '@mui/material';
import { C } from '../brand';

// A small either/or switch, styled like the ones on the records pages.
export default function Segmented({ label, value, onChange, options, sx }) {
  return (
    <ToggleButtonGroup size="small" exclusive value={value} onChange={(_, v) => v && onChange(v)} aria-label={label} sx={{ maxWidth: '100%', overflowX: 'auto', scrollbarWidth: 'none', '&::-webkit-scrollbar': { display: 'none' }, '& .MuiToggleButton-root': { flexShrink: 0, whiteSpace: 'nowrap', color: 'rgba(255,255,255,0.78)', borderColor: 'rgba(255,255,255,0.2)', fontWeight: 700, px: 2, textTransform: 'none', '&.Mui-selected, &.Mui-selected:hover': { color: '#06101c', backgroundColor: C.skyLight } }, ...sx }}>
      {options.map(([key, text]) => <ToggleButton key={key} value={key}>{text}</ToggleButton>)}
    </ToggleButtonGroup>
  );
}
