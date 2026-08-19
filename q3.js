function q3Bits(str){
  str = (str||'').replace(/[^01]/g,'');
  while(str.length<4) str = '0'+str;
  return str.slice(-4);
}

function q3TwosComp(bits4){ // bits4: string, return decimal signed value
  const v = parseInt(bits4,2);
  return v>=8 ? v-16 : v;
}

function q3Compute(aStr,bStr,op){
  const A = q3Bits(aStr), B = q3Bits(bStr);
  const a = parseInt(A,2), b = parseInt(B,2);
  let result5 = 0; // up to 5 bits to catch carry out of bit3
  let carry=0, overflow=0, resultBits='';
  const aSigned = q3TwosComp(A), bSigned = q3TwosComp(B);

  if(op==='00'){ // AND
    result5 = a & b; carry=0; overflow=0;
  } else if(op==='01'){ // OR
    result5 = a | b; carry=0; overflow=0;
  } else if(op==='10'){ // ADD
    result5 = a + b;
    carry = result5>15 ? 1:0;
    const res4 = result5 & 0xF;
    const resSigned = q3TwosComp(res4.toString(2).padStart(4,'0'));
    overflow = ( (aSigned>=0 && bSigned>=0 && resSigned<0) || (aSigned<0 && bSigned<0 && resSigned>=0) ) ? 1:0;
  } else if(op==='11'){ // SUB = A + (~B + 1)
    const bComp = (~b) & 0xF;
    result5 = a + bComp + 1;
    carry = result5>15 ? 1:0; // carry=1 means no borrow
    const res4 = result5 & 0xF;
    const resSigned = q3TwosComp(res4.toString(2).padStart(4,'0'));
    overflow = ( (aSigned>=0 && bSigned<0 && resSigned<0) || (aSigned<0 && bSigned>=0 && resSigned>=0) ) ? 1:0;
  }

  const res4 = result5 & 0xF;
  resultBits = res4.toString(2).padStart(4,'0');
  const zero = res4===0 ? 1:0;
  const sign = resultBits[0]==='1' ? 1:0;

  return {A,B,op,resultBits,res4,carry,zero,sign,overflow,aSigned,bSigned,result5};
}

const q3OpNames = {'00':'AND','01':'OR','10':'ADD','11':'SUB'};

function q3RenderFlags(r){
  const flags = [['C (Carry)',r.carry],['Z (Zero)',r.zero],['S (Sign)',r.sign],['V (Overflow)',r.overflow]];
  document.getElementById('q3-flags').innerHTML = flags.map(([name,val])=>
    `<span class="flag ${val? 'on':'off'}">${name} = ${val}</span>`
  ).join('');
}

function runQ3(){
  const aStr = document.getElementById('q3-a').value;
  const bStr = document.getElementById('q3-b').value;
  const op = document.getElementById('q3-op').value;
  const r = q3Compute(aStr,bStr,op);
  q3RenderFlags(r);

  let out = `Operation: ${op} → ${q3OpNames[op]}\n\n`;
  out += `A = ${r.A}  (unsigned ${parseInt(r.A,2)}, signed ${r.aSigned})\n`;
  out += `B = ${r.B}  (unsigned ${parseInt(r.B,2)}, signed ${r.bSigned})\n\n`;
  if(op==='10') out += `A + B  =  ${parseInt(r.A,2)} + ${parseInt(r.B,2)} = ${r.result5} (5-bit raw)\n\n`;
  if(op==='11') out += `A - B  via  A + (two's-complement of B)  =  ${r.result5} (5-bit raw, bit4 is inverse-borrow)\n\n`;
  out += `RESULT = ${r.resultBits}   (unsigned ${r.res4}, signed ${q3TwosComp(r.resultBits)})\n\n`;
  out += `Flags:\n`;
  out += `  Carry    (C) = ${r.carry}  ${op==='10'||op==='11' ? '(carry/borrow out of bit 3)' : '(not meaningful for logic ops → 0)'}\n`;
  out += `  Zero     (Z) = ${r.zero}  (1 if result == 0000)\n`;
  out += `  Sign     (S) = ${r.sign}  (= result's MSB, 1 if negative in two's complement)\n`;
  out += `  Overflow (V) = ${r.overflow}  ${op==='10'||op==='11' ? "(1 if signed result can't fit in 4 bits)" : '(not meaningful for logic ops → 0)'}`;

  document.getElementById('q3-out').textContent = out;
}

function sweepQ3(){
  const aStr = '0111', bStr = '0001';
  let out = `Sweeping A=${aStr}, B=${bStr} through all 4 operations:\n\n`;
  ['00','01','10','11'].forEach(op=>{
    const r = q3Compute(aStr,bStr,op);
    out += `${op} ${q3OpNames[op].padEnd(4)} → Result=${r.resultBits}  C=${r.carry} Z=${r.zero} S=${r.sign} V=${r.overflow}\n`;
  });
  document.getElementById('q3-sweep').textContent = out;
}
