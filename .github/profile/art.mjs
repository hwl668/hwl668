// Original vector lettering for the profile, with no font dependency for the name.
const sans = "-apple-system, BlinkMacSystemFont, Segoe UI, Arial, Microsoft YaHei, Noto Sans CJK SC, sans-serif";
const palette = dark => dark
  ? { black:'#f3f4f5', ink:'#edf0f3', quiet:'#b2b9c2', border:'#3b4149' }
  : { black:'#111213', ink:'#191b1e', quiet:'#54595f', border:'#d4d7da' };
export const encode = v => String(v).replaceAll('&','&amp;').replaceAll('<','&lt;')
  .replaceAll('>','&gt;').replaceAll('"','&quot;').replaceAll("'",'&#39;');

function canvas(w,h,title,shapes) {
  return '<svg xmlns="http://www.w3.org/2000/svg" width="' + w + '" height="' + h +
    '" viewBox="0 0 ' + w + ' ' + h + '" role="img" aria-label="' + encode(title) + '">\n' +
    '<title>' + encode(title) + '</title>\n<g font-family="' + sans + '">' + shapes + '</g>\n</svg>\n';
}

export function marker(id,dark) {
  const blue=dark?'#69baff':'#306ad9';
  const mint=dark?'#57df9b':'#22bf77';
  const orange=dark?'#ffb047':'#fa9117';
  const shapes={
    about:'<path d="M12.4 23h7.2l1.4 5H11z" fill="#859bc4"/>'+
      '<rect x="8" y="27" width="16" height="2.8" rx="1.4" fill="'+(dark?'#c9ddff':'#425f98')+'"/>'+
      '<rect x="1" y="3" width="30" height="22" rx="4" fill="'+blue+'"/>'+
      '<rect x="3.3" y="5.3" width="25.4" height="16.4" rx="2" fill="#2585f1"/>'+
      '<path d="M25.8 5.3h.9q2 0 2 2v12.4q0 2-2 2H10z" fill="#3464df"/>'+
      '<path d="m9.2 9.1 4.4 4.2-4.4 4.1m7.5 0h6.1" fill="none" stroke="#fff" stroke-width="2.6"/>'+
      '<circle cx="16" cy="23.4" r=".85" fill="#b5ebff"/>',
    contributions:'<g transform="translate(1.1 1.3) scale(.92) rotate(-12 16 16)">'+
      '<path d="M5 6.4h6.4a4.35 4.35 0 1 1 7.8 0h5.3q1 0 1 1v6a4.1 4.1 0 1 1 0 7.2v6.1q0 1.4-1.4 1.4h-5.5a4.35 4.35 0 1 0-7.8 0H5q-1.5 0-1.5-1.5v-5.7a4.4 4.4 0 1 0 0-7.8V8q0-1.6 1.5-1.6z" fill="'+mint+'" stroke="'+(dark?'#27af7e':'#099967')+'" stroke-width="1.45"/>'+
      '<path d="M4.9 8.1h8.6M14 3.6q1.3-1.8 3.2-.4" fill="none" stroke="#b6ffca" stroke-width="1.65"/>'+
      '<path d="M23.8 10v5.4q3.2-1.6 5 .2M23.8 22.2v4.2h-3.6" fill="none" stroke="#099967" stroke-width="1.6"/></g>',
    projects:'<path d="M1.4 7.2A2.8 2.8 0 0 1 4.2 4.4h7.5l3.1 3.3h11A2.8 2.8 0 0 1 28.6 10.5v14H1.4Z" fill="#e6791c"/>'+
      '<rect x="5.1" y="8.6" width="21.6" height="15.9" rx="1.65" fill="#fff7d5"/>'+
      '<path d="M8 11.4h12" stroke="#85baff" stroke-width="1.6"/>'+
      '<path d="M1.3 11.9h10.2l2.7 2h16.4l-2.5 12.3q-.3 1.5-2.1 1.5H4q-2 0-2.1-2Z" fill="'+orange+'" stroke="#dc7d11" stroke-width="1.2"/>'+
      '<path d="M2.4 12.6h8.9l2.7 2h15.7L28.4 21 3 25.1Z" fill="#ffcb42"/>'+
      '<path d="M4.3 14.3h6.4l2.6 1.9h13.9" stroke="#ffe891" stroke-width="1.6" fill="none"/>'
  };
  if(!Object.hasOwn(shapes,id)) throw Error('Unknown icon');
  return canvas(32,32,'','<g stroke-linecap="round" stroke-linejoin="round">'+shapes[id]+'</g>');
}

function clipLabel(value,limit) {
  let n=0, result='';
  for(const c of value) {
    n += c.codePointAt(0)>255 ? 2 : /[A-ZWM]/.test(c)?1.18:1;
    if(n>limit) return result.trimEnd()+'…';
    result+=c;
  }
  return result;
}

export function tile(item,dark,compact=false) {
  const c=palette(dark);
  const label=item.name + ' · ' + item.status + ' — ' + item.description;
  const w=compact?332:376, left=compact?17:20;
  const name=clipLabel(item.name,compact?20:24);
  const desc=clipLabel(item.description,compact?39:46);
  return canvas(w,82,label,
    '<rect x="3.5" y="4.5" width="'+(w-7)+'" height="73" rx="7" fill="none" stroke="'+c.border+'"/>' +
    '<text x="'+left+'" y="33" font-size="16.7" font-weight="600" fill="' + c.ink + '">' + encode(name) + '</text>' +
    '<text x="'+(w-left)+'" y="32" text-anchor="end" font-size="13.3" fill="' + c.quiet + '">' + encode(item.status) + '</text>' +
    '<text x="'+left+'" y="58" font-size="14.5" fill="' + c.quiet + '">' + encode(desc) + '</text>');
}
