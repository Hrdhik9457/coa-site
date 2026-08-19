function q1ParseMem(text){
  const mem = new Array(16).fill(0);
  text.split('\n').forEach(line=>{
    line = line.trim();
    if(!line) return;
    const [a,v] = line.split(':').map(s=>s.trim());
    if(a!==undefined && v!==undefined) mem[parseInt(a)] = parseInt(v);
  });
  return mem;
}

function q1RenderRegs(regs){
  const grid = document.getElementById('q1-regs');
  grid.innerHTML = Object.entries(regs).map(([k,v])=>
    `<div class="reg"><div class="k">${k}</div><div class="v">${v}</div></div>`
  ).join('');
}

function runQ1(){
  const progLines = document.getElementById('q1-prog').value.split('\n').map(l=>l.trim()).filter(Boolean);
  const mem = q1ParseMem(document.getElementById('q1-mem').value);
  const intAfter = parseInt(document.getElementById('q1-int').value) || 0;

  // load program into memory starting at 0 (as encoded strings we re-parse at fetch time)
  const program = {}; // addr -> raw instr text
  progLines.forEach((line,i)=>{ program[i] = line; });

  let PC = 0, IR = '', MAR = 0, MBR = 0, AC = 0;
  let log = [];
  let cycle = 0;
  let interruptFired = false;

  function step(msg){ log.push(msg); }

  step(`=== INSTRUCTION CYCLE SIMULATION ===`);
  step(`Program loaded at addresses 0..${progLines.length-1}. Data memory cells shown as loaded.\n`);

  while(true){
    cycle++;
    if(!(PC in program)){ step(`PC=${PC} has no instruction — halting fetch loop.`); break; }

    // ---- FETCH ----
    step(`--- Cycle ${cycle} : FETCH ---`);
    MAR = PC;
    step(`  MAR ← PC        | MAR=${MAR}, PC=${PC}`);
    const raw = program[PC];
    IR = raw;
    step(`  MBR ← M[MAR]    | MBR/IR="${IR}"  (fetched from program store)`);
    PC = PC + 1;
    step(`  PC ← PC + 1     | PC=${PC}`);
    q1RenderRegs({PC,IR,MAR,MBR:IR,AC});

    // parse instruction: OPCODE ADDR [I]
    const parts = IR.split(/\s+/);
    const opcode = parts[0].toUpperCase();
    let addr = parts[1] !== undefined ? parseInt(parts[1]) : null;
    const indirect = parts[2] && parts[2].toUpperCase()==='I';

    if(opcode==='HALT'){
      step(`--- Cycle ${cycle} : EXECUTE ---`);
      step(`  HALT decoded. Stopping instruction cycle.`);
      break;
    }

    // ---- INDIRECT (if flagged) ----
    let effAddr = addr;
    if(indirect && addr!==null){
      step(`--- Cycle ${cycle} : INDIRECT ---`);
      MAR = addr;
      step(`  MAR ← IR(address)   | MAR=${MAR}`);
      MBR = mem[MAR];
      step(`  MBR ← M[MAR]        | MBR=${MBR}  (this is the EFFECTIVE address)`);
      effAddr = MBR;
      step(`  effective address = ${effAddr}`);
    }

    // ---- EXECUTE ----
    step(`--- Cycle ${cycle} : EXECUTE (${opcode}) ---`);
    if(opcode==='LOAD'){
      MAR = effAddr; MBR = mem[MAR]; AC = MBR;
      step(`  MAR ← ${effAddr}`);
      step(`  MBR ← M[MAR] = ${MBR}`);
      step(`  AC  ← MBR = ${AC}`);
    } else if(opcode==='ADD'){
      MAR = effAddr; MBR = mem[MAR]; AC = AC + MBR;
      step(`  MAR ← ${effAddr}`);
      step(`  MBR ← M[MAR] = ${MBR}`);
      step(`  AC  ← AC + MBR = ${AC}`);
    } else if(opcode==='STORE'){
      MAR = effAddr; MBR = AC; mem[MAR] = MBR;
      step(`  MAR ← ${effAddr}`);
      step(`  MBR ← AC = ${MBR}`);
      step(`  M[MAR] ← MBR   (memory[${MAR}] is now ${MBR})`);
    } else {
      step(`  Unknown opcode "${opcode}" — skipping.`);
    }
    q1RenderRegs({PC,IR,MAR,MBR,AC});

    // ---- INTERRUPT CHECK ----
    if(intAfter>0 && cycle===intAfter && !interruptFired){
      interruptFired = true;
      step(`--- Cycle ${cycle} : INTERRUPT ---`);
      step(`  Interrupt request detected after this cycle.`);
      step(`  Save PC to stack/interrupt-save location  | saved PC=${PC}`);
      step(`  PC ← ISR_ADDR (simulated as 0xFF)`);
      step(`  [servicing ISR — simulated as a no-op]`);
      step(`  PC ← restored = ${PC}   (control returns to interrupted program)`);
    }

    if(cycle>50){ step('Safety stop: too many cycles.'); break; }
  }

  step(`\n=== FINAL STATE ===`);
  step(`AC=${AC}  PC=${PC}  Memory[6..9]=[${mem.slice(6,10).join(', ')}]`);

  document.getElementById('q1-out').textContent = log.join('\n');
}
