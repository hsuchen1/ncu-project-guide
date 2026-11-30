import { Check, Mail, X } from 'lucide-react';
import { useAuth } from '../auth/AuthContext';
import { shownName } from '../data/names';
import { scenarios } from '../data/scenarios';
import { useDemo } from '../state/DemoContext';
import { Checks, eligibility } from '../workbench/MatchingPanel';
import Modal from './Modal';

const matching = scenarios.hakka.matching!;
export const PARTNER_APPLICATION_ID = 'partner-app';
export const partnerCandidate = matching.candidates.find(candidate => candidate.account === 'partner')!;

/** What the invited classmate (demo login test2) sees: accept or decline before any contact details are shared. */
export default function InviteModal({ onClose }: { onClose: () => void }) {
  const { accounts, notify } = useAuth();
  const { invites, inviteMessages, respondInvite } = useDemo();
  const status = invites[partnerCandidate.id];
  const owner = accounts.owner;
  const respond = (next: 'accepted' | 'declined') => {
    respondInvite(partnerCandidate.id, next);
    notify(next === 'accepted' ? `已接受邀請，你和 ${owner.name} 已交換聯絡方式` : '已婉拒邀請，對方會收到制式通知');
  };
  return (
    <Modal title={`${shownName(owner.name, status === 'accepted')} 邀請你加入「${scenarios.hakka.title}」`} eyebrow="INVITATION / 收到的邀請" onClose={onClose}>
      <p className="dialog-byline">發起團隊：{matching.teamLabel}・{matching.conditions.mode}・{matching.conditions.until}</p>
      <section className="document-section"><h3>對方的邀請</h3><p>{inviteMessages[partnerCandidate.id] || matching.pitch}</p></section>
      <div className="document-columns">
        <section className="document-section"><h3>邀請你負責</h3><div className="resource-tags">{matching.roles.map(role => <span key={role} className="resource-tag tag-people">{role}</span>)}</div></section>
        <section className="document-section"><h3>為什麼推薦你</h3><p>{partnerCandidate.reason}</p></section>
      </div>
      <section className="document-section"><h3>條件核對（依你的個人檔案）</h3><Checks checks={eligibility(matching, partnerCandidate)} /></section>
      {status === 'accepted' && <section className="collaboration-section invite-contact">
        <h3><Check aria-hidden="true" />你已加入團隊</h3>
        <p>雙方都同意了，現在可以看到彼此的聯絡方式：</p>
        <p className="commitment"><Mail aria-hidden="true" />{owner.name}｜{owner.email}</p>
      </section>}
      {status === 'declined' && <p className="demo-note">你已婉拒這個邀請，對方只會收到制式通知，不會看到你的聯絡方式。</p>}
      <div className="dialog-actions">
        {status === 'invited' && <>
          <button className="board-button orange" type="button" onClick={() => respond('accepted')}><Check aria-hidden="true" />接受邀請</button>
          <button className="board-button" type="button" onClick={() => respond('declined')}><X aria-hidden="true" />婉拒</button>
        </>}
        <button className="board-button" type="button" onClick={onClose}>關閉</button>
      </div>
      <p className="demo-note">雙方都同意前，系統不會顯示任何一方的聯絡方式；你可以隨時退出團隊。</p>
    </Modal>
  );
}
