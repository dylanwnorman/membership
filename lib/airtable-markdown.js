// Airtable exports rich text as Markdown, with bare task-list markers.
export function airtableMarkdown(value) {
 if(typeof value!=='string')return '';
 let fence=null;
 return value.replace(/\r\n?/g,'\n').split('\n').map(line=>{
  const marker=line.match(/^ {0,3}(\x60{3,}|~{3,})(.*)$/);
  if(marker){
   if(!fence)fence={char:marker[1][0],length:marker[1].length};
   else if(marker[1][0]===fence.char&&marker[1].length>=fence.length&&!marker[2].trim())fence=null;
   return line;
  }
  if(fence)return line;
  return line.replace(/^([ \t]*)(\[[ xX]\])(?=[ \t]|$)/,'$1- $2');
 }).join('\n');
}
