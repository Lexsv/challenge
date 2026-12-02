import { expect,it } from 'vitest';
import { csvCell } from './knowledge-query-history';
it('escapes CSV fields and neutralizes spreadsheet formulas',()=>{
 expect(csvCell('=1+1')).toBe('"\'=1+1"');
 expect(csvCell('  @SUM(A1)')).toBe('"\'  @SUM(A1)"');
 expect(csvCell('a,"b"')).toBe('"a,""b"""');
 expect(csvCell(null)).toBe('""');
});
