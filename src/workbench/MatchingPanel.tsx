/**
 * 找隊友雙向隱私媒合面板（`#wb-matching`）
 * 分工原則：AI 僅依技能符合度排序推薦人選；年級、每週可投入時數與開放狀態由程式確定性規則核對；
 * 在發起人與受邀／申請同學雙方皆同意之前，一律遮蔽真實全名與聯絡信箱。
 */
import { useState } from 'react';
import { Check, ChevronUp, Clock, ExternalLink, LockKeyhole, Mail, Send, Sparkles, UserPlus, Users, X } from 'lucide-react';
import { useAuth } from '../auth/AuthContext';
import Modal from '../components/Modal';
import { maskName, shownName } from '../data/names';
import type { Applicant, Candidate, Matching } from '../data/scenarios';
import { useDemo } from '../state/DemoContext';

type Person = Pick<Candidate, 'year' | 'hours'>;
const yearWords = ['', '一', '二', '三', '四'];
const yearLabel = (minYear: number) => minYear <= 1 ? '不限年級' : `${yearWords[minYear] || minYear}年級以上`;

/** Rule checks done by the program (not the AI): grade, weekly hours, open to collaboration. */
export function eligibility(matching: Matching, person: Person) {
  const { minYear, minHours, hoursUnit = '每週' } = matching.conditions;
  return [
    { label: yearLabel(minYear), ok: person.year >= minYear, detail: `${person.year} 年級` },
    { label: `${hoursUnit} ≥ ${minHours} 小時`, ok: person.hours >= minHours, detail: `${hoursUnit} ${person.hours} 小時` },
    { label: '開放合作', ok: true, detail: '個人檔案已開放' },
  ];
}

export function Checks({ checks }: { checks: ReturnType<typeof eligibility> }) {
  return <ul className="mt-checks">{checks.map(check => <li key={check.label} className={check.ok ? 'ok' : 'no'}>
    {check.ok ? <Check aria-hidden="true" /> : <X aria-hidden="true" />}{check.label}<small>{check.detail}</small>
  </li>)}</ul>;
}

export default function MatchingPanel({ matching, flashing, onClose, onOpenBoard }: { matching: Matching; flashing: boolean; onClose: () => void; onOpenBoard?: () => void }) {
  const { notify, accounts } = useAuth();
  const {
    projectTitle, isPublished, publishProject, invites, invite, withdrawInvite,
    reviews, reviewApplication, boardApplications,
  } = useDemo();
  const [composing, setComposing] = useState<Candidate | null>(null);
  const [message, setMessage] = useState(matching.pitch);
  const applications: Applicant[] = [...matching.applications, ...boardApplications.filter(item => item.projectTitle === projectTitle)];
  const contactOf = (person: { email: string } & Partial<Pick<Candidate, 'account'>>) => person.account === 'partner' ? accounts.partner.email : person.email;
  // Someone who already agreed through an invitation is not masked again when they also apply.
  const exchanged = new Set(matching.candidates.filter(candidate => invites[candidate.id] === 'accepted').map(contactOf));

  const anyInvited = matching.candidates.some(candidate => invites[candidate.id]);
  const anyReplied = matching.candidates.some(candidate => invites[candidate.id] && invites[candidate.id] !== 'invited') || applications.some(item => reviews[item.id]);
  const anyJoined = matching.candidates.some(candidate => invites[candidate.id] === 'accepted') || applications.some(item => reviews[item.id] === 'accepted');
  const steps = [
    { label: '刊登招募', done: isPublished },
    { label: '邀請推薦人選', done: anyInvited },
    { label: '對方回覆', done: anyReplied },
    { label: '交換聯絡方式', done: anyJoined },
  ];

  const sendInvite = () => {
    if (!composing) return;
    invite(composing.id, message);
    notify(`已邀請 ${maskName(composing.name)}，對方接受後才會交換聯絡方式`);
    setComposing(null);
  };

  return (
    <section id="wb-matching" className={`bp-card mt-panel${flashing ? ' is-flash' : ''}`} aria-labelledby="mt-title">
      <div className="bp-card-body">
        <header className="mt-head">
          <div>
            <p className="wb-code"><Users aria-hidden="true" />MATCHING / 找隊友</p>
            <h2 id="mt-title">找隊友：{matching.roles[0].replace(/（.*）/, '')}</h2>
            <p className="mt-sub">AI 依技能推薦人選；年級、時間與名額由程式核對；雙方都同意後才交換聯絡方式。</p>
          </div>
          <div className="mt-head-side">
            <ol className="mt-steps" aria-label="配對進度">
              {steps.map((step, index) => <li key={step.label} className={step.done ? 'done' : ''}><span>{step.done ? <Check aria-hidden="true" /> : index + 1}</span>{step.label}</li>)}
            </ol>
            <button type="button" className="wb-btn ghost mt-close" onClick={onClose}><ChevronUp aria-hidden="true" />收起找隊友</button>
          </div>
        </header>

        <div className="mt-grid">
          <div className="mt-recruit">
            <h3>招募內容</h3>
            <p className="mt-label">需要的角色</p>
            <div className="wb-tags">{matching.roles.map(role => <span key={role} className="res-tag c-people">{role}</span>)}</div>
            <p className="mt-label">條件（程式會自動核對）</p>
            <ul className="mt-conditions">
              <li>{yearLabel(matching.conditions.minYear)}</li>
              <li>{matching.conditions.hoursUnit || '每週'}至少 {matching.conditions.minHours} 小時</li>
              <li>{matching.conditions.until}</li>
              <li>{matching.conditions.mode}</li>
            </ul>
            <p className="mt-label">發起團隊</p>
            <p className="mt-team">{matching.teamLabel}</p>
            <button type="button" className={`wb-btn ${isPublished ? '' : 'accent'}`} disabled={isPublished} onClick={() => notify(publishProject() ? `已把「${projectTitle}」的招募刊登到布告欄` : '招募已經在布告欄上了')}>
              {isPublished ? <><Check aria-hidden="true" />已刊登到布告欄</> : <><UserPlus aria-hidden="true" />刊登招募到布告欄</>}
            </button>
            {isPublished && onOpenBoard && (
              <button type="button" className="wb-btn ghost" onClick={onOpenBoard}><ExternalLink aria-hidden="true" />前往布告欄查看</button>
            )}
          </div>

          <div className="mt-people">
            <h3><Sparkles aria-hidden="true" />AI 推薦人選 <small>{matching.candidates.length} 位・依技能符合度排序</small></h3>
            <ul className="mt-list">
              {matching.candidates.map(candidate => {
                const checks = eligibility(matching, candidate);
                const eligible = checks.every(check => check.ok);
                const status = invites[candidate.id];
                return <li key={candidate.id} className={`mt-person${eligible ? '' : ' is-ineligible'}`} data-candidate={candidate.id}>
                  <span className="mt-avatar" aria-hidden="true">{Array.from(candidate.name)[0]}</span>
                  <div className="mt-body">
                    <p className="mt-name"><strong>{shownName(candidate.name, status === 'accepted')}</strong>{candidate.dept}・{candidate.year} 年級・{candidate.hoursLabel}</p>
                    <div className="wb-tags">{candidate.skills.map(skill => <span key={skill} className="mt-skill">{skill}</span>)}</div>
                    <p className="mt-reason"><Sparkles aria-hidden="true" />{candidate.reason}</p>
                    <Checks checks={checks} />
                  </div>
                  <div className="mt-acts">
                    {!eligible ? <span className="st st-no"><X aria-hidden="true" />條件不符・不推薦</span>
                      : status === 'accepted' ? <><span className="st st-ok"><Check aria-hidden="true" />雙方已同意</span><a className="mt-contact" href={`mailto:${contactOf(candidate)}`}><Mail aria-hidden="true" />{contactOf(candidate)}</a></>
                      : status === 'declined' ? <span className="st st-no"><X aria-hidden="true" />對方婉拒</span>
                      : status === 'invited' ? <><span className="st st-pending"><Clock aria-hidden="true" />已邀請・等待回覆</span><button type="button" className="wb-btn ghost" onClick={() => { withdrawInvite(candidate.id); notify(`已撤回對 ${maskName(candidate.name)} 的邀請`); }}>撤回邀請</button></>
                      : <button type="button" className="wb-btn res c-people" onClick={() => { setMessage(matching.pitch); setComposing(candidate); }}><UserPlus aria-hidden="true" />邀請加入</button>}
                  </div>
                </li>;
              })}
            </ul>

            <h3 className="mt-apps-title"><Mail aria-hidden="true" />收到的申請 <small>{applications.length} 份</small></h3>
            <ul className="mt-list">
              {applications.map(applicant => {
                const checks = eligibility(matching, applicant);
                const status = reviews[applicant.id];
                return <li key={applicant.id} className="mt-person" data-application={applicant.id}>
                  <span className="mt-avatar is-applicant" aria-hidden="true">{Array.from(applicant.name)[0]}</span>
                  <div className="mt-body">
                    <p className="mt-name"><strong>{shownName(applicant.name, status === 'accepted' || exchanged.has(applicant.email))}</strong>{applicant.dept}・{applicant.year} 年級・{applicant.hoursLabel}</p>
                    <div className="wb-tags">{applicant.skills.map(skill => <span key={skill} className="mt-skill">{skill}</span>)}</div>
                    <p className="mt-message">「{applicant.message}」</p>
                    <Checks checks={checks} />
                  </div>
                  <div className="mt-acts">
                    {status === 'accepted' ? <><span className="st st-ok"><Check aria-hidden="true" />已接受・雙方同意</span><a className="mt-contact" href={`mailto:${applicant.email}`}><Mail aria-hidden="true" />{applicant.email}</a></>
                      : status === 'declined' ? <span className="st st-no"><X aria-hidden="true" />已婉拒</span>
                      : <><button type="button" className="wb-btn res c-people" onClick={() => { reviewApplication(applicant.id, 'accepted'); notify(`已接受 ${applicant.name} 的申請，雙方已交換聯絡方式`); }}><Check aria-hidden="true" />接受</button>
                        <button type="button" className="wb-btn" onClick={() => { reviewApplication(applicant.id, 'declined'); notify(`已婉拒 ${maskName(applicant.name)}，系統會用制式訊息通知對方`); }}>婉拒</button></>}
                  </div>
                </li>;
              })}
            </ul>
            <p className="mt-privacy"><LockKeyhole aria-hidden="true" />聯絡方式在雙方都同意前不會顯示；邀請可隨時撤回，招募截止後自動停止推薦。</p>
          </div>
        </div>
      </div>

      {composing && <Modal title={`邀請 ${maskName(composing.name)}`} eyebrow="INVITATION / 邀請加入" onClose={() => setComposing(null)}>
        <p className="application-project">{projectTitle}<span>{composing.dept}・{composing.year} 年級・{composing.hoursLabel}</span></p>
        <p className="demo-note application-notice">對方會在通知中收到邀請；雙方都同意後才交換聯絡方式。</p>
        <form className="application-form" onSubmit={event => { event.preventDefault(); sendInvite(); }}>
          <label>邀請訊息（AI 已依對方技能撰寫，可修改）<span>必填</span><textarea required maxLength={1000} rows={6} value={message} onChange={event => setMessage(event.target.value)} /></label>
          <div className="dialog-actions"><button className="board-button orange" type="submit"><Send aria-hidden="true" />送出邀請</button><button className="board-button" type="button" onClick={() => setComposing(null)}>取消</button></div>
        </form>
      </Modal>}
    </section>
  );
}
