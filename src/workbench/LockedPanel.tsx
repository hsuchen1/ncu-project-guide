/**
 * 未登入存取權限提示卡片（用於選題比較、方向探索與專案工作台頁面）
 */
import { LockKeyhole } from 'lucide-react';
import { useAuth } from '../auth/AuthContext';

export default function LockedPanel() {
  const { openLogin } = useAuth();
  return (
    <div className="wb-locked bp-card">
      <div className="bp-card-body">
        <LockKeyhole aria-hidden="true" />
        <h1>登入後才能使用 AI 拆解計畫</h1>
        <p>登入後，AI 會依你的身分（一般學生／社團）判斷能借的資源。</p>
        <button className="member-button primary" type="button" onClick={openLogin}>登入帳號</button>
      </div>
    </div>
  );
}
