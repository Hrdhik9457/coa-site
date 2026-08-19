const M1Q7_CODE = `        .data
arr:    .word   10, 20, 30, 40, 50
size:   .word   5
msg:    .asciiz "Reversed array: "
sp:     .asciiz " "

        .text
        .globl main
main:
        la      $t0, arr        # $t0 = base address (left index ptr)
        lw      $t1, size       # $t1 = n
        addi    $t1, $t1, -1    # $t1 = n-1
        sll     $t1, $t1, 2     # $t1 = (n-1)*4 byte offset
        add     $t2, $t0, $t1   # $t2 = address of last element (right ptr)

reverse_loop:
        bge     $t0, $t2, print   # stop when left ptr >= right ptr

        lw      $t3, 0($t0)     # $t3 = arr[left]   (indexed addressing)
        lw      $t4, 0($t2)     # $t4 = arr[right]  (indexed addressing)

        sw      $t4, 0($t0)     # arr[left]  = old arr[right]
        sw      $t3, 0($t2)     # arr[right] = old arr[left]

        addi    $t0, $t0, 4     # left ptr++ (walk inward)
        addi    $t2, $t2, -4    # right ptr-- (walk inward)
        j       reverse_loop

print:
        li      $v0, 4
        la      $a0, msg
        syscall                # print "Reversed array: "

        la      $t5, arr       # fresh pointer for output loop
        li      $t6, 5         # counter
print_loop:
        beqz    $t6, exit
        lw      $a0, 0($t5)
        li      $v0, 1
        syscall                # print integer
        li      $v0, 4
        la      $a0, sp
        syscall                # print separator
        addi    $t5, $t5, 4
        addi    $t6, $t6, -1
        j       print_loop

exit:
        li      $v0, 10
        syscall`;

document.getElementById('m1q7-code').textContent = M1Q7_CODE;

let m1q7Arr = [10,20,30,40,50];
let m1q7Left = 0, m1q7Right = m1q7Arr.length - 1;
let m1q7Done = false;

function m1q7Addr(i){ return 1000 + i*4; }

function renderM1Q7(){
  const arrWrap = document.getElementById('m1q7-arr');
  arrWrap.innerHTML = `<div style="display:flex;gap:8px;justify-content:center;flex-wrap:wrap;padding:6px 0;">` +
    m1q7Arr.map((v,i)=>{
      let bg = 'var(--panel2)', bd = 'var(--line)', col = 'var(--text)';
      if(m1q7Done){ bd = 'var(--accent)'; col = 'var(--accent)'; }
      else if(i === m1q7Left || i === m1q7Right){ bd = 'var(--accent2)'; col = 'var(--accent2)'; }
      return `<div style="text-align:center;min-width:64px;">
        <div style="height:52px;display:flex;align-items:center;justify-content:center;background:${bg};border:1px solid ${bd};border-radius:6px;font-family:var(--mono);font-size:16px;font-weight:700;color:${col};">${v}</div>
        <div style="font-family:var(--mono);font-size:11px;color:var(--muted);margin-top:4px;">[${i}]</div>
        <div style="font-family:var(--mono);font-size:10px;color:#4c5b70;">0x${m1q7Addr(i).toString(16)}</div>
      </div>`;
    }).join('') + `</div>`;

  const out = document.getElementById('m1q7-out');
  const stepBtn = document.querySelector('button[onclick="stepM1Q7()"]');

  if(m1q7Done){
    document.getElementById('m1q7-regs').innerHTML = '';
    stepBtn.disabled = true;
    out.innerHTML = 'Done — bge $t0,$t2,print fired. Array fully reversed: [' + m1q7Arr.join(', ') + ']';
  } else {
    stepBtn.disabled = false;
    m1q7RenderRegs();
  }
}

function m1q7RenderRegs(){
  document.getElementById('m1q7-regs').innerHTML =
    `<div class="reg"><div class="k">$t0 (left)</div><div class="v">0x${m1q7Addr(m1q7Left).toString(16)}</div></div>` +
    `<div class="reg"><div class="k">$t2 (right)</div><div class="v">0x${m1q7Addr(m1q7Right).toString(16)}</div></div>`;
}

function stepM1Q7(){
  if(m1q7Done) return;
  if(m1q7Left >= m1q7Right){
    m1q7Done = true;
    renderM1Q7();
    return;
  }
  const tmp = m1q7Arr[m1q7Left];
  m1q7Arr[m1q7Left] = m1q7Arr[m1q7Right];
  m1q7Arr[m1q7Right] = tmp;
  document.getElementById('m1q7-out').textContent =
    'swap arr[' + m1q7Left + '] \u2194 arr[' + m1q7Right + ']   (lw $t3,0($t0) \u00b7 lw $t4,0($t2) \u00b7 sw both back)';
  m1q7Left++; m1q7Right--;
  renderM1Q7();
}

function resetM1Q7(){
  m1q7Arr = [10,20,30,40,50];
  m1q7Left = 0; m1q7Right = m1q7Arr.length - 1; m1q7Done = false;
  document.getElementById('m1q7-out').textContent = 'Press STEP to begin — this mirrors the $t0 / $t2 pointer walk in the source above.';
  renderM1Q7();
}

renderM1Q7();
