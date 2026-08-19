// Programming Question 7 — Simplified Compiler Instruction Scheduler
// Given a sequence of instructions with two operand-register fields and one
// destination-register field, automatically reorder INDEPENDENT instructions
// (where possible) to reduce data-hazard stalls, using the same RAW hazard
// model as Q6 (no forwarding: dependent ID must wait until producer's WB).
//
// Approach: list scheduling.
//   1. Build a dependency graph: instruction j depends on instruction i (i<j)
//      if instrs[j] reads a register that instrs[i] writes, AND no
//      instruction between i and j (in the ORIGINAL program) also writes
//      that same register (i.e. i is the most recent prior writer of that reg).
//   2. Also respect WAW/WAR/anti-dependences on the SAME destination register
//      and program order between writers, so semantics never change:
//        - RAW: j reads reg R, i is nearest earlier writer of R -> i before j
//        - WAW: i and j both write R -> original relative order preserved
//        - WAR: i writes R, j (later, reads R first) -> j's read of R must
//               happen before i overwrites it if i is moved -> preserved
//   3. Greedily pick, at each scheduling step, a ready instruction (all its
//      dependencies already scheduled) that is FARTHEST from its own
//      dependency in program order is not required — instead we simply pick
//      the next instruction in original order that is ready, preferring to
//      pull forward an independent LATER instruction into a stall gap.
//
// Simpler in practice: try inserting each not-yet-scheduled, dependency-satisfied
// instruction into gaps that would otherwise be stalls, without violating any
// dependence above.

function q7ParseInstr(line, idx){
  const m = line.match(/^([A-Za-z.]+)\s+(.*)$/);
  if(!m) return { raw: line, op:line, dest:null, srcs:[], idx };
  const op = m[1].toUpperCase();
  const operands = m[2].split(',').map(s=>s.trim()).filter(Boolean);
  if(op==='STORE' || op==='ST' || op==='CMP' || op==='BEQ' || op==='BNE'){
    return { raw: line, op, dest: null, srcs: operands, idx };
  }
  const [dest, ...srcs] = operands;
  return { raw: line, op, dest: dest||null, srcs, idx };
}

// Build dependence edges among the ORIGINAL instruction list (edges: earlier -> later, "must stay before")
function q7BuildDeps(instrs){
  const deps = instrs.map(()=>new Set()); // deps[j] = set of indices that must precede j
  for(let j=0;j<instrs.length;j++){
    for(let i=0;i<j;i++){
      // RAW: j reads a reg that i writes, and i is the nearest such writer
      if(instrs[i].dest && instrs[j].srcs.includes(instrs[i].dest)){
        // check no writer of same reg strictly between i and j
        let nearest = true;
        for(let k=i+1;k<j;k++){ if(instrs[k].dest===instrs[i].dest){ nearest=false; break; } }
        if(nearest) deps[j].add(i);
      }
      // WAW: i and j write the same register -> preserve order
      if(instrs[i].dest && instrs[j].dest && instrs[i].dest===instrs[j].dest){
        deps[j].add(i);
      }
      // WAR (anti-dependence): i reads reg that j later writes -> j must stay after i
      if(instrs[j].dest && instrs[i].srcs.includes(instrs[j].dest)){
        deps[j].add(i);
      }
    }
  }
  return deps;
}

// Greedy list scheduler: at each cycle-slot, prefer an instruction whose deps
// are satisfied and which is NOT the very next instruction that would stall,
// i.e. pull independent later work forward to fill gaps. Falls back to
// original order when nothing independent is ready to reorder in.
function q7Schedule(instrs){
  const deps = q7BuildDeps(instrs);
  const n = instrs.length;
  const scheduled = [];       // final order, list of original indices
  const placed = new Array(n).fill(false);
  const stages = ['IF','ID','EX','MEM','WB'];

  // simulate cycle-by-cycle like Q6, but choose which ready instruction goes next
  let idCycleOfSchedSlot = []; // ID cycle for each scheduled slot
  let cycle = 0;

  function depsSatisfied(idx){
    for(const d of deps[idx]) if(!placed[d]) return false;
    return true;
  }

  // Track WB completion cycle of each already-scheduled instruction (by original idx)
  const wbCycle = new Array(n).fill(null);

  let ifCycle = 0; // cycle at which the next slot's IF happens
  while(scheduled.length < n){
    ifCycle += 1;
    // candidate pool: all unplaced instructions whose deps are satisfied
    const ready = [];
    for(let k=0;k<n;k++) if(!placed[k] && depsSatisfied(k)) ready.push(k);

    // among ready candidates, compute what ID cycle each would get (based on
    // hazards vs already-scheduled instrs still in flight) and pick the one
    // needing the SMALLEST id cycle (i.e. causes least/no stall) — ties broken
    // by original program order to stay close to the source.
    let best = null, bestID = Infinity;
    for(const cand of ready){
      let minID = ifCycle + 1;
      for(const d of deps[cand]){
        if(wbCycle[d]!==null) minID = Math.max(minID, wbCycle[d]+1);
      }
      if(minID < bestID || (minID===bestID && (best===null || cand<best))){
        bestID = minID; best = cand;
      }
    }

    const idC = bestID;
    const exC = idC+1, memC = idC+2, wbC = idC+3;
    wbCycle[best] = wbC;
    scheduled.push({ idx: best, IF: ifCycle, ID: idC, EX: exC, MEM: memC, WB: wbC });
    placed[best] = true;
  }

  return scheduled;
}

const Q7_STAGE_COLOR = {
  IF:  { bg: 'rgba(94,230,208,.16)',  fg: '#5ee6d0' },
  ID:  { bg: 'rgba(160,140,255,.18)', fg: '#b9a8ff' },
  EX:  { bg: 'rgba(150,220,120,.18)', fg: '#a6e88a' },
  MEM: { bg: 'rgba(255,200,90,.18)',  fg: '#ffcf6b' },
  WB:  { bg: 'rgba(255,110,110,.18)', fg: '#ff8f8f' }
};

function q7RenderTable(instrs, order, label, stallCount){
  const rows = order;
  const totalCycles = Math.max(...rows.map(r=>r.WB));
  const cellW = 32;
  const badge = stallCount===0
    ? `<span class="pill" style="color:#a6e88a;border-color:rgba(150,220,120,.4);">0 stall cycles</span>`
    : `<span class="pill">${stallCount} stall cycle${stallCount===1?'':'s'}</span>`;

  let html = `<div class="note" style="margin-top:14px;margin-bottom:6px;"><b>${label}</b>${badge}</div>`;
  html += '<div class="pt-wrap" style="overflow-x:auto;padding:4px 0;">';
  html += `<div class="pt-grid" style="display:grid;grid-template-columns:170px repeat(${totalCycles},${cellW}px);gap:3px;align-items:center;min-width:${170+totalCycles*(cellW+3)}px;">`;

  html += '<div></div>';
  for(let c=1;c<=totalCycles;c++){
    html += `<div style="font-size:11px;color:var(--muted);text-align:center;font-family:var(--mono);">T${c}</div>`;
  }

  rows.forEach((r,pos)=>{
    const instr = instrs[r.idx];
    html += `<div style="font-size:12px;color:var(--text);white-space:nowrap;padding-right:8px;font-family:var(--mono);">I${r.idx+1} ${instr.raw}</div>`;
    const map = { [r.IF]:'IF', [r.ID]:'ID', [r.EX]:'EX', [r.MEM]:'MEM', [r.WB]:'WB' };
    for(let c=1;c<=totalCycles;c++){
      if(map[c]){
        const col = Q7_STAGE_COLOR[map[c]];
        html += `<div style="height:28px;border-radius:6px;display:flex;align-items:center;justify-content:center;font-size:11px;font-weight:600;font-family:var(--mono);background:${col.bg};color:${col.fg};">${map[c]}</div>`;
      } else if(c>r.IF && c<r.WB){
        html += `<div class="stall" style="height:28px;border-radius:6px;border:1px dashed var(--line);display:flex;align-items:center;justify-content:center;font-size:10px;font-family:var(--mono);">stall</div>`;
      } else {
        html += '<div></div>';
      }
    }
  });

  html += '</div></div>';
  return { html, totalCycles };
}

function q7StallsFor(order){
  // count stall slots as gaps between IF and ID beyond the ideal 1-cycle offset
  let stalls = 0;
  order.forEach(r=>{ stalls += (r.ID - r.IF - 1); });
  return stalls;
}

function runQ7(){
  const lines = document.getElementById('q7-prog').value.split('\n').map(l=>l.trim()).filter(Boolean);
  if(lines.length===0){
    document.getElementById('q7-out').textContent = 'Enter at least one instruction.';
    document.getElementById('q7-tables').innerHTML = '';
    return;
  }
  const instrs = lines.map(q7ParseInstr);

  // ORIGINAL order schedule (using same greedy timing but forced to program order)
  const origOrder = [];
  {
    const wbCycle = new Array(instrs.length).fill(null);
    const deps = q7BuildDeps(instrs);
    let ifC = 0;
    for(let i=0;i<instrs.length;i++){
      ifC += 1;
      let minID = ifC+1;
      for(const d of deps[i]) if(wbCycle[d]!==null) minID = Math.max(minID, wbCycle[d]+1);
      const idC=minID, exC=idC+1, memC=idC+2, wbC=idC+3;
      wbCycle[i]=wbC;
      origOrder.push({ idx:i, IF:ifC, ID:idC, EX:exC, MEM:memC, WB:wbC });
    }
  }

  const rescheduled = q7Schedule(instrs);

  const origStalls = q7StallsFor(origOrder);
  const newStalls = q7StallsFor(rescheduled);

  const t1 = q7RenderTable(instrs, origOrder, 'BEFORE — original program order', origStalls);
  const t2 = q7RenderTable(instrs, rescheduled, 'AFTER — scheduler-reordered (dependence-preserving)', newStalls);
  document.getElementById('q7-tables').innerHTML = t1.html + t2.html;

  let out = `Simplified list scheduler — reorders independent instructions to fill\n`;
  out += `stall slots left by RAW/WAW/WAR dependences, without changing program semantics.\n`;
  out += '='.repeat(70) + '\n\n';

  out += `Original order   : ${instrs.map(i=>i.raw).join('  |  ')}\n`;
  out += `Scheduled order  : ${rescheduled.map(r=>instrs[r.idx].raw).join('  |  ')}\n\n`;

  out += `Stall cycles BEFORE scheduling : ${origStalls}\n`;
  out += `Stall cycles AFTER  scheduling : ${newStalls}\n`;
  out += `Reduction                      : ${origStalls-newStalls} cycle(s)\n\n`;

  out += `Reordering moves independent later instructions earlier to fill the gap\n`;
  out += `while a dependent instruction is waiting on its producer's writeback —\n`;
  out += `RAW, WAW (same destination) and WAR (write-after-read) dependences are\n`;
  out += `all preserved, so the reordering never changes the program's meaning.`;

  document.getElementById('q7-out').textContent = out;
}

function q7LoadDefault(){
  document.getElementById('q7-prog').value = `ADD R1, R2, R3
SUB R4, R1, R5
MUL R6, R7, R8
AND R9, R6, R10
OR  R11, R12, R13`;
  document.getElementById('q7-out').textContent = 'Default sequence loaded (I2 depends on I1; I4 depends on I3; I3 and I5 are independent). Click SCHEDULE.';
  document.getElementById('q7-tables').innerHTML = '';
}

document.addEventListener('DOMContentLoaded', ()=>{
  const ta = document.getElementById('q7-prog');
  if(ta && !ta.value.trim()){
    ta.value = `ADD R1, R2, R3
SUB R4, R1, R5
MUL R6, R7, R8
AND R9, R6, R10
OR  R11, R12, R13`;
  }
});
