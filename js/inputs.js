// Drafts use an ungrouped comma decimal for the existing ledger parser.
function grouped(raw){
  const [whole,fraction]=raw.split(',');
  return whole.replace(/\B(?=(\d{3})+(?!\d))/g,locale==='en-US'?',':'.')+
    (fraction===undefined?'':(locale==='en-US'?'.':',')+fraction);
}
function pasted(text){
  const v=text.trim(), dot=locale==='en-US';
  if((dot?/^-?[1-9]\d{0,2}(,\d{3})+(\.\d+)?$/:/^-?[1-9]\d{0,2}(\.\d{3})+(,\d+)?$/).test(v))
    return v.replace(dot?/,/g:/\./g,'').replace('.',',');
  return /^-?\d*[.,]?\d*$/.test(v)?v.replace('.',','):null;
}
function Numeric({value,onChange,...props}){
  // Inline budget controls persist integers immediately. Allow a blank draft until blur.
  const [empty,setEmpty]=React.useState(false);
  const raw=empty?'':String(value??'').replace('.',','), display=grouped(raw);
  const group=locale==='en-US'?',':'.';
  const index=i=>display.slice(0,i).split(group).join('').length;
  function edit(el,start,end,insert){
    if(insert===null||props.inputMode==='numeric'&&insert.includes('-'))return;
    const draft=raw.slice(0,start)+insert+raw.slice(end);
    if(!/^-?\d*(,\d*)?$/.test(draft)||props.inputMode==='numeric'&&draft.includes(','))return;
    const next=draft.replace(/^(-?)0+(?=\d)/,'$1').replace(/^(-?),/,'$10,');
    if(Math.abs(Number(next.replace(',','.')))>Number.MAX_SAFE_INTEGER)return;
    const position=start+insert.length+next.length-draft.length;
    let caret=0,count=0;
    for(const ch of grouped(next)){
      if(count>=position)break;
      if(ch!==group)count++;
      caret++;
    }
    if(typeof value==='number'){
      setEmpty(next==='');
      if(next==='')return;
    }
    onChange({target:{value:next}});
    queueMicrotask(()=>el.setSelectionRange(caret,caret));
  }
  function change(e){
    const el=e.target,v=el.value,end=el.selectionStart;
    const oldEnd=display.length-v.length+end;
    let start=Math.min(end,oldEnd);
    while(start>0&&display.slice(0,start)!==v.slice(0,start))start--;
    if(end===start&&display.slice(start,oldEnd)===group){
      const i=index(start),forward=e.nativeEvent.inputType==='deleteContentForward';
      return edit(el,forward?i:i-1,forward?i+1:i,'');
    }
    edit(el,index(start),index(oldEnd),v.slice(start,end).replace('.',','));
  }
  return React.createElement('input',{...props,value:display,onChange:change,
    onBlur:()=>{if(empty){setEmpty(false);onChange({target:{value:'0'}})}},
    onFocus:e=>{if(raw==='0')e.target.select()},
    onPaste:e=>{
      e.preventDefault();
      const el=e.target;
      edit(el,index(el.selectionStart),index(el.selectionEnd),pasted(e.clipboardData.getData('text')));
    }});
}
