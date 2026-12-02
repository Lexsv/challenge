import { useCallback, useEffect, useRef, useState } from "react";
import { Alert, Box, Button, Collapse, Stack, Table, TableBody, TableCell, TableContainer, TableHead, TableRow, Tooltip, Typography, useMediaQuery } from "@mui/material";
import CheckCircleOutline from "@mui/icons-material/CheckCircleOutline";
import CancelOutlined from "@mui/icons-material/CancelOutlined";
import HelpOutline from "@mui/icons-material/HelpOutline";
import { AnswerMarkdown } from "./answer-markdown";
import { retrievalModeLabel } from "./knowledge-rag-config";

export type HistoryRecord = {
  id: string;
  started_at: number;
  status: string;
  request: { question: string; enabled: boolean; retrievalMode?: "vector" | "lexical" | null };
  result?: { answer?: string | null; error?: string | null } | null;
};
const pageSize = 20;
export const executionNumber = (offset: number, index: number) => offset + index + 1;
export const historyPageUrl = (offset: number) => `/api/knowledge/query-history?limit=${pageSize}&offset=${offset}&sort=timestamp&direction=asc`;

function ExpandableCell({ text, open, markdown, id }: {text:string;open:boolean;markdown?:boolean;id?:string}) {
  const reduced = useMediaQuery("(prefers-reduced-motion: reduce)");
  return <Box sx={{position:"relative", minWidth:0}} id={id}>
    <Collapse in={open} collapsedSize={21} timeout={reduced ? 0 : 250}>
      <Box aria-hidden={!open} inert={!open} sx={{whiteSpace:"pre-wrap",overflowWrap:"anywhere",visibility:open ? "visible" : "hidden"}}>
        {markdown ? <AnswerMarkdown text={text}/> : <Typography variant="body2" sx={{whiteSpace:"pre-wrap",overflowWrap:"anywhere"}}>{text}</Typography>}
      </Box>
    </Collapse>
    {!open && <Typography variant="body2" title={text} sx={{position:"absolute",inset:0,bgcolor:"transparent",overflow:"hidden",textOverflow:"ellipsis",whiteSpace:"nowrap",height:21}}>{text}</Typography>}
  </Box>;
}

export function HistoryTable({ rows, offset, expanded, onToggle }: {
  rows: HistoryRecord[]; offset: number; expanded: string | null; onToggle: (id: string) => void;
}) {
  return <TableContainer sx={{ bgcolor: "background.paper" }}>
    <Table size="small" aria-label="Query history" sx={{ tableLayout: "fixed", "& th": { fontWeight: 700, bgcolor: "action.hover", color: "text.primary" }, "& td,& th": { py: .75, borderColor: "divider" } }}>
      <colgroup><col style={{width:80}} /><col /><col /><col style={{width:72}} /></colgroup>
      <TableHead><TableRow><TableCell>Number</TableCell><TableCell>Question</TableCell><TableCell>Answer</TableCell><TableCell align="center">RAG</TableCell></TableRow></TableHead>
      <TableBody>{rows.map((row,index) => {
        const known = row.request.enabled === true || row.request.enabled === false;
        const title = !known ? "RAG state unavailable" : row.request.enabled ? "RAG enabled · " + retrievalModeLabel(row.request) : "RAG disabled";
        const answer = row.result?.answer ?? "Unavailable";
        const isOpen = expanded === row.id;
        return <TableRow key={row.id} hover tabIndex={0} aria-label={`Toggle answer for request ${executionNumber(offset,index)}`} aria-expanded={isOpen} aria-controls={`history-answer-${row.id}`}
            onClick={() => onToggle(row.id)} onKeyDown={e => { if(e.target===e.currentTarget && (e.key==="Enter" || e.key===" ")) {e.preventDefault();onToggle(row.id);} }}
            sx={{cursor:"pointer", "& td":{verticalAlign:"top"}, "&:focus-visible": {outline:2,outlineColor:"primary.main",outlineOffset:-2}}}>
            <TableCell>{executionNumber(offset,index)}</TableCell>
            <TableCell><ExpandableCell text={row.request.question} open={isOpen} markdown/></TableCell>
            <TableCell><ExpandableCell id={`history-answer-${row.id}`} text={answer} open={isOpen} markdown/></TableCell>
            <TableCell align="center"><Tooltip title={title}><Box component="span" role="img" aria-label={title} sx={{display:"inline-flex"}}>{!known ? <HelpOutline color="disabled" fontSize="small"/> : row.request.enabled ? <CheckCircleOutline color="success" fontSize="small"/> : <CancelOutlined color="error" fontSize="small"/>}</Box></Tooltip>{known && row.request.enabled && <Typography variant="caption" display="block">{retrievalModeLabel(row.request)}</Typography>}</TableCell>
          </TableRow>;
      })}</TableBody>
    </Table>
  </TableContainer>;
}

export function SimpleQueryHistory() {
  const [rows,setRows]=useState<HistoryRecord[]>([]), [offset,setOffset]=useState(0), [total,setTotal]=useState(0), [loading,setLoading]=useState(true), [error,setError]=useState(""), [expanded,setExpanded]=useState<string|null>(null);
  const sequence=useRef(0);
  const load=useCallback(async (next:number) => {
    const serial=++sequence.current; setLoading(true);
    try { const response=await fetch(historyPageUrl(next),{headers:{"X-Day18-UI":"knowledge"},cache:"no-store"}); if(!response.ok) throw Error("Query history is unavailable.");
      const data=await response.json() as {items:HistoryRecord[];total:number}; if(serial!==sequence.current)return;
      setRows(data.items); setTotal(data.total); setOffset(next); setExpanded(null); setError("");
    } catch(e) {if(serial===sequence.current)setError(e instanceof Error?e.message:"Query history is unavailable.");}
    finally {if(serial===sequence.current)setLoading(false);}
  },[]);
  useEffect(()=>{void load(0);return()=>{sequence.current++;};},[load]);
  return <Stack spacing={1}>
    {error && <Alert severity="error">{error}</Alert>}
    {loading && !rows.length && <Typography role="status">Loading history…</Typography>}
    {!loading && !error && !rows.length && <Typography color="text.secondary">No recorded executions.</Typography>}
    {!!rows.length && <HistoryTable rows={rows} offset={offset} expanded={expanded} onToggle={id=>setExpanded(current=>current===id?null:id)}/>}
    <Stack direction="row" alignItems="center" spacing={1}>
      <Button disabled={loading||offset===0} onClick={()=>void load(Math.max(0,offset-pageSize))}>Previous page</Button>
      <Typography variant="caption">{loading&&!rows.length?"Loading…":total?`${offset+1}–${Math.min(offset+rows.length,total)} of ${total}`:"0 executions"}</Typography>
      <Button disabled={loading||offset+rows.length>=total} onClick={()=>void load(offset+rows.length)}>Next page</Button>
    </Stack>
  </Stack>;
}
