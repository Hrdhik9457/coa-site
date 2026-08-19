const M1Q4_CODE = `#include <stdio.h>

#define MEM_SIZE 16

int main() {
    int memory[MEM_SIZE] = {0};
    /* hand-crafted instruction set: opcode, addr
       0 = LOAD, 1 = ADD, 2 = STORE, 3 = HALT */
    int program[4][2] = {
        {0, 5},   /* LOAD  5 */
        {1, 6},   /* ADD   6 */
        {2, 7},   /* STORE 7 */
        {3, 0}    /* HALT     */
    };

    memory[5] = 20;   /* operand for LOAD */
    memory[6] = 15;   /* operand for ADD  */

    int PC = 0, IR = 0, MAR = 0, MBR = 0, AC = 0;
    int cycle = 0;

    while (1) {
        cycle++;

        /* ---- FETCH ---- */
        MAR = PC;
        IR  = program[PC][0];
        int addr = program[PC][1];
        PC  = PC + 1;

        printf("Cycle %d FETCH:  PC=%d IR=%d MAR=%d MBR=%d AC=%d\\n",
               cycle, PC, IR, MAR, MBR, AC);

        if (IR == 3) { /* HALT */
            printf("Cycle %d EXECUTE: HALT\\n", cycle);
            break;
        }

        /* ---- EXECUTE ---- */
        MAR = addr;
        if (IR == 0) {          /* LOAD */
            MBR = memory[MAR];
            AC  = MBR;
        } else if (IR == 1) {   /* ADD */
            MBR = memory[MAR];
            AC  = AC + MBR;
        } else if (IR == 2) {   /* STORE */
            MBR = AC;
            memory[MAR] = MBR;
        }

        printf("Cycle %d EXECUTE: PC=%d IR=%d MAR=%d MBR=%d AC=%d\\n",
               cycle, PC, IR, MAR, MBR, AC);
    }

    printf("Final AC = %d, memory[7] = %d\\n", AC, memory[7]);
    return 0;
}`;

document.getElementById('m1q4-code').textContent = M1Q4_CODE;

function m1q4RenderRegs(regs){
  document.getElementById('m1q4-regs').innerHTML = Object.entries(regs).map(([k,v])=>
    `<div class="reg"><div class="k">${k}</div><div class="v">${v}</div></div>`
  ).join('');
}

function runM1Q4(){
  const m5 = parseInt(document.getElementById('m1q4-m5').value);
  const m6 = parseInt(document.getElementById('m1q4-m6').value);
  const out = document.getElementById('m1q4-out');
  if(isNaN(m5) || isNaN(m6)){
    out.innerHTML = '<span style="color:var(--accent2)">Enter valid integers for M[5] and M[6].</span>';
    return;
  }

  const memory = {5: m5, 6: m6, 7: 0};
  const program = [[0,5],[1,6],[2,7],[3,0]];
  const opNames = {0:'LOAD',1:'ADD',2:'STORE',3:'HALT'};

  let PC=0, IR=0, MAR=0, MBR=0, AC=0, cycle=0;
  const log = [];

  while(true){
    cycle++;
    MAR = PC;
    IR = program[PC][0];
    const addr = program[PC][1];
    PC = PC + 1;

    log.push(`Cycle ${cycle} FETCH:  PC=${PC} IR=${opNames[IR]} MAR=${MAR} MBR=${MBR} AC=${AC}`);

    if(IR === 3){
      log.push(`Cycle ${cycle} EXECUTE: HALT`);
      m1q4RenderRegs({PC,IR:'HALT',MAR,MBR,AC});
      break;
    }

    MAR = addr;
    if(IR === 0){ MBR = memory[MAR]; AC = MBR; }
    else if(IR === 1){ MBR = memory[MAR]; AC = AC + MBR; }
    else if(IR === 2){ MBR = AC; memory[MAR] = MBR; }

    log.push(`Cycle ${cycle} EXECUTE: PC=${PC} IR=${opNames[IR]} MAR=${MAR} MBR=${MBR} AC=${AC}`);
    m1q4RenderRegs({PC, IR: opNames[IR], MAR, MBR, AC});

    if(cycle > 20){ log.push('Safety stop.'); break; }
  }

  log.push('');
  log.push(`Final AC = ${AC}, memory[7] = ${memory[7]}`);
  out.textContent = log.join('\n');
}
