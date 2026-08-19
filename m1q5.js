const M1Q5_CODE = `IC = float(input("Instruction Count: "))
CPI = float(input("CPI (avg cycles/instruction): "))
clock_rate = float(input("Clock Rate (Hz): "))

# Performance equation: CPU time = (IC * CPI) / Clock Rate
cpu_time = (IC * CPI) / clock_rate

# MIPS = Clock Rate / (CPI * 10^6)
mips = clock_rate / (CPI * 1_000_000)

print(f"CPU Execution Time = {cpu_time:.6f} seconds")
print(f"MIPS Rating         = {mips:.2f}")`;

document.getElementById('m1q5-code').textContent = M1Q5_CODE;

function m1q5RenderRegs(regs){
  document.getElementById('m1q5-regs').innerHTML = Object.entries(regs).map(([k,v])=>
    `<div class="reg"><div class="k">${k}</div><div class="v">${v}</div></div>`
  ).join('');
}

function runM1Q5(){
  const ic = parseFloat(document.getElementById('m1q5-ic').value);
  const cpi = parseFloat(document.getElementById('m1q5-cpi').value);
  const clk = parseFloat(document.getElementById('m1q5-clk').value);
  const out = document.getElementById('m1q5-out');

  if(isNaN(ic) || isNaN(cpi) || isNaN(clk) || cpi<=0 || clk<=0){
    out.innerHTML = '<span style="color:var(--accent2)">Enter valid positive numbers for IC, CPI, and Clock Rate.</span>';
    return;
  }

  const cpuTime = (ic * cpi) / clk;
  const mips = clk / (cpi * 1e6);

  const log = [];
  log.push('=== INPUT ===');
  log.push('Instruction Count (IC) = ' + ic.toLocaleString());
  log.push('CPI                    = ' + cpi);
  log.push('Clock Rate             = ' + clk.toLocaleString() + ' Hz');
  log.push('');
  log.push('=== CALCULATION ===');
  log.push('CPU time = (IC * CPI) / Clock Rate');
  log.push('         = (' + ic.toLocaleString() + ' * ' + cpi + ') / ' + clk.toLocaleString());
  log.push('         = ' + cpuTime.toFixed(6) + ' seconds');
  log.push('');
  log.push('MIPS = Clock Rate / (CPI * 10^6)');
  log.push('     = ' + clk.toLocaleString() + ' / (' + cpi + ' * 1,000,000)');
  log.push('     = ' + mips.toFixed(2) + ' MIPS');

  m1q5RenderRegs({
    'CPU time (s)': cpuTime.toFixed(6),
    'MIPS': mips.toFixed(2)
  });
  out.textContent = log.join('\n');
}
