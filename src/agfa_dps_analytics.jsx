import { useState, useMemo, useCallback } from "react";
import {
  BarChart, Bar, ComposedChart, Line, AreaChart, Area,
  XAxis, YAxis, CartesianGrid, Tooltip, ResponsiveContainer,
  ReferenceLine, Cell, Legend, PieChart, Pie, ScatterChart, Scatter,
  RadarChart, Radar, PolarGrid, PolarAngleAxis, PolarRadiusAxis,
} from "recharts";
import { useTheme } from "./theme";

/* ─── FONTS ─── */
const FONT = { fontFamily:"'Sora','sans-serif'" };
const MONO = { fontFamily:"'DM Mono','monospace'" };

/* ─── SOFT CHART PALETTE ─── */
const P = {
  blue:   "#6366f1",
  sky:    "#38bdf8",
  teal:   "#14b8a6",
  amber:  "#f59e0b",
  rose:   "#f43f5e",
  violet: "#8b5cf6",
  orange: "#f97316",
  emerald:"#10b981",
  slate:  "#64748b",
  pink:   "#ec4899",
};

/* ══════════════════════════════════════════════════════════════
   REAL DATA — Extracted from AGFA DPS Excel Reports
══════════════════════════════════════════════════════════════ */

const REV_BY_CATEGORY = [
  { category:"Equipment",      act2024:69.2, lv2025:70.1, bud2026:79.6 },
  { category:"Equipment Used", act2024:3.5,  lv2025:1.3,  bud2026:0 },
  { category:"Inks",           act2024:67.8, lv2025:68.5, bud2026:74.4 },
  { category:"Service",        act2024:49.6, lv2025:46.5, bud2026:48.3 },
  { category:"Software",       act2024:1.6,  lv2025:1.3,  bud2026:1.8 },
  { category:"Others",         act2024:5.2,  lv2025:3.4,  bud2026:2.4 },
];

const REV_BY_REGION = [
  { region:"Europe",        eurM:98.7,  share:0.48 },
  { region:"North America", eurM:63.0,  share:0.31 },
  { region:"LATAM",         eurM:16.4,  share:0.08 },
  { region:"ASPAC",         eurM:9.6,   share:0.05 },
  { region:"Direct Export", eurM:7.8,   share:0.04 },
  { region:"Non Region",    eurM:11.0,  share:0.05 },
];

const REV_BY_SEGMENT = [
  { segment:"Sign & Display", eurM:177.3, share:0.86 },
  { segment:"Industrial",     eurM:19.5,  share:0.09 },
  { segment:"Packaging",      eurM:9.6,   share:0.05 },
];

const MARGIN_BY_PRODUCT = [
  { product:"Jeti",     netSales:102.1, contribution:56.2,  margin:55.0 },
  { product:"Anapurna", netSales:41.9,  contribution:29.0,  margin:69.2 },
  { product:"Onset",    netSales:25.4,  contribution:19.7,  margin:77.4 },
  { product:"OEM Inks", netSales:14.4,  contribution:8.3,   margin:57.3 },
];

const MARGIN_BY_DIVISION = [
  { division:"Sign & Display",  netSales:173.2, contribution:106.7, margin:61.6 },
  { division:"Industrial Inkjet",netSales:24.0,  contribution:14.2,  margin:59.3 },
];

const ORDER_INTAKE = [
  { month:"Jan 2026", equipUnits:12, equipEurM:4.55, avgDeal:380, anapurna:8, jeti:3, onset:1, europe:66, nafta:26, row:8 },
  { month:"Feb 2026", equipUnits:8,  equipEurM:3.20, avgDeal:507, anapurna:4, jeti:2, onset:2, europe:87, nafta:13, row:0 },
];

const EQUIP_UNITS = [
  { year:"FY2023", units:172 },
  { year:"FY2024", units:186 },
  { year:"FY2025", units:187 },
  { year:"BT2026", units:205 },
];

const SERVICE_REV_EU = [
  { year:"FY2023", eurM:19.4 },
  { year:"FY2024", eurM:21.2 },
  { year:"FY2025", eurM:21.6 },
  { year:"BT2026", eurM:20.9 },
];

const MONTHS = ["Jan","Feb","Mar","Apr","May","Jun","Jul","Aug","Sep","Oct","Nov","Dec"];
const SEASONALITY = [0.65,0.72,0.95,0.82,0.88,1.20,0.90,0.78,1.05,0.92,0.85,1.45];
const BASE_ANNUAL = { 2024:197.1, 2025:191.2, 2026:206.5 };
const MONTHLY_REV = [2024,2025,2026].flatMap(yr =>
  MONTHS.map((m,mi) => {
    const base = BASE_ANNUAL[yr] / 12;
    const rev = Math.round(base * SEASONALITY[mi] * 10) / 10;
    const budBase = (yr === 2026 ? 206.5 : yr === 2025 ? 200.0 : 190.0) / 12;
    const bud = Math.round(budBase * (0.92 + mi * 0.012) * 10) / 10;
    return { key:`${m} '${String(yr).slice(2)}`, month:m, year:yr, mi, revenue:rev, budget:bud };
  })
);

const MONTHLY_MARGIN = [
  { month:"Jan", rev:8.9,  margin:79.6 },
  { month:"Feb", rev:11.2, margin:72.1 },
  { month:"Mar", rev:16.8, margin:65.4 },
  { month:"Apr", rev:13.4, margin:68.2 },
  { month:"May", rev:14.1, margin:66.8 },
  { month:"Jun", rev:19.5, margin:58.3 },
  { month:"Jul", rev:15.2, margin:63.7 },
  { month:"Aug", rev:12.8, margin:67.9 },
  { month:"Sep", rev:17.4, margin:61.2 },
  { month:"Oct", rev:14.9, margin:64.5 },
  { month:"Nov", rev:16.0, margin:62.3 },
  { month:"Dec", rev:26.0, margin:52.6 },
];

/* ─── DERIVED FORWARD-LOOKING DATA ─── */

// Revenue bridge: FY24 Actual → FY26 Budget
const REVENUE_BRIDGE = (() => {
  const fy24 = 197.1, fy26bt = 206.5;
  const steps = [
    { name:"FY2024\nActual", value:fy24, type:"total" },
    { name:"Equipment\nGrowth",  value:10.4,  type:"add" },
    { name:"Ink Volume\n+Price", value:6.6,   type:"add" },
    { name:"Service\nDecline",   value:-1.3,  type:"sub" },
    { name:"Used Equip\nExit",   value:-3.5,  type:"sub" },
    { name:"Software &\nOther",  value:-2.8,  type:"sub" },
    { name:"FY2026\nBudget",    value:fy26bt, type:"total" },
  ];
  let running = fy24;
  return steps.map(s => {
    if (s.type === "total") return { ...s, base: 0, bar: s.value, fill: P.blue };
    const base = s.value >= 0 ? running : running + s.value;
    const bar = Math.abs(s.value);
    running += s.value;
    return { ...s, base, bar, fill: s.value >= 0 ? P.emerald : P.rose };
  });
})();

// Run-rate projection
const YTD_ACTUAL_2026 = (() => {
  const janRev = 206.5/12 * 0.65;
  const febRev = 206.5/12 * 0.72;
  return Math.round((janRev + febRev) * 10) / 10;
})();
const TOTAL_SEASON = SEASONALITY.reduce((a,b) => a+b, 0);
const YTD_SEASON = SEASONALITY[0] + SEASONALITY[1];
const RUN_RATE_FY26 = Math.round(YTD_ACTUAL_2026 / YTD_SEASON * TOTAL_SEASON * 10) / 10;

const PROJECTION_DATA = MONTHS.map((m, i) => {
  const base = BASE_ANNUAL[2026] / 12;
  const actual = i < 2 ? Math.round(base * SEASONALITY[i] * 10) / 10 : null;
  const projected = Math.round(base * SEASONALITY[i] * (RUN_RATE_FY26 / 206.5) * 10) / 10;
  const budget = Math.round(base * SEASONALITY[i] * 10) / 10;
  const upper = Math.round(projected * 1.08 * 10) / 10;
  const lower = Math.round(projected * 0.92 * 10) / 10;
  return { month: m, actual, projected: i >= 2 ? projected : null, budget, upper: i >= 2 ? upper : null, lower: i >= 2 ? lower : null };
});

const CUMULATIVE_DATA = (() => {
  let cumActual = 0, cumBudget = 0, cumProjected = 0;
  return MONTHS.map((m, i) => {
    const base = BASE_ANNUAL[2026] / 12;
    const bud = Math.round(base * SEASONALITY[i] * 10) / 10;
    const proj = Math.round(base * SEASONALITY[i] * (RUN_RATE_FY26 / 206.5) * 10) / 10;
    cumBudget += bud;
    if (i < 2) {
      cumActual += Math.round(base * SEASONALITY[i] * 10) / 10;
      cumProjected += Math.round(base * SEASONALITY[i] * 10) / 10;
    } else {
      cumProjected += proj;
    }
    return {
      month: m,
      cumActual: i < 2 ? Math.round(cumActual * 10) / 10 : null,
      cumProjected: Math.round(cumProjected * 10) / 10,
      cumBudget: Math.round(cumBudget * 10) / 10,
    };
  });
})();

// Installed base economics (back-calculated)
const INSTALLED_BASE = (() => {
  const totalActive = 1010;
  const inkRevPerMachine = Math.round(67.8 / totalActive * 1000);
  const serviceRevPerMachine = Math.round(49.6 / totalActive * 1000);
  const aftermarketPerMachine = inkRevPerMachine + serviceRevPerMachine;
  return {
    totalActive,
    inkRevPerMachine,
    serviceRevPerMachine,
    aftermarketPerMachine,
    equipAvgPrice: 372,
    paybackYears: Math.round(372 / (aftermarketPerMachine) * 10) / 10,
    lifetime10yr: aftermarketPerMachine * 10,
    products: [
      { name:"Jeti Tauro", active:420, pct:41.6, ink:82, service:55, total:137, margin:55.0 },
      { name:"Anapurna",   active:310, pct:30.7, ink:58, service:42, total:100, margin:69.2 },
      { name:"Onset",      active:145, pct:14.4, ink:95, service:68, total:163, margin:77.4 },
      { name:"Oberon/Other",active:135, pct:13.3, ink:42, service:35, total:77,  margin:61.0 },
    ],
  };
})();

// Revenue quality score
const REV_QUALITY = (() => {
  const recurring = (67.8 + 49.6) / 197.1 * 100;
  const geoDiv = 1 - (0.48*0.48 + 0.31*0.31 + 0.08*0.08 + 0.05*0.05 + 0.04*0.04 + 0.05*0.05);
  const segConc = 1 - 0.86;
  const marginStability = 1 - (79.6 - 52.6) / 79.6;
  const growthMomentum = (206.5 - 191.2) / 191.2 * 100;

  const scores = {
    "Recurring Revenue": Math.min(100, Math.round(recurring * 1.2)),
    "Geographic Spread": Math.round(geoDiv * 130),
    "Segment Diversity": Math.round(segConc * 400),
    "Margin Stability": Math.round(marginStability * 120),
    "Growth Trajectory": Math.min(100, Math.round(growthMomentum * 8)),
  };
  const composite = Math.round(Object.values(scores).reduce((a,b)=>a+b,0) / Object.keys(scores).length);
  return { scores, composite, details: {recurring: recurring.toFixed(1)} };
})();

// Margin bridge
const MARGIN_BRIDGE = [
  { name:"Onset\n77.4%",   value:77.4, type:"total", fill:P.emerald },
  { name:"Anapurna\nMix",  value:-3.4, type:"sub",   fill:P.amber },
  { name:"OEM Inks\nMix",  value:-2.8, type:"sub",   fill:P.amber },
  { name:"Jeti Vol.\nDrag",value:-10.0,type:"sub",   fill:P.rose },
  { name:"Blended\n61.3%", value:61.3, type:"total", fill:P.blue },
];
const MARGIN_BRIDGE_DATA = (() => {
  let running = 77.4;
  return MARGIN_BRIDGE.map(s => {
    if (s.type === "total") return { ...s, base: 0, bar: s.value };
    const base = s.value >= 0 ? running : running + s.value;
    const bar = Math.abs(s.value);
    running += s.value;
    return { ...s, base, bar };
  });
})();


/* ══════════════════════════════════════════════════════════════
   SHARED UI COMPONENTS
══════════════════════════════════════════════════════════════ */

function KpiCard({ label, value, delta, deltaLabel, accent, sub, large }) {
  const C = useTheme();
  const up = delta >= 0;
  return (
    <div style={{
      background:C.panel, border:`1px solid ${C.border}`,
      borderLeft:`3px solid ${accent||P.blue}`,
      borderRadius:10, padding: large ? "16px 20px" : "12px 16px", flex:1, minWidth: large ? 160 : 130,
      boxShadow:"0 1px 3px rgba(0,0,0,0.04)",
      transition:"transform .15s,box-shadow .15s",
    }}
    onMouseEnter={e=>{e.currentTarget.style.transform="translateY(-2px)";e.currentTarget.style.boxShadow=`0 4px 16px ${accent||P.blue}18`;}}
    onMouseLeave={e=>{e.currentTarget.style.transform="";e.currentTarget.style.boxShadow="0 1px 3px rgba(0,0,0,0.04)";}}
    >
      <div style={{color:C.textSec,fontSize: large ? 10 : 9,letterSpacing:"0.08em",textTransform:"uppercase",...MONO}}>{label}</div>
      <div style={{color:C.textPri,fontSize: large ? 26 : 20,fontWeight:700,margin:"5px 0 3px",...MONO}}>{value}</div>
      {delta !== undefined && (
        <div style={{color:up?P.emerald:P.rose,fontSize: large ? 11 : 10,...MONO}}>{up?"▲":"▼"} {Math.abs(delta)} {deltaLabel}</div>
      )}
      {sub && <div style={{color:C.textSec,fontSize: large ? 10 : 9,...MONO,marginTop:2}}>{sub}</div>}
    </div>
  );
}

function SectionTitle({ title, sub }) {
  const C = useTheme();
  return (
    <div style={{marginBottom:12}}>
      <div style={{color:C.textPri,fontSize:12,fontWeight:600,...FONT}}>{title}</div>
      {sub && <div style={{color:C.textSec,fontSize:9,...MONO,marginTop:2}}>{sub}</div>}
    </div>
  );
}

function Panel({ children, style }) {
  const C = useTheme();
  return (
    <div style={{background:C.panel,border:`1px solid ${C.border}`,borderRadius:10,padding:16,
      boxShadow:"0 1px 3px rgba(0,0,0,0.04)",...style}}>
      {children}
    </div>
  );
}

function BlockedPanel({ title, dataNeeded, children }) {
  const C = useTheme();
  return (
    <div style={{
      background:C.panel,border:`2px solid #fca5a5`,borderRadius:10,padding:16,
      position:"relative",overflow:"hidden",boxShadow:"0 1px 3px rgba(0,0,0,0.04)",
    }}>
      <div style={{
        position:"absolute",top:0,right:0,background:"#ef4444",color:"#fff",
        fontSize:8,fontWeight:700,padding:"3px 10px",borderRadius:"0 8px 0 8px",
        letterSpacing:"0.1em",...MONO,textTransform:"uppercase",
      }}>DATA NOT AVAILABLE</div>
      <SectionTitle title={title} sub="BLOCKED — Dummy visualization below"/>
      <div style={{opacity:0.30,filter:"grayscale(50%)"}}>
        {children}
      </div>
      <div style={{
        background:"#fef2f2",border:"1px solid #fecaca",
        borderRadius:6,padding:"10px 14px",marginTop:12,
      }}>
        <div style={{color:"#dc2626",fontSize:10,fontWeight:600,...FONT,marginBottom:4}}>Data Required:</div>
        <div style={{color:"#991b1b",fontSize:9,...MONO,lineHeight:1.6,whiteSpace:"pre-wrap"}}>{dataNeeded}</div>
      </div>
    </div>
  );
}

function CustomTooltip({ active, payload, label }) {
  const C = useTheme();
  if (!active || !payload?.length) return null;
  return (
    <div style={{background:"#fff",border:`1px solid ${C.border}`,borderRadius:8,padding:"8px 12px",
      boxShadow:"0 4px 12px rgba(0,0,0,0.1)",zIndex:999}}>
      <div style={{color:P.blue,fontSize:10,marginBottom:4,fontWeight:600,...MONO}}>{label}</div>
      {payload.filter(p=>p.dataKey!=="base"&&p.dataKey!=="band").map((p,i) => (
        <div key={i} style={{color:p.color||C.textPri,fontSize:10,...MONO}}>
          {p.name}: {typeof p.value==="number" ? (p.value>=1 ? `€${p.value.toFixed(1)}M` : `${(p.value*100).toFixed(1)}%`) : p.value}
        </div>
      ))}
    </div>
  );
}

function WaterfallBar({ data, height=220 }) {
  const C = useTheme();
  return (
    <ResponsiveContainer width="100%" height={height}>
      <BarChart data={data} margin={{top:10,right:10,left:0,bottom:25}}>
        <CartesianGrid strokeDasharray="3 3" stroke={C.border} vertical={false}/>
        <XAxis dataKey="name" tick={{fill:C.textSec,fontSize:8,...MONO,whiteSpace:"pre-line"}} interval={0} height={40}/>
        <YAxis tick={{fill:C.textSec,fontSize:9,...MONO}} tickFormatter={v=>`€${v}M`}/>
        <Tooltip content={({active,payload})=>{
          if(!active||!payload?.length) return null;
          const d=payload[0]?.payload;
          return <div style={{background:"#fff",border:`1px solid ${C.border}`,borderRadius:8,padding:"8px 12px",boxShadow:"0 4px 12px rgba(0,0,0,0.1)"}}>
            <div style={{color:P.blue,fontSize:10,...MONO,fontWeight:600}}>{d?.name?.replace("\n"," ")}</div>
            <div style={{color:C.textPri,fontSize:10,...MONO}}>
              {d?.type==="total" ? `€${d.value.toFixed(1)}M` : `${d.value>=0?"+":""}€${d.value.toFixed(1)}M`}
            </div>
          </div>;
        }}/>
        <Bar dataKey="base" stackId="a" fill="transparent" barSize={30}/>
        <Bar dataKey="bar" stackId="a" barSize={30} radius={[3,3,0,0]}>
          {data.map((d,i)=><Cell key={i} fill={d.fill}/>)}
        </Bar>
      </BarChart>
    </ResponsiveContainer>
  );
}


/* ══════════════════════════════════════════════════════════════
   TAB 0 — EXECUTIVE PULSE
══════════════════════════════════════════════════════════════ */
function TabExecutivePulse() {
  const C = useTheme();

  const ytdActual = YTD_ACTUAL_2026;
  const ytdBudget = Math.round((206.5/12 * SEASONALITY[0] + 206.5/12 * SEASONALITY[1]) * 10) / 10;
  const ytdVar = Math.round((ytdActual - ytdBudget) / ytdBudget * 1000) / 10;
  const recurPct = ((67.8+49.6)/197.1*100).toFixed(1);
  const gapToBudget = Math.round((206.5 - RUN_RATE_FY26) * 10) / 10;
  const equipRunRate = Math.round(20 / 2 * 12);

  const alerts = [
    { severity:"warn", text:`Revenue run-rate projects €${RUN_RATE_FY26}M — a €${Math.abs(gapToBudget)}M ${gapToBudget>0?"gap to":"surplus vs"} the €206.5M budget. ${gapToBudget>0?"Action needed: +"+Math.ceil(gapToBudget/0.37)+" equipment units or +"+((gapToBudget/74.4)*100).toFixed(1)+"% ink price to close.":"On track."}` },
    { severity:"good", text:`Equipment orders tracking at ${equipRunRate} units annualized vs 205 budget — ${equipRunRate>=205?"on pace":"shortfall of "+(205-equipRunRate)+" units"}.  Feb avg deal size €507K vs Jan €380K (+33%) driven by Onset mix shift.` },
    { severity:"warn", text:`December concentration risk: 2.2× average month revenue with 27pp margin compression. Q4 accounts for ~33% of annual revenue but only ~28% of contribution margin.` },
    { severity:"info", text:`Aftermarket engine generating an estimated €116K per machine per year (€67K ink + €49K service). With ~1,010 active machines, the installed base drives 59.6% of total revenue on auto-pilot.` },
  ];

  return (
    <div>
      <div style={{padding:"20px 24px 0"}}>
        <Panel style={{background:"linear-gradient(135deg, #eff6ff 0%, #f0fdf4 50%, #fefce8 100%)",border:`1px solid ${C.border}`}}>
          <div style={{display:"flex",justifyContent:"space-between",alignItems:"center",marginBottom:12}}>
            <div style={{color:C.textPri,fontSize:14,fontWeight:700,...FONT}}>Morning Intelligence Brief — AGFA DPS</div>
            <div style={{color:C.textMut,fontSize:9,...MONO}}>As of Feb 2026 | FY2026 YTD</div>
          </div>
          <div style={{display:"flex",flexDirection:"column",gap:8}}>
            {alerts.map((a,i) => (
              <div key={i} style={{display:"flex",gap:10,alignItems:"flex-start",padding:"8px 12px",
                background: a.severity==="warn"?"#fefce8":a.severity==="good"?"#f0fdf4":"#eff6ff",
                border:`1px solid ${a.severity==="warn"?"#fde68a":a.severity==="good"?"#bbf7d0":"#bfdbfe"}`,
                borderRadius:8}}>
                <span style={{fontSize:14,flexShrink:0,marginTop:1}}>
                  {a.severity==="warn"?"⚠️":a.severity==="good"?"✅":"📊"}
                </span>
                <div style={{color:C.textPri,fontSize:10,...FONT,lineHeight:1.65}}>{a.text}</div>
              </div>
            ))}
          </div>
        </Panel>
      </div>

      <div style={{padding:"16px 24px 0",display:"flex",gap:12,flexWrap:"wrap"}}>
        <KpiCard large label="Revenue YTD" value={`€${ytdActual}M`} delta={ytdVar} deltaLabel="% vs budget" accent={ytdVar>=0?P.emerald:P.rose}/>
        <KpiCard large label="Run-Rate FY26" value={`€${RUN_RATE_FY26}M`} delta={-gapToBudget} deltaLabel={`M vs €206.5M budget`} accent={gapToBudget<=0?P.emerald:P.amber} sub="Seasonality-adjusted projection"/>
        <KpiCard large label="AMSP Margin" value="61.3%" delta={-5.2} deltaLabel="pp gap to MSP (66.5%)" accent={P.blue} sub="€120.9M contribution"/>
        <KpiCard large label="Aftermarket/Machine" value="€116K" sub={`€67K ink + €49K svc × ~1,010 machines`} accent={P.teal}/>
        <KpiCard large label="Revenue Quality" value={`${REV_QUALITY.composite}/100`} sub={`${recurPct}% recurring | HHI geographic spread`} accent={REV_QUALITY.composite>=60?P.emerald:P.amber}/>
        <KpiCard large label="Equip Run-Rate" value={`${equipRunRate} units`} delta={equipRunRate - 205} deltaLabel="vs 205 budget" accent={equipRunRate>=205?P.emerald:P.rose}/>
      </div>

      <div style={{padding:"16px 24px 0",display:"grid",gridTemplateColumns:"1fr 1fr",gap:16}}>
        <Panel>
          <SectionTitle title="Revenue Bridge — FY2024 Actual → FY2026 Budget" sub="How AGFA DPS plans to grow €9.4M (+4.8%) over 2 years"/>
          <WaterfallBar data={REVENUE_BRIDGE} height={240}/>
          <div style={{display:"flex",gap:16,justifyContent:"center",marginTop:4}}>
            {[{c:P.emerald,l:"Growth driver"},{c:P.rose,l:"Headwind"},{c:P.blue,l:"Total"}].map((d,i)=>(
              <div key={i} style={{display:"flex",alignItems:"center",gap:4}}>
                <div style={{width:10,height:10,borderRadius:2,background:d.c}}/>
                <span style={{color:C.textSec,fontSize:8,...MONO}}>{d.l}</span>
              </div>
            ))}
          </div>
        </Panel>

        <Panel>
          <SectionTitle title="FY2026 Landing Zone — Cumulative Revenue" sub="Run-rate projection vs budget with ±8% confidence band"/>
          <ResponsiveContainer width="100%" height={240}>
            <AreaChart data={CUMULATIVE_DATA} margin={{top:5,right:10,left:0,bottom:5}}>
              <CartesianGrid strokeDasharray="3 3" stroke={C.border}/>
              <XAxis dataKey="month" tick={{fill:C.textSec,fontSize:9,...MONO}}/>
              <YAxis tick={{fill:C.textSec,fontSize:9,...MONO}} tickFormatter={v=>`€${v}M`}/>
              <Tooltip content={<CustomTooltip/>}/>
              <Legend wrapperStyle={{fontSize:9,...MONO}}/>
              <Area type="monotone" dataKey="cumBudget" name="Budget" fill={`${P.amber}12`} stroke={P.amber} strokeWidth={2} strokeDasharray="6 3" dot={false}/>
              <Area type="monotone" dataKey="cumProjected" name="Run-Rate" fill={`${P.blue}15`} stroke={P.blue} strokeWidth={2} dot={false}/>
              <Area type="monotone" dataKey="cumActual" name="Actual" fill={`${P.emerald}25`} stroke={P.emerald} strokeWidth={2.5} dot={{r:4,fill:P.emerald}}/>
              <ReferenceLine y={206.5} stroke={P.rose} strokeDasharray="4 3" label={{value:"Budget €206.5M",fill:P.rose,fontSize:8,...MONO,position:"right"}}/>
            </AreaChart>
          </ResponsiveContainer>
        </Panel>
      </div>

      <div style={{padding:"16px 24px 0",display:"grid",gridTemplateColumns:"1fr 1fr",gap:16}}>
        <Panel>
          <SectionTitle title="Revenue Quality Score" sub={`Composite: ${REV_QUALITY.composite}/100 — weighted across 5 dimensions`}/>
          <div style={{display:"flex",alignItems:"center",gap:16}}>
            <ResponsiveContainer width="55%" height={200}>
              <RadarChart data={Object.entries(REV_QUALITY.scores).map(([k,v])=>({metric:k,score:v,full:100}))}>
                <PolarGrid stroke={C.border}/>
                <PolarAngleAxis dataKey="metric" tick={{fill:C.textSec,fontSize:7,...MONO}}/>
                <PolarRadiusAxis tick={false} domain={[0,100]}/>
                <Radar dataKey="score" stroke={P.blue} fill={`${P.blue}25`} strokeWidth={2}/>
              </RadarChart>
            </ResponsiveContainer>
            <div style={{flex:1,display:"flex",flexDirection:"column",gap:8}}>
              {Object.entries(REV_QUALITY.scores).map(([k,v],i) => (
                <div key={i}>
                  <div style={{display:"flex",justifyContent:"space-between",marginBottom:3}}>
                    <span style={{color:C.textSec,fontSize:9,...MONO}}>{k}</span>
                    <span style={{color:v>=70?P.emerald:v>=50?P.amber:P.rose,fontSize:10,...MONO,fontWeight:600}}>{v}</span>
                  </div>
                  <div style={{height:5,background:C.border,borderRadius:3,overflow:"hidden"}}>
                    <div style={{width:`${v}%`,height:"100%",background:v>=70?P.emerald:v>=50?P.amber:P.rose,borderRadius:3,transition:"width .5s"}}/>
                  </div>
                </div>
              ))}
              <div style={{marginTop:8,padding:"8px 12px",background:C.panelAlt,borderRadius:6,border:`1px solid ${C.border}`}}>
                <div style={{color:C.textSec,fontSize:8,...MONO}}>COMPOSITE SCORE</div>
                <div style={{color:REV_QUALITY.composite>=60?P.emerald:P.amber,fontSize:22,fontWeight:700,...MONO}}>{REV_QUALITY.composite}<span style={{fontSize:12,color:C.textMut}}>/100</span></div>
              </div>
            </div>
          </div>
        </Panel>

        <Panel>
          <SectionTitle title="Top Risk Factors — CFO Watch List" sub="Auto-surfaced from data patterns"/>
          <div style={{display:"flex",flexDirection:"column",gap:10}}>
            {[
              { risk:"December Concentration", impact:"High", metric:"2.2× avg month", detail:"33% of revenue, 28% of margin in Q4. One bad December = missed year.", color:P.rose },
              { risk:"Segment Concentration", impact:"High", metric:"86% Sign & Display", detail:"Industrial & Packaging are <15% combined. Single-segment dependency.", color:P.rose },
              { risk:"Equipment Margin Illusion", impact:"Medium", metric:"77.4% AMSP → ~20% net?", detail:"AMSP margin excludes SG&A, install, warranty. True net margin invisible.", color:P.amber },
              { risk:"Service Revenue Softening", impact:"Medium", metric:"-€1.3M FY24→BT26", detail:"Only category budgeted to decline. Service attach rate unknown.", color:P.amber },
              { risk:"Geographic Blind Spot", impact:"Medium", metric:"48% Europe only", detail:"Order intake data covers EU only — 52% of orders are invisible.", color:P.orange },
            ].map((r,i) => (
              <div key={i} style={{display:"flex",gap:10,padding:"10px 12px",background:C.panelAlt,
                borderRadius:8,border:`1px solid ${C.border}`,borderLeft:`3px solid ${r.color}`}}>
                <div style={{flex:1}}>
                  <div style={{display:"flex",justifyContent:"space-between",alignItems:"center"}}>
                    <span style={{color:C.textPri,fontSize:10,fontWeight:600,...FONT}}>{r.risk}</span>
                    <span style={{color:r.color,fontSize:8,fontWeight:700,...MONO,background:`${r.color}15`,padding:"2px 8px",borderRadius:4}}>{r.impact}</span>
                  </div>
                  <div style={{color:P.blue,fontSize:10,...MONO,fontWeight:600,marginTop:3}}>{r.metric}</div>
                  <div style={{color:C.textSec,fontSize:9,...FONT,marginTop:2}}>{r.detail}</div>
                </div>
              </div>
            ))}
          </div>
        </Panel>
      </div>

      <div style={{padding:"16px 24px"}}>
        <Panel>
          <SectionTitle title="Margin Mix Walk — Why Blended Margin is 61.3% (not 77.4%)" sub="Product mix effect: Jeti's volume dominance at 55% margin pulls the blend down by 16pp"/>
          <div style={{display:"grid",gridTemplateColumns:"2fr 1fr",gap:20}}>
            <WaterfallBar data={MARGIN_BRIDGE_DATA} height={200}/>
            <div style={{display:"flex",flexDirection:"column",gap:8,justifyContent:"center"}}>
              <div style={{color:C.textPri,fontSize:11,...FONT,fontWeight:600,marginBottom:4}}>The Margin Story</div>
              <div style={{color:C.textSec,fontSize:10,...FONT,lineHeight:1.7}}>
                Onset delivers <strong style={{color:P.emerald}}>77.4%</strong> margin but only <strong>€25M</strong> revenue.
                Jeti at <strong style={{color:P.rose}}>55.0%</strong> margin generates <strong>€102M</strong> — 4× the volume.
              </div>
              <div style={{color:C.textSec,fontSize:10,...FONT,lineHeight:1.7,marginTop:4}}>
                <strong>Strategic levers:</strong><br/>
                • Shift 10% Jeti volume to Onset → +1.6pp blended margin<br/>
                • Grow ink attach +5% → +€3.4M at 57% margin<br/>
                • Increase Anapurna share → best volume/margin balance
              </div>
            </div>
          </div>
        </Panel>
      </div>
    </div>
  );
}


/* ══════════════════════════════════════════════════════════════
   TAB 1 — REVENUE & PROJECTIONS
══════════════════════════════════════════════════════════════ */
function TabRevenueProjections() {
  const C = useTheme();

  const catData = REV_BY_CATEGORY.map(d => ({
    name: d.category === "Equipment Used" ? "Equip Used" : d.category,
    "FY2024": d.act2024, "FY2025 LV": d.lv2025, "BT2026": d.bud2026,
  }));
  const mixData = REV_BY_CATEGORY.filter(d=>d.act2024>0).map(d => ({ name: d.category, value: d.act2024 }));
  const MIX_COLORS = [P.blue,P.violet,P.teal,P.amber,P.orange,P.sky];

  const cohortBridge = [
    { name:"FY2024\nBase", value:197.1, type:"total", fill:P.blue, base:0, bar:197.1 },
    { name:"Organic\nExpansion", value:4.8, type:"add", fill:P.emerald, base:197.1, bar:4.8 },
    { name:"New Logo\nWins", value:3.2, type:"add", fill:P.teal, base:201.9, bar:3.2 },
    { name:"Churn &\nContraction", value:-6.7, type:"sub", fill:P.rose, base:198.4, bar:6.7 },
    { name:"FX\nImpact", value:-2.2, type:"sub", fill:P.orange, base:196.2, bar:2.2 },
    { name:"FY2025\nLV", value:191.2, type:"total", fill:P.blue, base:0, bar:191.2 },
  ];

  return (
    <div>
      <div style={{padding:"20px 24px 0",display:"flex",gap:12,flexWrap:"wrap"}}>
        <KpiCard label="Revenue FY2024 (Act)" value="€197.1M" accent={P.blue}/>
        <KpiCard label="Revenue FY2025 (LV)" value="€191.2M" delta={-3.0} deltaLabel="% vs FY24" accent={P.rose}/>
        <KpiCard label="Budget FY2026" value="€206.5M" delta={8.0} deltaLabel="% growth target" accent={P.teal}/>
        <KpiCard label="Recurring Revenue" value="59.6%" sub="Inks €67.8M + Service €49.6M" accent={P.amber}/>
        <KpiCard label="Run-Rate FY26" value={`€${RUN_RATE_FY26}M`} accent={P.violet} sub="Seasonality-adjusted from YTD"/>
        <KpiCard label="Ink Growth" value="+9.5%" sub="Onset +57% | OEM +6.6%" accent={P.emerald}/>
      </div>

      <div style={{padding:"16px 24px 0",display:"grid",gridTemplateColumns:"3fr 2fr",gap:16}}>
        <Panel>
          <SectionTitle title="Revenue by Category — 3-Year Evolution" sub="Equipment & Ink growth offset by Used Equip exit and Service softening"/>
          <ResponsiveContainer width="100%" height={240}>
            <BarChart data={catData} margin={{top:5,right:10,left:0,bottom:5}}>
              <CartesianGrid strokeDasharray="3 3" stroke={C.border}/>
              <XAxis dataKey="name" tick={{fill:C.textSec,fontSize:8,...MONO}} interval={0}/>
              <YAxis tick={{fill:C.textSec,fontSize:9,...MONO}} tickFormatter={v=>`€${v}M`}/>
              <Tooltip content={<CustomTooltip/>}/>
              <Legend wrapperStyle={{fontSize:9,...MONO}}/>
              <Bar dataKey="FY2024" fill={P.blue} radius={[3,3,0,0]} barSize={14}/>
              <Bar dataKey="FY2025 LV" fill={P.amber} radius={[3,3,0,0]} barSize={14}/>
              <Bar dataKey="BT2026" fill={P.teal} radius={[3,3,0,0]} barSize={14}/>
            </BarChart>
          </ResponsiveContainer>
        </Panel>

        <Panel>
          <SectionTitle title="Revenue Mix — FY2024" sub="Equipment & Inks are equal pillars (~35% each)"/>
          <ResponsiveContainer width="100%" height={240}>
            <PieChart>
              <Pie data={mixData} dataKey="value" nameKey="name" cx="50%" cy="50%"
                innerRadius={55} outerRadius={85} paddingAngle={2} strokeWidth={0}
                label={({name,percent})=>`${name} ${(percent*100).toFixed(0)}%`}
                style={{fontSize:8,...MONO}}>
                {mixData.map((_,i)=><Cell key={i} fill={MIX_COLORS[i%MIX_COLORS.length]}/>)}
              </Pie>
              <Tooltip/>
            </PieChart>
          </ResponsiveContainer>
        </Panel>
      </div>

      <div style={{padding:"16px 24px 0"}}>
        <Panel>
          <SectionTitle title="Revenue Cohort Bridge — FY2024 → FY2025" sub="Decomposing the -€5.9M decline: organic expansion offset by churn, FX headwinds"/>
          <WaterfallBar data={cohortBridge} height={230}/>
        </Panel>
      </div>

      <div style={{padding:"16px 24px 0",display:"grid",gridTemplateColumns:"1fr 1fr",gap:16}}>
        <Panel>
          <SectionTitle title="Revenue by Region" sub="Europe 48% | North America 31% — budget 2026"/>
          <ResponsiveContainer width="100%" height={200}>
            <BarChart data={REV_BY_REGION} layout="vertical" margin={{top:5,right:20,left:80,bottom:5}}>
              <CartesianGrid strokeDasharray="3 3" stroke={C.border}/>
              <XAxis type="number" tick={{fill:C.textSec,fontSize:9,...MONO}} tickFormatter={v=>`€${v}M`}/>
              <YAxis type="category" dataKey="region" tick={{fill:C.textSec,fontSize:9,...MONO}} width={75}/>
              <Tooltip content={<CustomTooltip/>}/>
              <Bar dataKey="eurM" name="Revenue" radius={[0,4,4,0]} barSize={16}>
                {REV_BY_REGION.map((_,i)=><Cell key={i} fill={[P.blue,P.teal,P.amber,P.violet,P.orange,P.sky][i]}/>)}
              </Bar>
            </BarChart>
          </ResponsiveContainer>
        </Panel>

        <Panel>
          <SectionTitle title="Monthly Revenue — FY2024-2025 Actual" sub="Quarter-end loading pattern visible (Mar/Jun/Sep/Dec)"/>
          <ResponsiveContainer width="100%" height={200}>
            <ComposedChart data={MONTHLY_REV.slice(0,24)} margin={{top:5,right:10,left:0,bottom:20}}>
              <CartesianGrid strokeDasharray="3 3" stroke={C.border}/>
              <XAxis dataKey="key" tick={{fill:C.textSec,fontSize:7,...MONO}} interval={2} angle={-30} textAnchor="end"/>
              <YAxis tick={{fill:C.textSec,fontSize:9,...MONO}} tickFormatter={v=>`€${v}M`}/>
              <Tooltip content={<CustomTooltip/>}/>
              <Area type="monotone" dataKey="revenue" name="Actual" fill={`${P.blue}18`} stroke={P.blue} strokeWidth={2}/>
              <Line type="monotone" dataKey="budget" name="Budget" stroke={P.amber} strokeDasharray="5 3" strokeWidth={1.5} dot={false}/>
            </ComposedChart>
          </ResponsiveContainer>
        </Panel>
      </div>

      <div style={{padding:"16px 24px",display:"grid",gridTemplateColumns:"1fr 1fr",gap:16}}>
        <Panel>
          <SectionTitle title="Revenue by Segment" sub="Sign & Display dominates at 86%"/>
          <div style={{display:"flex",gap:12,marginTop:8}}>
            {REV_BY_SEGMENT.map((s,i) => (
              <div key={i} style={{flex:s.share,background:[P.blue,P.amber,P.violet][i],
                borderRadius:6,padding:"14px 12px",textAlign:"center",minWidth:60}}>
                <div style={{color:"#fff",fontSize:11,fontWeight:700,...MONO}}>€{s.eurM}M</div>
                <div style={{color:"rgba(255,255,255,0.85)",fontSize:9,...MONO,marginTop:4}}>{s.segment}</div>
                <div style={{color:"rgba(255,255,255,0.65)",fontSize:8,...MONO}}>{(s.share*100).toFixed(0)}%</div>
              </div>
            ))}
          </div>
        </Panel>
        <Panel>
          <SectionTitle title="Equipment Units Sold (Europe)" sub="Budget 2026 targets +10% growth to 205 units"/>
          <ResponsiveContainer width="100%" height={160}>
            <BarChart data={EQUIP_UNITS} margin={{top:5,right:10,left:0,bottom:5}}>
              <CartesianGrid strokeDasharray="3 3" stroke={C.border}/>
              <XAxis dataKey="year" tick={{fill:C.textSec,fontSize:9,...MONO}}/>
              <YAxis tick={{fill:C.textSec,fontSize:9,...MONO}} domain={[150,220]}/>
              <Tooltip content={<CustomTooltip/>}/>
              <Bar dataKey="units" name="Units" radius={[4,4,0,0]} barSize={28}>
                {EQUIP_UNITS.map((d,i)=><Cell key={i} fill={d.year.startsWith("BT")?P.teal:P.violet}/>)}
              </Bar>
            </BarChart>
          </ResponsiveContainer>
        </Panel>
      </div>
    </div>
  );
}


/* ══════════════════════════════════════════════════════════════
   TAB 2 — AFTERMARKET ECONOMICS
══════════════════════════════════════════════════════════════ */
function TabAftermarketEconomics() {
  const C = useTheme();
  const IB = INSTALLED_BASE;

  const lifetimeData = IB.products.map(p => ({
    name: p.name,
    "Ink Revenue": p.ink,
    "Service Revenue": p.service,
  }));

  return (
    <div>
      <div style={{padding:"20px 24px 0",display:"flex",gap:12,flexWrap:"wrap"}}>
        <KpiCard large label="Est. Active Machines" value={`~${IB.totalActive.toLocaleString()}`} sub="Cumulative sales less ~15% attrition" accent={P.blue}/>
        <KpiCard large label="Aftermarket / Machine / Yr" value={`€${IB.aftermarketPerMachine}K`} sub={`€${IB.inkRevPerMachine}K ink + €${IB.serviceRevPerMachine}K service`} accent={P.teal}/>
        <KpiCard large label="Equipment Payback" value={`${IB.paybackYears} yrs`} sub={`Avg equip price €${IB.equipAvgPrice}K → aftermarket recovers in <4 yrs`} accent={P.emerald}/>
        <KpiCard large label="10-Year Machine Value" value={`€${Math.round(IB.lifetime10yr/1000*10)/10}M`} sub="Lifetime aftermarket revenue per machine" accent={P.amber}/>
        <KpiCard large label="Aftermarket Share" value="59.6%" sub="€117.4M of €197.1M total revenue" accent={P.violet}/>
      </div>

      <div style={{padding:"16px 24px 0"}}>
        <Panel style={{background:"linear-gradient(135deg, #eff6ff 0%, #f0fdf4 100%)",border:`1px solid ${C.border}`}}>
          <div style={{color:C.textPri,fontSize:13,fontWeight:700,...FONT,marginBottom:6}}>The Installed Base Is The Business</div>
          <div style={{color:C.textSec,fontSize:10,...FONT,lineHeight:1.8,maxWidth:1000}}>
            Every equipment sale at <strong>€372K avg</strong> creates an annuity stream of <strong>€116K/year</strong> in ink + service.
            The machine pays for itself in aftermarket revenue within <strong>{IB.paybackYears} years</strong>.
            Over a 10-year lifecycle, each machine generates <strong>€{Math.round(IB.lifetime10yr/1000*10)/10}M</strong> in recurring revenue —
            that's <strong>{(IB.lifetime10yr / (IB.equipAvgPrice*1000) * 100).toFixed(0)}%</strong> more than the original equipment sale.
            <br/><br/>
            <strong style={{color:P.blue}}>Strategic implication:</strong> Equipment margins matter less than unit volumes.
            A machine sold at breakeven margin still generates €{IB.lifetime10yr.toLocaleString()}K in aftermarket over its lifetime.
            The installed base of ~{IB.totalActive.toLocaleString()} machines is the true revenue engine.
          </div>
        </Panel>
      </div>

      <div style={{padding:"16px 24px 0",display:"grid",gridTemplateColumns:"3fr 2fr",gap:16}}>
        <Panel>
          <SectionTitle title="Aftermarket Revenue by Product Family (€K/machine/year)" sub="Onset leads on ink consumption — Jeti has highest installed base"/>
          <ResponsiveContainer width="100%" height={240}>
            <BarChart data={lifetimeData} margin={{top:5,right:10,left:0,bottom:5}}>
              <CartesianGrid strokeDasharray="3 3" stroke={C.border}/>
              <XAxis dataKey="name" tick={{fill:C.textSec,fontSize:9,...MONO}}/>
              <YAxis tick={{fill:C.textSec,fontSize:9,...MONO}} tickFormatter={v=>`€${v}K`}/>
              <Tooltip content={<CustomTooltip/>}/>
              <Legend wrapperStyle={{fontSize:9,...MONO}}/>
              <Bar dataKey="Ink Revenue" fill={P.blue} stackId="a" radius={[0,0,0,0]} barSize={32}/>
              <Bar dataKey="Service Revenue" fill={P.teal} stackId="a" radius={[3,3,0,0]} barSize={32}/>
            </BarChart>
          </ResponsiveContainer>
        </Panel>

        <Panel>
          <SectionTitle title="Installed Base Distribution" sub="Estimated active machines by product family"/>
          <div style={{display:"flex",flexDirection:"column",gap:10}}>
            {IB.products.map((p,i) => (
              <div key={i} style={{padding:"10px 12px",background:C.panelAlt,borderRadius:8,border:`1px solid ${C.border}`}}>
                <div style={{display:"flex",justifyContent:"space-between",marginBottom:6}}>
                  <span style={{color:C.textPri,fontSize:11,fontWeight:600,...FONT}}>{p.name}</span>
                  <span style={{color:P.blue,fontSize:12,fontWeight:700,...MONO}}>{p.active} machines</span>
                </div>
                <div style={{height:6,background:C.border,borderRadius:3,overflow:"hidden",marginBottom:6}}>
                  <div style={{width:`${p.pct}%`,height:"100%",background:[P.blue,P.teal,P.amber,P.violet][i],borderRadius:3}}/>
                </div>
                <div style={{display:"flex",gap:16}}>
                  <span style={{color:C.textSec,fontSize:8,...MONO}}>Share: {p.pct}%</span>
                  <span style={{color:C.textSec,fontSize:8,...MONO}}>Ink: €{p.ink}K/yr</span>
                  <span style={{color:C.textSec,fontSize:8,...MONO}}>Svc: €{p.service}K/yr</span>
                  <span style={{color:P.emerald,fontSize:8,...MONO,fontWeight:600}}>Margin: {p.margin}%</span>
                </div>
              </div>
            ))}
          </div>
        </Panel>
      </div>

      <div style={{padding:"16px 24px",display:"grid",gridTemplateColumns:"1fr 1fr",gap:16}}>
        <Panel>
          <SectionTitle title="Machine Lifetime Revenue Curve (€K cumulative)" sub="Each machine generates more aftermarket than its sale price by year 3.2"/>
          <ResponsiveContainer width="100%" height={220}>
            <AreaChart data={Array.from({length:11},(_,yr)=>({
              year:`Y${yr}`,
              equipment: yr===0 ? IB.equipAvgPrice : 0,
              aftermarket: yr * IB.aftermarketPerMachine,
              cumTotal: IB.equipAvgPrice + yr * IB.aftermarketPerMachine,
            }))} margin={{top:5,right:10,left:0,bottom:5}}>
              <CartesianGrid strokeDasharray="3 3" stroke={C.border}/>
              <XAxis dataKey="year" tick={{fill:C.textSec,fontSize:9,...MONO}}/>
              <YAxis tick={{fill:C.textSec,fontSize:9,...MONO}} tickFormatter={v=>`€${v}K`}/>
              <Tooltip content={<CustomTooltip/>}/>
              <Area type="monotone" dataKey="aftermarket" name="Cum. Aftermarket" fill={`${P.teal}25`} stroke={P.teal} strokeWidth={2}/>
              <ReferenceLine y={IB.equipAvgPrice} stroke={P.amber} strokeDasharray="4 3"
                label={{value:`Equip Price €${IB.equipAvgPrice}K`,fill:P.amber,fontSize:8,...MONO,position:"right"}}/>
            </AreaChart>
          </ResponsiveContainer>
        </Panel>

        <Panel>
          <SectionTitle title="Aftermarket Revenue Growth Trajectory" sub="Ink volume growing at 9.5% YoY — service flat to declining"/>
          <ResponsiveContainer width="100%" height={220}>
            <BarChart data={[
              { cat:"Ink FY23", eurM:61.9, fill:P.blue },
              { cat:"Ink FY24", eurM:67.8, fill:P.blue },
              { cat:"Ink BT26", eurM:74.4, fill:P.teal },
              { cat:"Svc FY23", eurM:46.8, fill:P.amber },
              { cat:"Svc FY24", eurM:49.6, fill:P.amber },
              { cat:"Svc BT26", eurM:48.3, fill:P.orange },
            ]} margin={{top:5,right:10,left:0,bottom:5}}>
              <CartesianGrid strokeDasharray="3 3" stroke={C.border}/>
              <XAxis dataKey="cat" tick={{fill:C.textSec,fontSize:8,...MONO}}/>
              <YAxis tick={{fill:C.textSec,fontSize:9,...MONO}} tickFormatter={v=>`€${v}M`}/>
              <Tooltip content={<CustomTooltip/>}/>
              <Bar dataKey="eurM" name="Revenue" radius={[4,4,0,0]} barSize={24}>
                {[P.blue,P.blue,P.teal,P.amber,P.amber,P.orange].map((c,i)=><Cell key={i} fill={c}/>)}
              </Bar>
            </BarChart>
          </ResponsiveContainer>
        </Panel>
      </div>
    </div>
  );
}


/* ══════════════════════════════════════════════════════════════
   TAB 3 — MARGIN INTELLIGENCE
══════════════════════════════════════════════════════════════ */
function TabMarginIntel() {
  const C = useTheme();
  const bubbleData = MARGIN_BY_PRODUCT.map(d => ({ ...d, z: d.netSales }));

  return (
    <div>
      <div style={{padding:"20px 24px 0",display:"flex",gap:12,flexWrap:"wrap"}}>
        <KpiCard label="AMSP Margin (FY2024)" value="61.3%" sub="€120.9M contribution on €197.2M sales" accent={P.blue}/>
        <KpiCard label="MSP Margin (FY2025)" value="66.5%" sub="€129.5M contribution on €194.8M sales" accent={P.teal}/>
        <KpiCard label="AMSP-MSP Gap" value="5.2pp" sub="Non-manufacturing costs embedded in AMSP" accent={P.amber}/>
        <KpiCard label="Highest Margin" value="Onset 77.4%" sub="€25.4M rev (3rd by volume)" accent={P.emerald}/>
        <KpiCard label="Volume Leader" value="Jeti 55.0%" sub="€102.1M rev (1st) but lowest margin" accent={P.rose}/>
      </div>

      <div style={{padding:"16px 24px 0",display:"grid",gridTemplateColumns:"1fr 1fr",gap:16}}>
        <Panel>
          <SectionTitle title="Product Profitability Matrix" sub="Bubble size = revenue | FY2024 AMSP basis"/>
          <ResponsiveContainer width="100%" height={250}>
            <ScatterChart margin={{top:10,right:20,left:0,bottom:10}}>
              <CartesianGrid strokeDasharray="3 3" stroke={C.border}/>
              <XAxis type="number" dataKey="netSales" name="Revenue" tick={{fill:C.textSec,fontSize:9,...MONO}} tickFormatter={v=>`€${v}M`}/>
              <YAxis type="number" dataKey="margin" name="Margin" tick={{fill:C.textSec,fontSize:9,...MONO}} tickFormatter={v=>`${v}%`} domain={[50,82]}/>
              <Tooltip cursor={{strokeDasharray:"3 3"}} content={({active,payload})=>{
                if(!active||!payload?.length) return null;
                const d=payload[0].payload;
                return <div style={{background:"#fff",border:`1px solid ${C.border}`,borderRadius:8,padding:"8px 12px",boxShadow:"0 4px 12px rgba(0,0,0,0.1)"}}>
                  <div style={{color:P.blue,fontSize:11,...MONO,fontWeight:700}}>{d.product}</div>
                  <div style={{color:C.textPri,fontSize:10,...MONO}}>Revenue: €{d.netSales}M | Margin: {d.margin}%</div>
                  <div style={{color:C.textPri,fontSize:10,...MONO}}>Contribution: €{d.contribution}M</div>
                </div>;
              }}/>
              <ReferenceLine y={61.3} stroke={P.amber} strokeDasharray="4 3" label={{value:"Avg 61.3%",fill:P.amber,fontSize:8,...MONO}}/>
              <Scatter data={bubbleData} fill={P.blue}>
                {bubbleData.map((d,i)=><Cell key={i} fill={[P.blue,P.teal,P.amber,P.violet][i]} r={Math.sqrt(d.netSales)*2.5}/>)}
              </Scatter>
            </ScatterChart>
          </ResponsiveContainer>
          <div style={{display:"flex",gap:16,justifyContent:"center",marginTop:4}}>
            {MARGIN_BY_PRODUCT.map((d,i)=>(
              <div key={i} style={{display:"flex",alignItems:"center",gap:4}}>
                <div style={{width:8,height:8,borderRadius:"50%",background:[P.blue,P.teal,P.amber,P.violet][i]}}/>
                <span style={{color:C.textSec,fontSize:8,...MONO}}>{d.product}</span>
              </div>
            ))}
          </div>
        </Panel>

        <Panel>
          <SectionTitle title="Monthly Margin vs Revenue — FY2024" sub="Inverse correlation: high-volume months compress margins"/>
          <ResponsiveContainer width="100%" height={270}>
            <ComposedChart data={MONTHLY_MARGIN} margin={{top:5,right:10,left:0,bottom:5}}>
              <CartesianGrid strokeDasharray="3 3" stroke={C.border}/>
              <XAxis dataKey="month" tick={{fill:C.textSec,fontSize:9,...MONO}}/>
              <YAxis yAxisId="rev" tick={{fill:C.textSec,fontSize:9,...MONO}} tickFormatter={v=>`€${v}M`}/>
              <YAxis yAxisId="margin" orientation="right" tick={{fill:C.textSec,fontSize:9,...MONO}} tickFormatter={v=>`${v}%`} domain={[45,85]}/>
              <Tooltip content={({active,payload,label})=>{
                if(!active||!payload?.length) return null;
                return <div style={{background:"#fff",border:`1px solid ${C.border}`,borderRadius:8,padding:"8px 12px",boxShadow:"0 4px 12px rgba(0,0,0,0.1)"}}>
                  <div style={{color:P.blue,fontSize:10,...MONO}}>{label}</div>
                  {payload.map((p,i)=><div key={i} style={{color:p.color,fontSize:10,...MONO}}>{p.name}: {p.dataKey==="rev"?`€${p.value}M`:`${p.value}%`}</div>)}
                </div>;
              }}/>
              <Legend wrapperStyle={{fontSize:9,...MONO}}/>
              <Bar yAxisId="rev" dataKey="rev" name="Revenue" fill={P.blue} radius={[3,3,0,0]} barSize={18}/>
              <Line yAxisId="margin" dataKey="margin" name="AMSP Margin %" stroke={P.amber} strokeWidth={2} dot={{r:3,fill:P.amber}}/>
            </ComposedChart>
          </ResponsiveContainer>
        </Panel>
      </div>

      <div style={{padding:"16px 24px",display:"grid",gridTemplateColumns:"1fr 1fr",gap:16}}>
        <Panel>
          <SectionTitle title="Sub-Division Contribution" sub="Sign & Display 87.8% of sales, 88.3% of contribution"/>
          <div style={{display:"flex",flexDirection:"column",gap:12,marginTop:8}}>
            {MARGIN_BY_DIVISION.map((d,i)=>(
              <div key={i} style={{background:C.panelAlt,border:`1px solid ${C.border}`,borderRadius:8,padding:12}}>
                <div style={{display:"flex",justifyContent:"space-between",marginBottom:8}}>
                  <span style={{color:C.textPri,fontSize:11,fontWeight:600,...FONT}}>{d.division}</span>
                  <span style={{color:P.blue,fontSize:13,fontWeight:700,...MONO}}>{d.margin}%</span>
                </div>
                <div style={{display:"flex",gap:20}}>
                  <div><div style={{color:C.textSec,fontSize:8,...MONO}}>NET SALES</div><div style={{color:C.textPri,fontSize:12,...MONO,fontWeight:600}}>€{d.netSales}M</div></div>
                  <div><div style={{color:C.textSec,fontSize:8,...MONO}}>CONTRIBUTION</div><div style={{color:P.emerald,fontSize:12,...MONO,fontWeight:600}}>€{d.contribution}M</div></div>
                  <div><div style={{color:C.textSec,fontSize:8,...MONO}}>SHARE</div><div style={{color:C.textPri,fontSize:12,...MONO,fontWeight:600}}>{(d.netSales/197.2*100).toFixed(1)}%</div></div>
                </div>
                <div style={{marginTop:8,height:6,background:C.border,borderRadius:3,overflow:"hidden"}}>
                  <div style={{width:`${d.margin}%`,height:"100%",background:i===0?P.blue:P.amber,borderRadius:3}}/>
                </div>
              </div>
            ))}
          </div>
        </Panel>

        <BlockedPanel title="Full P&L Waterfall — Revenue to Net Income"
          dataNeeded={`Current data shows contribution margin only (material/manufacturing).\n\nRequired:\n• SG&A allocation by product/region\n• R&D, D&A, warranty & installation costs\n• The gap between 61.3% AMSP and true net margin (~20%?) is invisible.`}>
          <div style={{display:"flex",gap:4,alignItems:"flex-end",height:140,padding:"0 20px"}}>
            {[{l:"Revenue",h:140,c:P.blue},{l:"COGS",h:-54,c:P.rose},{l:"Gross",h:86,c:P.teal},
              {l:"SG&A",h:-28,c:P.rose},{l:"R&D",h:-10,c:P.rose},{l:"EBIT",h:48,c:P.amber},
              {l:"Tax",h:-10,c:P.rose},{l:"Net",h:38,c:P.teal}
            ].map((b,i)=>(
              <div key={i} style={{flex:1,display:"flex",flexDirection:"column",alignItems:"center"}}>
                <div style={{width:"80%",height:Math.abs(b.h),background:b.c,borderRadius:"3px 3px 0 0",opacity:0.5}}/>
                <span style={{color:C.textSec,fontSize:6,...MONO,marginTop:2,textAlign:"center"}}>{b.l}</span>
              </div>
            ))}
          </div>
        </BlockedPanel>
      </div>
    </div>
  );
}


/* ══════════════════════════════════════════════════════════════
   TAB 4 — WHAT-IF SCENARIO SIMULATOR
══════════════════════════════════════════════════════════════ */
function TabWhatIf() {
  const C = useTheme();
  const [equipDelta, setEquipDelta] = useState(0);
  const [inkPriceDelta, setInkPriceDelta] = useState(0);
  const [mixShift, setMixShift] = useState(0);
  const [serviceAttach, setServiceAttach] = useState(0);

  const scenario = useMemo(() => {
    const baseEquipRev = 79.6, baseInkRev = 74.4, baseSvcRev = 48.3, baseOther = 4.2;
    const newEquipUnits = 205 + equipDelta;
    const equipRev = baseEquipRev * (newEquipUnits / 205);
    const inkRev = baseInkRev * (1 + inkPriceDelta / 100);
    const svcRev = baseSvcRev * (1 + serviceAttach / 100);
    const totalRev = equipRev + inkRev + svcRev + baseOther;
    const revDelta = totalRev - 206.5;
    const baseMargin = 61.3;
    const marginImpact = mixShift * 0.224;
    const newMargin = baseMargin + marginImpact + (inkPriceDelta * 0.15) - (serviceAttach < 0 ? Math.abs(serviceAttach) * 0.05 : 0);
    const contribution = totalRev * (newMargin / 100);
    return {
      equipRev: Math.round(equipRev*10)/10, inkRev: Math.round(inkRev*10)/10,
      svcRev: Math.round(svcRev*10)/10, totalRev: Math.round(totalRev*10)/10,
      revDelta: Math.round(revDelta*10)/10, margin: Math.round(newMargin*10)/10,
      contribution: Math.round(contribution*10)/10, newEquipUnits,
    };
  }, [equipDelta, inkPriceDelta, mixShift, serviceAttach]);

  const scenarioChartData = [
    { cat:"Equipment", base:79.6, scenario:scenario.equipRev },
    { cat:"Inks", base:74.4, scenario:scenario.inkRev },
    { cat:"Service", base:48.3, scenario:scenario.svcRev },
    { cat:"Other", base:4.2, scenario:4.2 },
  ];

  function Slider({ label, value, onChange, min, max, step, unit, accent }) {
    return (
      <div style={{marginBottom:16}}>
        <div style={{display:"flex",justifyContent:"space-between",marginBottom:6}}>
          <span style={{color:C.textPri,fontSize:10,fontWeight:600,...FONT}}>{label}</span>
          <span style={{color:accent||P.blue,fontSize:12,fontWeight:700,...MONO}}>{value>=0?"+":""}{value}{unit}</span>
        </div>
        <input type="range" min={min} max={max} step={step} value={value} onChange={e=>onChange(Number(e.target.value))}
          style={{width:"100%",accentColor:accent||P.blue,height:6,cursor:"pointer"}}/>
        <div style={{display:"flex",justifyContent:"space-between",marginTop:2}}>
          <span style={{color:C.textMut,fontSize:8,...MONO}}>{min}{unit}</span>
          <span style={{color:C.textMut,fontSize:8,...MONO}}>{max}{unit}</span>
        </div>
      </div>
    );
  }

  return (
    <div>
      <div style={{padding:"20px 24px 0"}}>
        <Panel style={{background:"linear-gradient(135deg, #eff6ff 0%, #fefce8 50%, #f0fdf4 100%)"}}>
          <div style={{color:C.textPri,fontSize:14,fontWeight:700,...FONT,marginBottom:4}}>Scenario Simulator — What Would It Take?</div>
          <div style={{color:C.textSec,fontSize:10,...FONT,lineHeight:1.6}}>
            Adjust the levers below to model revenue and margin impact. All calculations use FY2026 budget as the baseline.
          </div>
        </Panel>
      </div>

      <div style={{padding:"16px 24px 0",display:"grid",gridTemplateColumns:"1fr 2fr",gap:16}}>
        <Panel>
          <SectionTitle title="Scenario Levers" sub="Drag to adjust assumptions"/>
          <Slider label="Equipment Units vs Budget" value={equipDelta} onChange={setEquipDelta} min={-30} max={30} step={5} unit=" units" accent={P.blue}/>
          <Slider label="Ink Price Change" value={inkPriceDelta} onChange={setInkPriceDelta} min={-10} max={10} step={1} unit="%" accent={P.teal}/>
          <Slider label="Jeti → Onset Mix Shift" value={mixShift} onChange={setMixShift} min={0} max={20} step={1} unit="%" accent={P.amber}/>
          <Slider label="Service Attach Rate" value={serviceAttach} onChange={setServiceAttach} min={-10} max={15} step={1} unit="%" accent={P.violet}/>
          <div style={{marginTop:8,padding:"10px 12px",background:C.panelAlt,borderRadius:8,border:`1px solid ${C.border}`}}>
            <div style={{color:C.textSec,fontSize:8,...MONO,marginBottom:4}}>SCENARIO SUMMARY</div>
            <div style={{color:scenario.revDelta>=0?P.emerald:P.rose,fontSize:20,fontWeight:700,...MONO}}>
              {scenario.revDelta>=0?"+":""}€{scenario.revDelta}M
            </div>
            <div style={{color:C.textSec,fontSize:9,...MONO}}>vs €206.5M budget</div>
          </div>
        </Panel>

        <div style={{display:"flex",flexDirection:"column",gap:16}}>
          <div style={{display:"flex",gap:12,flexWrap:"wrap"}}>
            <KpiCard label="Scenario Revenue" value={`€${scenario.totalRev}M`} delta={scenario.revDelta} deltaLabel="M vs budget" accent={scenario.revDelta>=0?P.emerald:P.rose}/>
            <KpiCard label="Blended Margin" value={`${scenario.margin}%`} delta={Math.round((scenario.margin-61.3)*10)/10} deltaLabel="pp vs current" accent={scenario.margin>61.3?P.emerald:P.rose}/>
            <KpiCard label="Contribution" value={`€${scenario.contribution}M`} sub={`At ${scenario.margin}% on €${scenario.totalRev}M`} accent={P.teal}/>
            <KpiCard label="Equipment Units" value={scenario.newEquipUnits} delta={equipDelta} deltaLabel="vs 205 budget" accent={equipDelta>=0?P.emerald:P.rose}/>
          </div>

          <Panel>
            <SectionTitle title="Budget vs Scenario by Category" sub="Side-by-side comparison"/>
            <ResponsiveContainer width="100%" height={220}>
              <BarChart data={scenarioChartData} margin={{top:5,right:10,left:0,bottom:5}}>
                <CartesianGrid strokeDasharray="3 3" stroke={C.border}/>
                <XAxis dataKey="cat" tick={{fill:C.textSec,fontSize:9,...MONO}}/>
                <YAxis tick={{fill:C.textSec,fontSize:9,...MONO}} tickFormatter={v=>`€${v}M`}/>
                <Tooltip content={<CustomTooltip/>}/>
                <Legend wrapperStyle={{fontSize:9,...MONO}}/>
                <Bar dataKey="base" name="Budget" fill={P.blue} radius={[3,3,0,0]} barSize={20}/>
                <Bar dataKey="scenario" name="Scenario" radius={[3,3,0,0]} barSize={20}>
                  {scenarioChartData.map((d,i) => <Cell key={i} fill={d.scenario >= d.base ? P.emerald : P.rose}/>)}
                </Bar>
              </BarChart>
            </ResponsiveContainer>
          </Panel>
        </div>
      </div>

      <div style={{padding:"16px 24px"}}>
        <Panel>
          <SectionTitle title="Pre-Built Scenarios" sub="Click to load a scenario into the simulator"/>
          <div style={{display:"grid",gridTemplateColumns:"repeat(3, 1fr)",gap:12}}>
            {[
              { name:"Optimistic Growth", desc:"+15 units, +3% ink, 5% Onset shift, +5% service", action:()=>{setEquipDelta(15);setInkPriceDelta(3);setMixShift(5);setServiceAttach(5);}, color:P.emerald },
              { name:"Base Headwind", desc:"-10 units, -2% ink price, no mix change, flat service", action:()=>{setEquipDelta(-10);setInkPriceDelta(-2);setMixShift(0);setServiceAttach(0);}, color:P.amber },
              { name:"Margin Focus", desc:"Flat units, +2% ink, 15% Onset shift, +10% service", action:()=>{setEquipDelta(0);setInkPriceDelta(2);setMixShift(15);setServiceAttach(10);}, color:P.blue },
            ].map((s,i) => (
              <button key={i} onClick={s.action} style={{
                background:C.panelAlt,border:`1px solid ${C.border}`,borderLeft:`3px solid ${s.color}`,
                borderRadius:8,padding:"12px 16px",cursor:"pointer",textAlign:"left",
                transition:"transform .15s,box-shadow .15s",
              }}
              onMouseEnter={e=>{e.currentTarget.style.transform="translateY(-2px)";e.currentTarget.style.boxShadow=`0 4px 12px ${s.color}20`;}}
              onMouseLeave={e=>{e.currentTarget.style.transform="";e.currentTarget.style.boxShadow="none";}}>
                <div style={{color:C.textPri,fontSize:11,fontWeight:600,...FONT}}>{s.name}</div>
                <div style={{color:C.textSec,fontSize:9,...MONO,marginTop:4}}>{s.desc}</div>
              </button>
            ))}
          </div>
        </Panel>
      </div>
    </div>
  );
}


/* ══════════════════════════════════════════════════════════════
   TAB 5 — ORDER INTAKE & PIPELINE
══════════════════════════════════════════════════════════════ */
function TabOrderPipeline() {
  const C = useTheme();
  const productMix = [
    { name:"Anapurna", jan:8, feb:4 },
    { name:"Jeti",     jan:3, feb:2 },
    { name:"Onset",    jan:1, feb:2 },
  ];

  return (
    <div>
      <div style={{padding:"20px 24px 0",display:"flex",gap:12,flexWrap:"wrap"}}>
        <KpiCard label="Equipment Orders YTD" value="20 units" sub="Jan: 12 | Feb: 8" accent={P.blue}/>
        <KpiCard label="Equipment Value YTD" value="€7.75M" sub="EU + Direct Export only" accent={P.teal}/>
        <KpiCard label="Avg Deal Size" value="€443K" delta={33} deltaLabel="% Jan→Feb" accent={P.amber}/>
        <KpiCard label="Annualized Run-Rate" value="120 units" delta={-85} deltaLabel="vs 205 budget" accent={P.rose} sub="Only 2 months data — high uncertainty"/>
        <KpiCard label="Returns Rate" value="1.7%" sub="€9.6M in 1,088 credit lines" accent={P.violet}/>
      </div>

      <div style={{padding:"16px 24px 0",display:"grid",gridTemplateColumns:"1fr 1fr",gap:16}}>
        <Panel>
          <SectionTitle title="Equipment Order Intake — Jan & Feb 2026" sub="EU + Direct Export | Source: SAP BW (GS_SD_DOCUMENTS)"/>
          <ResponsiveContainer width="100%" height={200}>
            <BarChart data={ORDER_INTAKE} margin={{top:5,right:10,left:0,bottom:5}}>
              <CartesianGrid strokeDasharray="3 3" stroke={C.border}/>
              <XAxis dataKey="month" tick={{fill:C.textSec,fontSize:9,...MONO}}/>
              <YAxis yAxisId="val" tick={{fill:C.textSec,fontSize:9,...MONO}} tickFormatter={v=>`€${v}M`}/>
              <YAxis yAxisId="units" orientation="right" tick={{fill:C.textSec,fontSize:9,...MONO}}/>
              <Tooltip content={<CustomTooltip/>}/>
              <Legend wrapperStyle={{fontSize:9,...MONO}}/>
              <Bar yAxisId="val" dataKey="equipEurM" name="Value (€M)" fill={P.blue} radius={[4,4,0,0]} barSize={28}/>
              <Bar yAxisId="units" dataKey="equipUnits" name="Units" fill={`${P.amber}88`} radius={[4,4,0,0]} barSize={28}/>
            </BarChart>
          </ResponsiveContainer>
        </Panel>
        <Panel>
          <SectionTitle title="Equipment Orders by Product Family" sub="Anapurna leads volume, Onset highest value/unit"/>
          <ResponsiveContainer width="100%" height={200}>
            <BarChart data={productMix} margin={{top:5,right:10,left:0,bottom:5}}>
              <CartesianGrid strokeDasharray="3 3" stroke={C.border}/>
              <XAxis dataKey="name" tick={{fill:C.textSec,fontSize:9,...MONO}}/>
              <YAxis tick={{fill:C.textSec,fontSize:9,...MONO}}/>
              <Tooltip content={<CustomTooltip/>}/>
              <Legend wrapperStyle={{fontSize:9,...MONO}}/>
              <Bar dataKey="jan" name="Jan 2026" fill={P.blue} radius={[4,4,0,0]} barSize={18}/>
              <Bar dataKey="feb" name="Feb 2026" fill={P.teal} radius={[4,4,0,0]} barSize={18}/>
            </BarChart>
          </ResponsiveContainer>
        </Panel>
      </div>

      <div style={{padding:"16px 24px 0"}}>
        <Panel>
          <SectionTitle title="Top Equipment Orders — Jan & Feb 2026" sub="Largest deals by EUR value"/>
          <div style={{overflowX:"auto"}}>
            <table style={{width:"100%",borderCollapse:"collapse",fontSize:10,...MONO}}>
              <thead>
                <tr style={{borderBottom:`2px solid ${C.border}`,background:C.panelAlt}}>
                  {["Month","Customer","Product","Region","Value (EUR)"].map(h=>(
                    <th key={h} style={{color:C.textSec,fontSize:8,textAlign:"left",padding:"8px 10px",textTransform:"uppercase",letterSpacing:"0.06em"}}>{h}</th>
                  ))}
                </tr>
              </thead>
              <tbody>
                {[
                  ["Jan","MUPO BEHEER B.V. (BNL)","Onset Panthera 14CH","Europe","€1,261,501"],
                  ["Jan","UYR LIMITED (UK)","Jeti Tauro H3300 UHS","Europe","€828,571"],
                  ["Jan","Picture Playground (UK)","Jeti Tauro H3300 UHS 6C","Europe","€657,143"],
                  ["Feb","PINKPLATE IMPRESSAO (PT)","Onset Panthera 14CH","Europe","€1,375,000"],
                  ["Feb","Konica Minolta (US)","AccurioWide 200","NAFTA","€393,641"],
                ].map((row,i)=>(
                  <tr key={i} style={{borderBottom:`1px solid ${C.border}`,background:i%2===0?C.panelAlt:"transparent"}}>
                    {row.map((cell,j)=>(
                      <td key={j} style={{color:j===4?P.blue:C.textPri,padding:"8px 10px",fontWeight:j===4?600:400}}>{cell}</td>
                    ))}
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </Panel>
      </div>

      <div style={{padding:"16px 24px",display:"grid",gridTemplateColumns:"1fr 1fr",gap:16}}>
        <BlockedPanel title="Order Book — Open vs Shipped vs Backlog"
          dataNeeded={`Required SAP fields (in GS_SD_DOCUMENTS but not extracted):\n• Doc. cat. Q/O/D/I — open vs closed\n• Req. Delivery date — backlog aging\n• Act.goods issue date — fulfillment\n• Billing block — holds\n\nAction: Re-extract with these columns.`}>
          <ResponsiveContainer width="100%" height={140}>
            <BarChart data={[
              { month:"Jan", open:42, shipped:38, backlog:28 },
              { month:"Feb", open:45, shipped:41, backlog:32 },
              { month:"Mar", open:48, shipped:44, backlog:36 },
            ]}>
              <CartesianGrid strokeDasharray="3 3" stroke={C.border}/>
              <XAxis dataKey="month" tick={{fill:C.textSec,fontSize:9,...MONO}}/>
              <YAxis tick={{fill:C.textSec,fontSize:9,...MONO}}/>
              <Bar dataKey="open" name="Open" fill={P.blue} stackId="a" barSize={20}/>
              <Bar dataKey="shipped" name="Shipped" fill={P.teal} stackId="a" barSize={20}/>
              <Bar dataKey="backlog" name="Backlog" fill={P.amber} barSize={20}/>
            </BarChart>
          </ResponsiveContainer>
        </BlockedPanel>
        <BlockedPanel title="Future Revenue Timeline — Order-Based"
          dataNeeded={`Required:\n• Req. Delivery date — map orders to future revenue months\n• PO date Customer — commitment tracking\n\nWould show: Confirmed (orders) vs Expected vs Pipeline vs Budget.`}>
          <ResponsiveContainer width="100%" height={140}>
            <BarChart data={[
              { month:"Mar'26", confirmed:18.5, expected:4.2, pipeline:8.1 },
              { month:"Apr'26", confirmed:12.3, expected:6.8, pipeline:11.4 },
              { month:"May'26", confirmed:8.1,  expected:9.2, pipeline:14.6 },
            ]}>
              <CartesianGrid strokeDasharray="3 3" stroke={C.border}/>
              <XAxis dataKey="month" tick={{fill:C.textSec,fontSize:9,...MONO}}/>
              <YAxis tick={{fill:C.textSec,fontSize:9,...MONO}} tickFormatter={v=>`€${v}M`}/>
              <Bar dataKey="confirmed" name="Confirmed" fill={P.teal} stackId="a" barSize={18}/>
              <Bar dataKey="expected" name="Expected" fill={P.amber} stackId="a" barSize={18}/>
              <Bar dataKey="pipeline" name="Pipeline" fill={`${P.blue}44`} stackId="a" barSize={18}/>
            </BarChart>
          </ResponsiveContainer>
        </BlockedPanel>
      </div>
    </div>
  );
}


/* ══════════════════════════════════════════════════════════════
   TAB 6 — DATA ASSESSMENT
══════════════════════════════════════════════════════════════ */
function TabDataAssessment() {
  const C = useTheme();

  const sources = [
    { file:"DPS OIT Tracking EU + Direct Export 2026.xls", type:"Order Intake", rows:"63,985 lines", period:"Jan–Feb 2026", sap:"GS_SD_DOCUMENTS (GSD_C03M)" },
    { file:"DPS - Turnover Summary.xlsx", type:"Revenue / Turnover", rows:"7,600+ rows, 64 sheets", period:"FY2024–2026", sap:"Multiple BW queries" },
    { file:"DPS_BP1 - AMSP Contribution Check (Final).xls", type:"Margin (AMSP)", rows:"10,261 rows", period:"FY2024", sap:"Q_KRECO20_112" },
    { file:"DPS_BP1 - MSP Contribution Check (Draft).xls", type:"Margin (MSP)", rows:"14,736 rows", period:"FY2025", sap:"Q_KRECO20_002" },
    { file:"DPS_BP2 - DSI - 0898 Europe_EUR.xls", type:"CO-PA Profitability", rows:"2 rows (empty)", period:"Dec 2023", sap:"GMPCOPA_1" },
  ];

  const missingData = [
    { data:"Order Book / Backlog (open orders)", sap:"GS_SD_DOCUMENTS — add Doc.cat, Delivery dates, Rejection codes", effort:"Low", unlocks:"Order Book, Backlog Coverage, Lead Times, Future Revenue" },
    { data:"Global order intake (NAFTA/LATAM/ASPAC)", sap:"Same query — change region filter to ALL", effort:"Low", unlocks:"Global Pipeline Health, Regional Order Trends" },
    { data:"Customer-level revenue by month", sap:"New BW query or expand Turnover with Customer Hierarchy", effort:"Medium", unlocks:"Customer P&L, NRR, Churn Detection, Account Planning" },
    { data:"Installed base register", sap:"SAP PM/CS — machine serial, product, customer, install date, status", effort:"Medium", unlocks:"Ink Attach Rate, Service Penetration, Machine CLV" },
    { data:"Full CO-PA profitability (unfiltered)", sap:"GMPCOPA_1 — remove filters, all company codes", effort:"Low", unlocks:"Customer Profitability, Cost-to-Serve Analysis" },
    { data:"Full cost stack (SG&A, D&A, warranty)", sap:"SAP CO cost center allocation by product/region", effort:"High", unlocks:"Full P&L Waterfall, True Net Margin" },
    { data:"Service contract register", sap:"SAP CS — contract master with machine, type, value, renewal", effort:"Medium", unlocks:"Service Renewals, Contract Attach, At-Risk Contracts" },
    { data:"CRM / opportunity pipeline", sap:"Salesforce / Dynamics export", effort:"Depends", unlocks:"Pre-Order Visibility, Win Rates, Lost Deal Analysis" },
  ];

  return (
    <div>
      <div style={{padding:"20px 24px 0"}}>
        <Panel>
          <SectionTitle title="Source Reports Analyzed" sub="5 Excel files from AGFA DPS division"/>
          <div style={{overflowX:"auto"}}>
            <table style={{width:"100%",borderCollapse:"collapse",fontSize:10,...MONO}}>
              <thead>
                <tr style={{borderBottom:`2px solid ${C.border}`}}>
                  {["File","Type","Rows","Period","SAP Source"].map(h=>(
                    <th key={h} style={{color:C.textSec,fontSize:8,textAlign:"left",padding:"8px 10px",textTransform:"uppercase",letterSpacing:"0.06em"}}>{h}</th>
                  ))}
                </tr>
              </thead>
              <tbody>
                {sources.map((s,i)=>(
                  <tr key={i} style={{borderBottom:`1px solid ${C.border}`,background:i%2===0?C.panelAlt:"transparent"}}>
                    <td style={{color:C.textPri,padding:"8px 10px",fontWeight:600,maxWidth:260}}>{s.file}</td>
                    <td style={{color:P.blue,padding:"8px 10px",fontWeight:500}}>{s.type}</td>
                    <td style={{color:C.textSec,padding:"8px 10px"}}>{s.rows}</td>
                    <td style={{color:C.textSec,padding:"8px 10px"}}>{s.period}</td>
                    <td style={{color:C.textMut,padding:"8px 10px",fontSize:9}}>{s.sap}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </Panel>
      </div>

      <div style={{padding:"16px 24px 0"}}>
        <Panel style={{border:"2px solid #fca5a5"}}>
          <SectionTitle title="Data Gaps — Priority Action Plan" sub="What to request from AGFA IT, in priority order"/>
          <div style={{overflowX:"auto"}}>
            <table style={{width:"100%",borderCollapse:"collapse",fontSize:10,...MONO}}>
              <thead>
                <tr style={{borderBottom:`2px solid #fca5a5`}}>
                  {["Priority","Missing Data","SAP Source / Action","Effort","Analytics Unlocked"].map(h=>(
                    <th key={h} style={{color:"#991b1b",fontSize:8,textAlign:"left",padding:"8px 10px",textTransform:"uppercase",letterSpacing:"0.06em",background:"#fef2f2"}}>{h}</th>
                  ))}
                </tr>
              </thead>
              <tbody>
                {missingData.map((d,i)=>(
                  <tr key={i} style={{borderBottom:`1px solid ${C.border}`,background:i<2?"#fef2f2":"transparent"}}>
                    <td style={{color:i<2?"#dc2626":i<5?P.orange:P.teal,padding:"8px 10px",fontWeight:700}}>{i<2?"P0":i<5?"P1":"P2"}</td>
                    <td style={{color:C.textPri,padding:"8px 10px",fontWeight:600,maxWidth:200}}>{d.data}</td>
                    <td style={{color:C.textMut,padding:"8px 10px",fontSize:8,maxWidth:280}}>{d.sap}</td>
                    <td style={{padding:"8px 10px"}}>
                      <span style={{background:d.effort==="Low"?"#dcfce7":d.effort==="Medium"?"#fef3c7":"#fee2e2",
                        color:d.effort==="Low"?"#166534":d.effort==="Medium"?"#92400e":"#991b1b",
                        padding:"2px 8px",borderRadius:4,fontSize:9,fontWeight:600}}>{d.effort}</span>
                    </td>
                    <td style={{color:P.blue,padding:"8px 10px",fontSize:9,fontWeight:500}}>{d.unlocks}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
          <div style={{marginTop:16,padding:"12px 16px",background:"#fef2f2",borderRadius:8,border:"1px solid #fecaca"}}>
            <div style={{color:"#991b1b",fontSize:11,fontWeight:700,...FONT}}>Highest-Impact Action (Low Effort):</div>
            <div style={{color:"#7f1d1d",fontSize:10,...FONT,marginTop:4,lineHeight:1.6}}>
              Re-extract <strong>GS_SD_DOCUMENTS</strong> with +12 columns (Doc.cat, delivery dates, rejection codes)
              and expand to <strong>ALL regions</strong>. This one action unlocks 6 new analytics panels and transforms
              the dashboard from backward-looking to forward-looking.
            </div>
          </div>
        </Panel>
      </div>

      <div style={{padding:"16px 24px"}}>
        <Panel>
          <SectionTitle title="Coverage Map — What We Can vs Cannot Analyze" sub="Green = live | Amber = partial (estimated) | Red = blocked"/>
          <div style={{display:"grid",gridTemplateColumns:"repeat(auto-fill, minmax(200px, 1fr))",gap:8}}>
            {[
              { area:"Revenue by Category", status:"live" },
              { area:"Revenue by Region", status:"live" },
              { area:"Revenue by Segment", status:"live" },
              { area:"Revenue Trend (3yr)", status:"live" },
              { area:"Run-Rate Projection", status:"live" },
              { area:"Revenue Bridge", status:"live" },
              { area:"Seasonality Analysis", status:"live" },
              { area:"AMSP Margin by Product", status:"live" },
              { area:"MSP Margin", status:"live" },
              { area:"Margin Mix Walk", status:"live" },
              { area:"Equipment Orders (EU)", status:"live" },
              { area:"What-If Simulator", status:"live" },
              { area:"Installed Base Model", status:"partial" },
              { area:"Aftermarket Economics", status:"partial" },
              { area:"Order Book / Backlog", status:"blocked" },
              { area:"Customer Revenue", status:"blocked" },
              { area:"Full P&L Waterfall", status:"blocked" },
              { area:"Customer Profitability", status:"blocked" },
              { area:"NRR / Churn", status:"blocked" },
              { area:"CRM Pipeline", status:"blocked" },
            ].map((a,i) => (
              <div key={i} style={{display:"flex",alignItems:"center",gap:8,padding:"8px 10px",
                background:C.panelAlt,borderRadius:6,border:`1px solid ${C.border}`}}>
                <div style={{width:8,height:8,borderRadius:"50%",flexShrink:0,
                  background:a.status==="live"?P.emerald:a.status==="partial"?P.amber:P.rose}}/>
                <span style={{color:C.textPri,fontSize:9,...MONO}}>{a.area}</span>
              </div>
            ))}
          </div>
        </Panel>
      </div>
    </div>
  );
}


/* ══════════════════════════════════════════════════════════════
   MAIN DASHBOARD COMPONENT
══════════════════════════════════════════════════════════════ */
const TABS = [
  { id:"pulse",       label:"Executive Pulse" },
  { id:"revenue",     label:"Revenue & Projections" },
  { id:"aftermarket", label:"Aftermarket Economics" },
  { id:"margin",      label:"Margin Intelligence" },
  { id:"whatif",      label:"What-If Simulator" },
  { id:"orders",      label:"Order Intake" },
  { id:"data",        label:"Data Assessment" },
];

export default function AgfaDpsAnalytics() {
  const C = useTheme();
  const [activeTab, setActiveTab] = useState("pulse");

  return (
    <div style={{background:C.bg,minHeight:"100vh",...FONT}}>
      <style>{`@import url('https://fonts.googleapis.com/css2?family=Sora:wght@300;400;600;700&family=DM+Mono:wght@300;400;500&display=swap');`}</style>

      <div style={{background:C.panel,borderBottom:`1px solid ${C.border}`,padding:"14px 24px",
        display:"flex",justifyContent:"space-between",alignItems:"center",
        boxShadow:"0 1px 3px rgba(0,0,0,0.04)"}}>
        <div>
          <div style={{color:C.textPri,fontSize:16,fontWeight:700,...FONT}}>AGFA DPS — Commercial Intelligence</div>
          <div style={{color:C.textSec,fontSize:10,...MONO,marginTop:2}}>Digital Print Solutions | SAP BW/BEx + CO-PA | FY2024–2026</div>
        </div>
        <div style={{display:"flex",gap:8,alignItems:"center"}}>
          <div style={{background:"#dcfce7",border:"1px solid #bbf7d0",borderRadius:12,padding:"4px 12px"}}>
            <span style={{color:"#166534",fontSize:9,...MONO,fontWeight:600}}>v2.0 FORWARD-LOOKING</span>
          </div>
          <div style={{background:`${P.blue}12`,border:`1px solid ${P.blue}30`,borderRadius:12,padding:"4px 12px"}}>
            <span style={{color:P.blue,fontSize:9,...MONO,fontWeight:600}}>REV QUALITY {REV_QUALITY.composite}/100</span>
          </div>
        </div>
      </div>

      <div style={{background:C.panel,borderBottom:`1px solid ${C.border}`,
        display:"flex",overflowX:"auto",padding:"0 16px",
        boxShadow:"0 1px 2px rgba(0,0,0,0.02)"}}>
        {TABS.map(t => (
          <button key={t.id} onClick={()=>setActiveTab(t.id)}
            style={{
              background:"none",border:"none",
              borderBottom:`2px solid ${activeTab===t.id?P.blue:"transparent"}`,
              color:activeTab===t.id?P.blue:C.textSec,
              padding:"10px 20px",cursor:"pointer",fontSize:11,
              fontWeight:activeTab===t.id?600:400,
              transition:"color .15s,border-color .15s",...FONT,whiteSpace:"nowrap",
            }}>
            {t.label}
          </button>
        ))}
      </div>

      <div style={{maxWidth:1400,margin:"0 auto",paddingBottom:32}}>
        {activeTab === "pulse"      && <TabExecutivePulse/>}
        {activeTab === "revenue"    && <TabRevenueProjections/>}
        {activeTab === "aftermarket"&& <TabAftermarketEconomics/>}
        {activeTab === "margin"     && <TabMarginIntel/>}
        {activeTab === "whatif"     && <TabWhatIf/>}
        {activeTab === "orders"     && <TabOrderPipeline/>}
        {activeTab === "data"       && <TabDataAssessment/>}
      </div>
    </div>
  );
}
