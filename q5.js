// Programming Question 5 — 5-Stage Pipeline Simulator (no hazard handling)
// Stages: IF (Fetch), ID (Decode), EX (Execute), MEM (Memory), WB (Writeback)
// For N instructions, print a timing diagram: which instruction is in which stage, each cycle.

const q5Stages = ['IF','ID','EX','MEM','WB'];

function q5ParseInstrs(text){
  return text.split('\n').map(l=>l.trim()).filter(Boolean);
}

// Build the timing table with NO hazard handling: instruction i simply enters
// stage s at cycle (i + s), one cycle after entering the previous stage.
function q5BuildSchedule(instrs){
  const n = instrs.length;
  // schedule[i] = array of {stage, cycle} for instruction i
  const schedule = instrs.map((instr,i)=>{
    return q5Stages.map((st,s)=>({ stage: st, cycle: i + s + 1 })); // cycles are 1-indexed
  });
  const totalCycles = n + q5Stages.length - 1;
  return { schedule, totalCycles };
}

function q5RenderTable(instrs, schedule, totalCycles){
  let html = '<table><tr><th>Instr \\ Cycle</th>';
  for(let c=1;c<=totalCycles;c++) html += `<th>${c}</th>`;
  html += '</tr>';

  instrs.forEach((instr,i)=>{
    html += `<tr><td style="text-align:left">${instr}</td>`;
    // map cycle -> stage for this instruction
    const cycleMap = {};
    schedule[i].forEach(({stage,cycle})=>{ cycleMap[cycle]=stage; });
    for(let c=1;c<=totalCycles;c++){
      const st = cycleMap[c];
      html += st ? `<td>${st}</td>` : `<td></td>`;
    }
    html += '</tr>';
  });
  html += '</table>';
  return html;
}

function runQ5(){
  const instrs = q5ParseInstrs(document.getElementById('q5-prog').value);
  if(instrs.length===0){
    document.getElementById('q5-out').textContent = 'Enter at least one instruction.';
    document.getElementById('q5-table').innerHTML = '';
    return;
  }

  const { schedule, totalCycles } = q5BuildSchedule(instrs);
  document.getElementById('q5-table').innerHTML = q5RenderTable(instrs, schedule, totalCycles);

  let out = `${instrs.length} instructions, ideal 5-stage pipeline (IF-ID-EX-MEM-WB), no hazard handling.\n`;
  out += `Total cycles = N + (stages-1) = ${instrs.length} + 4 = ${totalCycles}\n`;
  out += '='.repeat(60) + '\n\n';
  instrs.forEach((instr,i)=>{
    const stagesStr = schedule[i].map(s=>`${s.stage}@c${s.cycle}`).join(' → ');
    out += `I${i+1}  ${instr.padEnd(16)}  ${stagesStr}\n`;
  });
  out += `\nEach instruction enters a new stage one cycle after entering the previous\n`;
  out += `stage, and one cycle after the previous instruction entered that same stage —\n`;
  out += `this is the steady-state throughput of one instruction completed per cycle\n`;
  out += `once the pipeline is full (from cycle ${q5Stages.length} onward here).`;

  document.getElementById('q5-out').textContent = out;
}

function q5LoadDefault(){
  document.getElementById('q5-prog').value = `ADD R1, R2, R3
SUB R4, R1, R5
AND R6, R4, R7
OR  R8, R6, R9
XOR R10, R8, R11`;
  document.getElementById('q5-out').textContent = 'Default 5-instruction sequence loaded. Click RUN.';
  document.getElementById('q5-table').innerHTML = '';
}

document.addEventListener('DOMContentLoaded', ()=>{
  const ta = document.getElementById('q5-prog');
  if(ta && !ta.value.trim()){
    ta.value = `ADD R1, R2, R3
SUB R4, R1, R5
AND R6, R4, R7
OR  R8, R6, R9
XOR R10, R8, R11`;
  }
});
