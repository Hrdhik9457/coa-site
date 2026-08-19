// Programming Question 6 — Extend the pipeline simulator to DETECT a RAW hazard
// between consecutive instructions and insert the correct number of stall cycles.
//
// Model: register read happens in ID, register write happens in WB.
// A RAW hazard exists when a later instruction's source register was written
// by an earlier, still-in-flight instruction's destination register.
// With no forwarding, instruction i's ID stage must not start until the
// producing instruction's WB stage has completed (i.e. ID_i must start at or
// after WB_producer's cycle + 1... but here we use the common textbook rule:
// ID must be delayed until the cycle AFTER the producer's WB, since WB writes
// in the first half of the cycle and ID reads in the second half is a
// forwarding-style optimization we are NOT assuming — the simpler "wait for
// WB to fully complete" rule is used, matching Figure 7.1-style stall diagrams).

const q6Stages = ['IF','ID','EX','MEM','WB'];

// Parse "OP DEST, SRC1, SRC2" — DEST is the register written; SRC1/SRC2 are read.
// Loosely tolerant of formats like "ADD R1, R2, R3" or "STORE R4, R5" (no dest -> null).
function q6ParseInstr(line){
  const m = line.match(/^([A-Za-z]+)\s+(.*)$/);
  if(!m) return { raw: line, op:line, dest:null, srcs:[] };
  const op = m[1].toUpperCase();
  const operands = m[2].split(',').map(s=>s.trim()).filter(Boolean);

  // STORE-like ops read all operands, write none. Everything else: first operand
  // is destination, remaining are sources.
  if(op==='STORE' || op==='ST' || op==='CMP' || op==='BEQ' || op==='BNE'){
    return { raw: line, op, dest: null, srcs: operands };
  }
  const [dest, ...srcs] = operands;
  return { raw: line, op, dest: dest||null, srcs };
}

function q6DetectAndSchedule(lines){
  const instrs = lines.map(q6ParseInstr);
  const n = instrs.length;
  const schedule = []; // schedule[i] = [{stage,cycle}]
  const stallInfo = [];

  let prevIDCycle = 0; // ID cycle of the previous instruction in program order (post-stall)
  let idStart = 1;     // this instruction's ID cycle (IF is always idStart-1, i.e. one earlier)

  for(let i=0;i<n;i++){
    let ifCycle, myIdStart;
    if(i===0){
      ifCycle = 1; myIdStart = 2;
    } else {
      ifCycle = schedule[i-1][0].cycle + 1; // IF right after previous instruction's IF
      myIdStart = Math.max(ifCycle+1, prevIDCycle+1);
    }

    // check RAW hazard against EVERY earlier still-in-flight instruction
    let stallCycles = 0;
    let hazardWith = null, hazardReg = null;
    for(let j=i-1;j>=0;j--){
      if(!instrs[j].dest) continue;
      if(instrs[i].srcs.includes(instrs[j].dest)){
        const producerWB = schedule[j][4].cycle; // WB cycle of producer
        const requiredID = producerWB + 1; // must not read until after WB completes
        if(requiredID > myIdStart){
          const extra = requiredID - myIdStart;
          if(extra > stallCycles){ stallCycles = extra; hazardWith = j; hazardReg = instrs[j].dest; }
        }
      }
    }
    myIdStart += stallCycles;

    const rows = q6Stages.map((st,s)=>{
      if(s===0) return { stage:st, cycle: ifCycle };
      return { stage: st, cycle: myIdStart + (s-1) };
    });
    schedule.push(rows);
    stallInfo.push({ stallCycles, hazardWith, hazardReg });
    prevIDCycle = myIdStart;
  }

  const totalCycles = Math.max(...schedule.map(s=>s[4].cycle));
  return { instrs, schedule, stallInfo, totalCycles };
}

const Q6_STAGE_COLOR = {
  IF:  { bg: 'rgba(94,230,208,.16)',  fg: '#5ee6d0' },
  ID:  { bg: 'rgba(160,140,255,.18)', fg: '#b9a8ff' },
  EX:  { bg: 'rgba(150,220,120,.18)', fg: '#a6e88a' },
  MEM: { bg: 'rgba(255,200,90,.18)',  fg: '#ffcf6b' },
  WB:  { bg: 'rgba(255,110,110,.18)', fg: '#ff8f8f' }
};

function q6RenderTable(instrs, schedule, totalCycles){
  const cellW = 34;
  let html = '<div class="pt-wrap" style="overflow-x:auto;padding:4px 0;">';
  html += `<div class="pt-grid" style="display:grid;grid-template-columns:170px repeat(${totalCycles},${cellW}px);gap:3px;align-items:center;min-width:${170+totalCycles*(cellW+3)}px;">`;

  html += '<div></div>';
  for(let c=1;c<=totalCycles;c++){
    html += `<div style="font-size:11px;color:var(--muted);text-align:center;font-family:var(--mono);">T${c}</div>`;
  }

  instrs.forEach((instr,i)=>{
    html += `<div style="font-size:12px;color:var(--text);white-space:nowrap;padding-right:8px;font-family:var(--mono);">I${i+1} ${instr.raw}</div>`;
    const cycleMap = {};
    schedule[i].forEach(({stage,cycle})=>{ cycleMap[cycle]=stage; });
    const occupied = schedule[i].map(r=>r.cycle);
    const minC = Math.min(...occupied), maxC = Math.max(...occupied);
    for(let c=1;c<=totalCycles;c++){
      if(cycleMap[c]){
        const col = Q6_STAGE_COLOR[cycleMap[c]];
        html += `<div style="height:28px;border-radius:6px;display:flex;align-items:center;justify-content:center;font-size:11px;font-weight:600;font-family:var(--mono);background:${col.bg};color:${col.fg};">${cycleMap[c]}</div>`;
      } else if(c>minC && c<maxC){
        html += `<div class="stall" style="height:28px;border-radius:6px;border:1px dashed var(--line);display:flex;align-items:center;justify-content:center;font-size:10px;font-family:var(--mono);">stall</div>`;
      } else {
        html += '<div></div>';
      }
    }
  });

  html += '</div></div>';
  return html;
}

function runQ6(){
  const lines = document.getElementById('q6-prog').value.split('\n').map(l=>l.trim()).filter(Boolean);
  if(lines.length===0){
    document.getElementById('q6-out').textContent = 'Enter at least one instruction.';
    document.getElementById('q6-table').innerHTML = '';
    return;
  }

  const { instrs, schedule, stallInfo, totalCycles } = q6DetectAndSchedule(lines);
  document.getElementById('q6-table').innerHTML = q6RenderTable(instrs, schedule, totalCycles);

  let out = `RAW hazard detection over ${instrs.length} instructions (no forwarding assumed —\n`;
  out += `a dependent instruction's ID must wait until the producer's WB has completed).\n`;
  out += '='.repeat(70) + '\n\n';

  let totalStalls = 0;
  instrs.forEach((instr,i)=>{
    const {stallCycles, hazardWith, hazardReg} = stallInfo[i];
    totalStalls += stallCycles;
    const stagesStr = schedule[i].map(s=>`${s.stage}@c${s.cycle}`).join(' → ');
    out += `I${i+1}  ${instr.raw.padEnd(18)}`;
    out += ` dest=${instr.dest||'-'}  srcs=[${instr.srcs.join(',')||'-'}]\n`;
    out += `      ${stagesStr}\n`;
    if(stallCycles>0){
      out += `      ⚠ RAW hazard: reads R${hazardReg?.replace(/^R/i,'')||hazardReg} written by I${hazardWith+1} → inserted ${stallCycles} stall cycle(s)\n`;
    }
    out += '\n';
  });

  out += `Total stall cycles inserted: ${totalStalls}\n`;
  out += `Total cycles: ${totalCycles}  (vs ${instrs.length + q6Stages.length - 1} with no hazards)`;

  document.getElementById('q6-out').textContent = out;
}

function q6LoadDefault(){
  document.getElementById('q6-prog').value = `ADD R1, R2, R3
SUB R4, R1, R5
AND R6, R4, R7
OR  R8, R9, R10
MUL R11, R8, R6`;
  document.getElementById('q6-out').textContent = 'Default sequence with RAW hazards loaded. Click DETECT & RUN.';
  document.getElementById('q6-table').innerHTML = '';
}

document.addEventListener('DOMContentLoaded', ()=>{
  const ta = document.getElementById('q6-prog');
  if(ta && !ta.value.trim()){
    ta.value = `ADD R1, R2, R3
SUB R4, R1, R5
AND R6, R4, R7
OR  R8, R9, R10
MUL R11, R8, R6`;
  }
});
