function q2FullAdder(a,b,cin){
  const sum = a ^ b ^ cin;
  const cout = (a & b) | (cin & (a ^ b));
  return {sum, cout};
}

function q2CleanBits(str){
  str = (str||'').replace(/[^01]/g,'');
  while(str.length<4) str = '0'+str;
  return str.slice(-4);
}

function q2Ripple(aStr,bStr,cin){
  const A = q2CleanBits(aStr).split('').reverse().map(Number); // A[0]=LSB
  const B = q2CleanBits(bStr).split('').reverse().map(Number);
  let carry = cin;
  const sumBits = [];
  const carries = [carry];
  for(let i=0;i<4;i++){
    const {sum,cout} = q2FullAdder(A[i],B[i],carry);
    sumBits.push(sum);
    carry = cout;
    carries.push(carry);
  }
  return {A,B,sumBits,carries, cout:carry};
}

function q2Svg(A,B,sumBits,carries){
  const stageW = 130, h = 170, startX = 40;
  let svg = `<svg width="${startX+4*stageW+40}" height="${h}" style="background:#0f151d;border:1px solid #22303f;border-radius:6px;">`;
  svg += `<style>.lbl{font:11px monospace;fill:#7d8ea3;} .val{font:13px monospace;fill:#5ee6d0;font-weight:bold;} .fa{fill:#131a24;stroke:#5ee6d0;stroke-width:1.5;} .wire{stroke:#3a4b5c;stroke-width:1.5;fill:none;}</style>`;
  for(let i=0;i<4;i++){
    const x = startX + i*stageW;
    const cy = 85;
    // full adder box
    svg += `<rect class="fa" x="${x+25}" y="${cy-35}" width="70" height="70" rx="8"/>`;
    svg += `<text class="lbl" x="${x+38}" y="${cy-40}">FA${i} (bit ${i})</text>`;
    svg += `<text class="val" x="${x+42}" y="${cy-10}">A${i}=${A[i]}</text>`;
    svg += `<text class="val" x="${x+42}" y="${cy+8}">B${i}=${B[i]}</text>`;
    svg += `<text class="lbl" x="${x+42}" y="${cy+28}">Cin=${carries[i]}</text>`;
    // carry wire to next stage
    if(i<3) svg += `<path class="wire" d="M${x+95},${cy+35} h20 v-70 h15"/>`;
    // sum output
    svg += `<line class="wire" x1="${x+60}" y1="${cy+35}" x2="${x+60}" y2="${cy+55}"/>`;
    svg += `<text class="val" x="${x+40}" y="${cy+72}">S${i}=${sumBits[i]}</text>`;
  }
  // final carry out
  svg += `<text class="lbl" x="${startX+4*stageW-90}" y="20">Cout(final) = ${carries[4]}</text>`;
  // carry in label on first stage
  svg += `<text class="lbl" x="${startX-5}" y="${85-38}">Cin</text>`;
  svg += `</svg>`;
  return svg;
}

function runQ2(){
  const aStr = document.getElementById('q2-a').value;
  const bStr = document.getElementById('q2-b').value;
  const cin = parseInt(document.getElementById('q2-cin').value);
  const {A,B,sumBits,carries,cout} = q2Ripple(aStr,bStr,cin);

  document.getElementById('q2-svg').innerHTML = q2Svg(A,B,sumBits,carries);

  const Abits = q2CleanBits(aStr), Bbits = q2CleanBits(bStr);
  const sumStr = sumBits.slice().reverse().join('');
  const decA = parseInt(Abits,2), decB = parseInt(Bbits,2);
  const decSum = parseInt((cout?'1':'0')+sumStr,2);

  let out = `A = ${Abits}  (decimal ${decA})\n`;
  out += `B = ${Bbits}  (decimal ${decB})\n`;
  out += `Cin (external carry-in) = ${cin}\n\n`;
  out += `Per-bit full adder results (LSB → MSB):\n`;
  for(let i=0;i<4;i++){
    out += `  FA${i}: A${i}=${A[i]} B${i}=${B[i]} Cin=${carries[i]}  →  Sum${i}=${sumBits[i]}, Cout${i}=${carries[i+1]}\n`;
  }
  out += `\nResult: Cout ${sumStr}  =  ${cout} ${sumStr}\n`;
  out += `Decimal check: ${decA} + ${decB} + ${cin} = ${decA+decB+cin}  →  binary ${decSum.toString(2).padStart(5,'0')}  (matches: ${decSum===decA+decB+cin?'YES ✓':'NO ✗'})`;

  document.getElementById('q2-out').textContent = out;
}

function verifyQ2(){
  let total=0, pass=0, fails=[];
  for(let a=0;a<16;a++){
    for(let b=0;b<16;b++){
      for(let cin=0;cin<2;cin++){
        total++;
        const aStr=a.toString(2).padStart(4,'0'), bStr=b.toString(2).padStart(4,'0');
        const {sumBits,cout} = q2Ripple(aStr,bStr,cin);
        const sumStr = sumBits.slice().reverse().join('');
        const got = parseInt((cout?'1':'0')+sumStr,2);
        const expected = a+b+cin;
        if(got===expected) pass++;
        else fails.push(`A=${aStr} B=${bStr} Cin=${cin} → got ${got}, expected ${expected}`);
      }
    }
  }
  let out = `Ran ${total} combinations (16 × 16 × 2 carry-ins).\n`;
  out += `Passed: ${pass} / ${total}\n`;
  out += fails.length===0
    ? `\n✓ ALL COMBINATIONS MATCH standard binary addition — the ripple-carry adder built from 4 Full Adders is verified correct against the truth table.`
    : `\n✗ Mismatches found:\n` + fails.slice(0,10).join('\n');
  document.getElementById('q2-verify').textContent = out;
}
