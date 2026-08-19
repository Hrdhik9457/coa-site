const M1Q3_CODE = `.text
.globl main
main:
    # n is in $s0
    li   $t0, 1          # t0 = running product
    move $t1, $s0        # t1 = counter = n

loop:
    beq  $t1, $zero, done
    mul  $t0, $t0, $t1
    addi $t1, $t1, -1
    j    loop

done:
    move $s1, $t0         # result in $s1
    li   $v0, 10
    syscall`;

document.getElementById('m1q3-code').textContent = M1Q3_CODE;

function m1q3RenderRegs(regs){
  document.getElementById('m1q3-regs').innerHTML = Object.entries(regs).map(([k,v])=>
    `<div class="reg"><div class="k">${k}</div><div class="v">${v}</div></div>`
  ).join('');
}

function runM1Q3(){
  const n = parseInt(document.getElementById('m1q3-n').value);
  const out = document.getElementById('m1q3-out');
  if(isNaN(n) || n < 0){
    out.innerHTML = '<span style="color:var(--accent2)">Enter a non-negative integer for n.</span>';
    return;
  }
  if(n > 12){
    out.innerHTML = '<span style="color:var(--accent2)">Keep n at 12 or below in this simulator to avoid overflow.</span>';
    return;
  }
  let t0 = 1, t1 = n;
  const log = [];
  log.push('$t0 <- 1        (running product)');
  log.push('$t1 <- $s0 = ' + n + '   (counter)');
  log.push('');
  while(t1 !== 0){
    const next = t0 * t1;
    log.push('loop: $t1=' + t1 + ' != 0  ->  $t0 = $t0*$t1 = ' + next + ' ,  $t1 <- $t1-1 = ' + (t1-1));
    t0 = next;
    t1 = t1 - 1;
  }
  log.push('loop: $t1=0  ->  branch to done');
  log.push('');
  log.push('$s1 <- $t0 = ' + t0 + '   (final result, ' + n + '! = ' + t0 + ')');
  m1q3RenderRegs({ '$s0 (n)': n, $t0: t0, $t1: t1, '$s1 (result)': t0 });
  out.textContent = log.join('\n');
}
