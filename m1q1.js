const M1Q1_CODE = `.data
prompt1: .asciiz "Enter first integer: "
prompt2: .asciiz "Enter second integer: "
result:  .asciiz "Sum = "

.text
.globl main
main:
    li   $v0, 4
    la   $a0, prompt1
    syscall

    li   $v0, 5
    syscall
    move $t0, $v0

    li   $v0, 4
    la   $a0, prompt2
    syscall

    li   $v0, 5
    syscall
    move $t1, $v0

    add  $t2, $t0, $t1

    li   $v0, 4
    la   $a0, result
    syscall

    move $a0, $t2
    li   $v0, 1
    syscall

    li   $v0, 10
    syscall`;

document.getElementById('m1q1-code').textContent = M1Q1_CODE;

function m1q1RenderRegs(regs){
  document.getElementById('m1q1-regs').innerHTML = Object.entries(regs).map(([k,v])=>
    `<div class="reg"><div class="k">${k}</div><div class="v">${v}</div></div>`
  ).join('');
}

function runM1Q1(){
  const a = parseInt(document.getElementById('m1q1-a').value);
  const b = parseInt(document.getElementById('m1q1-b').value);
  const out = document.getElementById('m1q1-out');
  if(isNaN(a) || isNaN(b)){
    out.innerHTML = '<span style="color:var(--accent2)">Enter two valid integers first.</span>';
    return;
  }
  const t2 = a + b;
  const log = [];
  log.push('=== CONSOLE ===');
  log.push('Enter first integer: ' + a);
  log.push('Enter second integer: ' + b);
  log.push('Sum = ' + t2);
  log.push('');
  log.push('=== REGISTER TRACE ===');
  log.push('$t0 <- ' + a + '   (first input, syscall 5)');
  log.push('$t1 <- ' + b + '   (second input, syscall 5)');
  log.push('$t2 <- $t0 + $t1 = ' + t2 + '   (add instruction)');
  log.push('$a0 <- $t2, syscall 1 prints ' + t2);
  m1q1RenderRegs({ $t0: a, $t1: b, $t2: t2 });
  out.textContent = log.join('\n');
}
