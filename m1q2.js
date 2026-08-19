const M1Q2_CODE = `.text
.globl main
main:
    # $s0, $s1, $s2 hold the three numbers
    move $s3, $s0        # assume $s0 is largest

    slt  $t0, $s3, $s1   # t0 = 1 if s3 < s1
    beq  $t0, $zero, skip1
    move $s3, $s1
skip1:
    slt  $t0, $s3, $s2   # t0 = 1 if s3 < s2
    beq  $t0, $zero, skip2
    move $s3, $s2
skip2:
    # result is in $s3

    li   $v0, 10
    syscall`;

document.getElementById('m1q2-code').textContent = M1Q2_CODE;

function m1q2RenderRegs(regs){
  document.getElementById('m1q2-regs').innerHTML = Object.entries(regs).map(([k,v])=>
    `<div class="reg"><div class="k">${k}</div><div class="v">${v}</div></div>`
  ).join('');
}

function runM1Q2(){
  const s0 = parseInt(document.getElementById('m1q2-s0').value);
  const s1 = parseInt(document.getElementById('m1q2-s1').value);
  const s2 = parseInt(document.getElementById('m1q2-s2').value);
  const out = document.getElementById('m1q2-out');
  if([s0,s1,s2].some(isNaN)){
    out.innerHTML = '<span style="color:var(--accent2)">Enter valid integers for all three registers.</span>';
    return;
  }
  let s3 = s0;
  const log = [];
  log.push('$s3 <- $s0 = ' + s3);

  const t0a = s3 < s1 ? 1 : 0;
  log.push('slt $t0, $s3, $s1  ->  $t0 = ' + t0a);
  if(t0a===0){ log.push('beq $t0, $zero, skip1  -> taken, $s3 unchanged'); }
  else { s3 = s1; log.push('beq not taken -> $s3 <- $s1 = ' + s3); }

  const t0b = s3 < s2 ? 1 : 0;
  log.push('slt $t0, $s3, $s2  ->  $t0 = ' + t0b);
  if(t0b===0){ log.push('beq $t0, $zero, skip2  -> taken, $s3 unchanged'); }
  else { s3 = s2; log.push('beq not taken -> $s3 <- $s2 = ' + s3); }

  log.push('');
  log.push('Final: $s3 = ' + s3);
  m1q2RenderRegs({ $s0: s0, $s1: s1, $s2: s2, $s3: s3 });
  out.textContent = log.join('\n');
}
