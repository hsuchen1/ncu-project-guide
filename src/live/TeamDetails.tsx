/**
 * 雙向同意後解鎖顯示的隊友聯絡資訊與專案路徑摘要卡片
 */
import type { Collaboration } from './model';

export default function TeamDetails({team}:{team:Collaboration}) {
  return <section className="collaboration-section invite-contact">
    <h3>{team.title}</h3>
    <p>已同意合作，可以查看對方分享的聯絡資料。</p>
    <dl className="wb-course-fields">
      <div><dt>姓名</dt><dd>{team.name || '未填寫'}</dd></div>
      <div><dt>Email</dt><dd>{team.email || '未填寫'}</dd></div>
      {team.contact && <div><dt>其他聯絡</dt><dd>{team.contact}</dd></div>}
    </dl>
    {team.steps.length>0 && <details><summary>實作路徑（{team.steps.length} 步）</summary>
      <ol>{team.steps.map((title,i)=><li key={i}>{title}</li>)}</ol></details>}
  </section>;
}
