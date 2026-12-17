import React from 'react';
import { ToggleButton, ToggleButtonGroup } from '@mui/material';
import { C } from '../brand';

// A small either/or switch, styled like the ones on the records pages. With
// multiple, value is a list and at least one option stays on.
export default function Segmented({ label, value, onChange, options, sx, multiple = false }) {
  return (
    <ToggleButtonGroup size="small" exclusive={!multiple} value={value} onChange={(_, v) => (multiple ? v.length > 0 : v) && onChange(v)} aria-label={label} sx={{ maxWidth: '100%', overflowX: 'auto', scrollbarWidth: 'none', '&::-webkit-scrollbar': { display: 'none' }, '& .MuiToggleButton-root': { flexShrink: 0, whiteSpace: 'nowrap', color: 'rgba(255,255,255,0.78)', borderColor: 'rgba(255,255,255,0.2)', fontWeight: 700, px: 2, textTransform: 'none', '&.Mui-selected, &.Mui-selected:hover': { color: '#06101c', backgroundColor: C.skyLight } }, ...sx }}>
      {options.map(([key, text]) => <ToggleButton key={key} value={key}>{text}</ToggleButton>)}
    </ToggleButtonGroup>
  );
}
