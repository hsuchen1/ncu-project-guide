import type {Project} from './model';

export default function PlanChanges({project}:{project:Project}){
  const previous=project.plan?.steps||[], proposed=project.proposal?.steps||[];
  const names=new Map([...(project.plan?.resources||[]),...(project.proposal?.resources||[])].map(r=>[r.id,r.name]));
  return <ul>
    {previous.filter(s=>!proposed.some(n=>n.id===s.id)).map(s=><li key={s.id}>移除「{s.title}」</li>)}
    {proposed.map((s,index)=>{
      const oldIndex=previous.findIndex(x=>x.id===s.id);
      if(oldIndex<0)return <li key={s.id}>新增第 {index+1} 步「{s.title}」：{s.detail}</li>;
      const old=previous[oldIndex], changes:string[]=[];
      if(oldIndex!==index)changes.push('第 '+(oldIndex+1)+' 步 → 第 '+(index+1)+' 步');
      if(old.title!==s.title)changes.push(old.title+' → '+s.title);
      if(old.detail!==s.detail)changes.push(old.detail+' → '+s.detail);
      if(JSON.stringify(old.dependsOn||[])!==JSON.stringify(s.dependsOn||[]))changes.push('前置步驟：'+((s.dependsOn||[]).map(id=>proposed.find(n=>n.id===id)?.title).join('、')||'無'));
      if(JSON.stringify(old.resourceIds)!==JSON.stringify(s.resourceIds))changes.push('使用資源：'+(s.resourceIds.map(id=>names.get(id)).join('、')||'無'));
      return changes.length?<li key={s.id}><strong>{s.title}</strong><ul>{changes.map((v,i)=><li key={i}>{v}</li>)}</ul></li>:null;
    })}
  </ul>;
}
