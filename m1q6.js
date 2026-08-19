const M1Q6_CODE = `def effective_address(mode, operand, reg_val=None,
                       memory=None, index_val=0):
    memory = memory or {}

    if mode == "immediate":
        # the operand itself IS the value, no memory access
        return None, operand

    elif mode == "direct":
        # EA = address given directly in the instruction
        ea = operand
        return ea, memory.get(ea)

    elif mode == "indirect":
        # EA = contents of the address given (one extra fetch)
        pointer = memory.get(operand)
        ea = pointer
        return ea, memory.get(ea)

    elif mode == "register_indirect":
        # EA = contents of the named register
        ea = reg_val
        return ea, memory.get(ea)

    elif mode == "indexed":
        # EA = base address + index register value
        ea = operand + index_val
        return ea, memory.get(ea)

    raise ValueError("unknown addressing mode")


if __name__ == "__main__":
    mode = input("Mode: ")
    op   = int(input("Operand (immediate/address/base): "))
    rv   = input("Register value (blank if n/a): ")
    idx  = input("Index value (blank if n/a): ")
    ea, val = effective_address(
        mode, op,
        reg_val=int(rv) if rv else None,
        index_val=int(idx) if idx else 0,
        memory=DEMO_MEMORY)
    print(f"EA = {ea}, value fetched = {val}")`;

document.getElementById('m1q6-code').textContent = M1Q6_CODE;

const M1Q6_MEM = {1000:40, 1004:41, 1008:42, 1012:43, 200:1004};

const m1q6Mode = document.getElementById('m1q6-mode');
const m1q6RegWrap = document.getElementById('m1q6-regwrap');
const m1q6IdxWrap = document.getElementById('m1q6-idxwrap');

function m1q6UpdateVisibility(){
  const m = m1q6Mode.value;
  m1q6IdxWrap.style.display = (m === 'indexed') ? '' : 'none';
  m1q6RegWrap.style.display = (m === 'register_indirect') ? '' : 'none';
}
m1q6Mode.addEventListener('change', m1q6UpdateVisibility);
m1q6UpdateVisibility();

function m1q6RenderRegs(regs){
  document.getElementById('m1q6-regs').innerHTML = Object.entries(regs).map(([k,v])=>
    `<div class="reg"><div class="k">${k}</div><div class="v">${v}</div></div>`
  ).join('');
}

function runM1Q6(){
  const mode = m1q6Mode.value;
  const operand = parseInt(document.getElementById('m1q6-operand').value || '0', 10);
  const regv = parseInt(document.getElementById('m1q6-regval').value || '0', 10);
  const idxv = parseInt(document.getElementById('m1q6-idxval').value || '0', 10);
  const out = document.getElementById('m1q6-out');
  const log = [];
  let ea = null, val;

  log.push('=== INPUT ===');
  log.push('Mode    = ' + mode);
  log.push('Operand = ' + operand);
  if(mode === 'register_indirect') log.push('R1      = ' + regv);
  if(mode === 'indexed') log.push('Index   = ' + idxv);
  log.push('');
  log.push('=== CALCULATION ===');

  if(mode === 'immediate'){
    log.push('Immediate mode: value = operand, no memory reference.');
    log.push('value = ' + operand);
    m1q6RenderRegs({'Value': operand});
  } else if(mode === 'direct'){
    ea = operand;
    val = M1Q6_MEM[ea];
    log.push('EA = operand = ' + ea);
    log.push('Memory[' + ea + '] = ' + (val !== undefined ? val : 'not in demo bank'));
    m1q6RenderRegs({'EA': ea, 'Value': val !== undefined ? val : '—'});
  } else if(mode === 'indirect'){
    const pointer = M1Q6_MEM[operand];
    ea = pointer;
    val = M1Q6_MEM[ea];
    log.push('pointer = Memory[' + operand + '] = ' + (pointer !== undefined ? pointer : 'not in demo bank (try operand 200)'));
    log.push('EA = pointer = ' + (ea !== undefined ? ea : '—'));
    log.push('Memory[EA] = ' + (val !== undefined ? val : 'not in demo bank'));
    m1q6RenderRegs({'EA': ea !== undefined ? ea : '—', 'Value': val !== undefined ? val : '—'});
  } else if(mode === 'register_indirect'){
    ea = regv;
    val = M1Q6_MEM[ea];
    log.push('EA = R1 = ' + ea);
    log.push('Memory[' + ea + '] = ' + (val !== undefined ? val : 'not in demo bank (try R1 = 1000..1012)'));
    m1q6RenderRegs({'EA': ea, 'Value': val !== undefined ? val : '—'});
  } else if(mode === 'indexed'){
    ea = operand + idxv;
    val = M1Q6_MEM[ea];
    log.push('EA = operand + index = ' + operand + ' + ' + idxv + ' = ' + ea);
    log.push('Memory[' + ea + '] = ' + (val !== undefined ? val : 'not in demo bank (try base 1000, index 0/4/8/12)'));
    m1q6RenderRegs({'EA': ea, 'Value': val !== undefined ? val : '—'});
  }

  out.textContent = log.join('\n');
}
