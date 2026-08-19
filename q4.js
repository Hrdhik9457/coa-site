// Programming Question 4 — Microprogrammed Control Unit Simulator
// Control Memory = array of microinstructions; each microinstruction is a set of control-signal bits.
// We "execute" a microprogram for a simple ADD instruction, printing asserted control signals each step.

const q4SignalList = ['PCout','MARin','MEMr','MDRout','IRin','IRout','Ain','ALUadd','ALUand','ALUor','ALUsub','Gout','Bin','MDRin','MEMw','ACin','ACout','PCinc','END'];

// Control memory: each row is a microinstruction = list of asserted signal names + a note.
// Rows 0-3 are shared FETCH microinstructions; rows 4+ are EXECUTE for ADD.
const q4ControlMemoryDefault = [
  { label:'F0', signals:['PCout','MARin'],           note:'PC → MAR (address of next instruction)' },
  { label:'F1', signals:['MEMr','MDRout','IRin','PCinc'], note:'Read memory, load IR, increment PC' },
  { label:'F2', signals:['IRout'],                    note:'Decode: IR opcode drives control memory address' },
  { label:'E0', signals:['IRout','MARin'],            note:'Operand address (from IR) → MAR' },
  { label:'E1', signals:['MEMr','MDRout','Bin'],      note:'Read operand from memory → B register' },
  { label:'E2', signals:['ACout','Ain'],              note:'AC → A register (ALU input)' },
  { label:'E3', signals:['ALUadd','Gout'],            note:'ALU computes A + B → result bus' },
  { label:'E4', signals:['ACin'],                     note:'Result bus → AC (store sum)' },
  { label:'E5', signals:['END'],                      note:'Microprogram complete — back to fetch' },
];

function q4RenderSignals(containerId, activeSignals){
  const el = document.getElementById(containerId);
  el.innerHTML = q4SignalList.map(s=>{
    const on = activeSignals.includes(s);
    return `<span class="flag ${on?'on':'off'}">${s}</span>`;
  }).join('');
}

function q4ParseMem(){
  // allow user to edit micro-program as "LABEL: sig1,sig2,... | note"
  const raw = document.getElementById('q4-ucode').value;
  const lines = raw.split('\n').map(l=>l.trim()).filter(Boolean);
  return lines.map(line=>{
    const [head, note] = line.split('|');
    const [label, sigPart] = head.split(':');
    const signals = (sigPart||'').split(',').map(s=>s.trim()).filter(Boolean);
    return { label: (label||'').trim(), signals, note: (note||'').trim() };
  });
}

function q4Default(){
  document.getElementById('q4-ucode').value = q4ControlMemoryDefault
    .map(r=>`${r.label}: ${r.signals.join(',')} | ${r.note}`).join('\n');
  document.getElementById('q4-out').textContent = 'Control memory reset to default. Click RUN MICROPROGRAM.';
  document.getElementById('q4-cm-table').innerHTML='';
}

function runQ4(){
  let uprog;
  try{ uprog = q4ParseMem(); }
  catch(e){ document.getElementById('q4-out').textContent = 'Parse error: '+e.message; return; }

  if(uprog.length===0){
    document.getElementById('q4-out').textContent = 'Control memory is empty — nothing to run.';
    return;
  }

  // Render control memory as a table (this is literally the microcode ROM contents)
  let tbl = '<table><tr><th>μAddr</th><th>Label</th><th>Asserted signals</th><th>Meaning</th></tr>';
  uprog.forEach((row,i)=>{
    tbl += `<tr><td>${i}</td><td>${row.label}</td><td>${row.signals.join(', ')||'—'}</td><td style="text-align:left">${row.note}</td></tr>`;
  });
  tbl += '</table>';
  document.getElementById('q4-cm-table').innerHTML = tbl;

  // "Execute" the microprogram top to bottom, treating a signal named END as the halt bit.
  let out = `Executing microprogram for a simple ADD instruction\n`;
  out += `(Control Memory has ${uprog.length} microinstructions — each cell is a set of control-signal bits)\n`;
  out += '='.repeat(70) + '\n\n';

  let step = 0;
  let halted = false;
  for(const row of uprog){
    step++;
    out += `Step ${step}  [${row.label}]  PC=${step-1}\n`;
    out += `  Asserted: { ${row.signals.join(', ') || '(none)'} }\n`;
    out += `  ${row.note}\n\n`;
    q4RenderSignals('q4-signals-live', row.signals); // last one rendered persists visually as "current"
    if(row.signals.includes('END')){ halted = true; break; }
  }

  if(halted){
    out += `Microprogram signalled END — control unit branches μPC back to the fetch\n`;
    out += `microinstruction (F0) to begin the next instruction cycle.`;
  } else {
    out += `(Reached end of control memory without an explicit END signal.)`;
  }

  document.getElementById('q4-out').textContent = out;
}

// initialize default program into the textarea on first load
document.addEventListener('DOMContentLoaded', ()=>{
  const ta = document.getElementById('q4-ucode');
  if(ta && !ta.value.trim()){
    ta.value = q4ControlMemoryDefault.map(r=>`${r.label}: ${r.signals.join(',')} | ${r.note}`).join('\n');
  }
});
