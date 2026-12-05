/**
 * 雲端真實 AI 模式外殼元件（LiveWorkspace）
 * 管理 Google OAuth Session、與 Supabase 資料表（專案、布告欄、招募申請、組隊邀請、個人檔案）
 * 及 `workspace` Edge Function（含 SSE 串流進度解析與樂觀鎖版本同步）的完整互動，
 * 並以相同的 `AuthContext`／`DemoProvider`／`ExplorationProvider` 介面包覆全站 `App`。
 */
import { useEffect, useRef, useState } from 'react';
import type { Session } from '@supabase/supabase-js';
import App from '../App';
import { AuthContext } from '../auth/AuthContext';
import { DemoProvider } from '../state/DemoContext';
import { ExplorationProvider } from '../state/ExplorationContext';
import { parseProfile, type Profile } from '../profile/profile';
import { LiveContext, toScenario, type Project, type Invitation, type Collaboration, type MembershipRequest } from './model';
import { cloud, loginWithGoogle } from './client';

export default function LiveWorkspace() {
  const [session, setSession] = useState<Session | null>();
  useEffect(() => {
    const { data } = cloud.auth.onAuthStateChange((_event, s) => {
      setSession(s);
      if (s) {
        sessionStorage.setItem('ncu.live.active', '1');
        if (new URLSearchParams(location.search).has('workspace'))
          history.replaceState(
            null,
            '',
            location.pathname + (location.hash || '#project-plan'),
          );
      } else sessionStorage.removeItem('ncu.live.active');
    });
    return () => data.subscription.unsubscribe();
  }, []);
  if (!session)
    return (
      <main className="workspace">
        <section className="hero">
          <h1>中大開工指南</h1>
          {session === undefined ? (
            <p>確認登入中…</p>
          ) : (
            <>
              <button
                className="member-button primary"
                onClick={() => void loginWithGoogle()}
              >
                使用 Google 登入
              </button>{' '}
              <a href={location.pathname}>回首頁</a>
            </>
          )}
        </section>
      </main>
    );
  return <Workspace key={session.user.id} session={session} />;
}
function Workspace({ session }: { session: Session }) {
  const user = session.user;
  const scope = 'ncu.live.' + user.id;
  const [profile, setProfile] = useState<Profile>(() => {
    try {
      const saved = parseProfile(
        JSON.parse(localStorage.getItem(scope + '.profile') || 'null'),
      );
      if (saved) return saved;
    } catch {
      /* empty profile */
    }
    return {
      name: user.user_metadata.full_name || user.email || '同學',
      department: '',
      email: user.email || '',
      contact: '',
      bio: '',
      skills: [],
      tools: [],
      interests: [],
      availability: '',
      weeklyHours: '',
      startDate: '',
      endDate: '',
      equipment: [],
      software: [],
      experiences: [],
      portfolio: [],
      links: [],
      notes: '',
    };
  });
  const [projects, setProjects] = useState<Project[]>([]);
  const [loaded, setLoaded] = useState(false);
  const [posts, setPosts] = useState<
    import('../data/bulletinProjects').BulletinProject[]
  >([]);
  const [seen, setSeen] = useState<string[]>(() =>
    JSON.parse(sessionStorage.getItem(scope + '.seen') || '[]'),
  );
  const [requests, setRequests] = useState<MembershipRequest[]>([]);
  const [id, choose] = useState(
    () => sessionStorage.getItem(scope + '.current') || '',
  );
  const project = projects.find((p) => p.id === id);
  const [notice, notify] = useState(''),
    [busy, setBusy] = useState(false);
  const lock = useRef(false);
  const deleted = useRef(new Set<string>());
  const postsVersion = useRef(0);
  const [stage,setStage] = useState('');
  const [collaborations,setCollaborations] = useState<Collaboration[]>([]);
  const [invites, setInvites] = useState<Invitation[]>([]);
  /** 從 Supabase 載入目前使用者的雲端專案清單，並以 revision 避免舊資料覆蓋本機較新狀態。 */
  async function load() {
    const { data, error } = await cloud
      .from('projects')
      .select('*')
      .order('created_at', { ascending: false });
    if (error) {
      notify('無法讀取雲端專案，請重新整理。');
      return;
    }
    setProjects((rows) =>
      data.filter(p => !deleted.current.has(p.id)).map((p) => {
        const local = rows.find((r) => r.id === p.id);
        return local && local.revision > p.revision ? local : p;
      }),
    );
    setLoaded(true);
    const record = await cloud
      .from('private_profiles')
      .select('profile')
      .eq('user_id', user.id)
      .maybeSingle();
    const stored = parseProfile(record.data?.profile);
    if (stored) setProfile(stored);
    const version = ++postsVersion.current;
    const published = await cloud
      .from('campus_posts')
      .select('project_id,owner_id,card').eq('published',true);
    if (published.data && version === postsVersion.current)
      setPosts(
        published.data.filter(p => !deleted.current.has(p.project_id)).map((p) => ({
          ...p.card,
          id: p.project_id,
          mine: p.owner_id === user.id,
        })),
      );
    await loadInvitations();
  }
  const inboxVersion = useRef(0);
  async function loadInvitations() {
    const version = ++inboxVersion.current;
    const inbox = await cloud
      .from('invitations')
      .select('id,message,project_id,sender,recipient,status')
      .or('recipient.eq.'+user.id+',sender.eq.'+user.id);
    const [teams, incoming] = await Promise.all([cloud.rpc('my_collaborations'),cloud.from('campus_requests').select('id,project_id,message,sender,kind,status')]);
    if (version !== inboxVersion.current) return;
    if (inbox.data) setInvites(inbox.data);
    if (teams.data) setCollaborations(teams.data);
    if (incoming.data) setRequests(incoming.data);
  }
  useEffect(() => {
    void load();
    window.addEventListener('focus', load);
    const timer = window.setInterval(() => { if (!document.hidden) void loadInvitations(); }, 10000);
    return () => { window.clearInterval(timer); window.removeEventListener('focus', load); };
  }, []);
  useEffect(() => {
    sessionStorage.setItem(scope + '.current', id);
  }, [id, scope]);
  useEffect(() => {
    if (notice) {
      const timer = setTimeout(() => notify(''), 6000);
      return () => clearTimeout(timer);
    }
  }, [notice]);
  async function invoke(
    target: Project,
    action: string,
    question: string,
    selectedId?: string,
    fields?: {
      brief?: string;
      draft?: import('../data/exploration').Requirement;
      targetApproach?: 'fast' | 'durable';
      searchIntent?: 'similar' | 'current' | 'step-resources';
    },
  ) {
    const { data, error } = await cloud.functions.invoke('workspace', {
      headers:{Accept:'text/event-stream'},
      body: {
        projectId: target.id,
        revision: target.revision,
        action,
        question,
        selectedId,
        ...fields,
        requestId: crypto.randomUUID(),
      },
    });
    if (error) {
      const body = await error.context?.json?.().catch(() => null);
      if (error.context?.status === 409) await load();
      throw Error(body?.error || '連線失敗，請重試');
    }
    // 支援 Server-Sent Events（SSE）串流：逐段更新前端階段提示（stage），遇到 409 版本衝突時重新載入
    let result = data;
    if (data instanceof Response && data.body) {
      const reader = data.body.pipeThrough(new TextDecoderStream()).getReader();
      let buffer = '';
      result = undefined;
      try {
        while (true) {
          const {done,value} = await reader.read();
          if (done) break;
          buffer += value;
          const events = buffer.split('\n\n');
          buffer = events.pop() || '';
          for (const event of events) {
            if (!event.startsWith('data: ')) continue;
            const item = JSON.parse(event.slice(6));
            if (item.stage) setStage(item.stage);
            if (item.status === 409) await load();
            if (item.status >= 400) throw Error(item.result?.error || '請求未完成');
            if (item.result) result = item.result;
          }
        }
      } finally { reader.releaseLock(); }
    }
    if (result?.id !== target.id) throw Error('回應中斷，請重新整理專案確認結果');
    setProjects((rows) => [result, ...rows.filter((p) => p.id !== result.id)]);
    return result as Project;
  }
  const live: NonNullable<React.ContextType<typeof LiveContext>> = {
    projects,
    project,
    choose,
    async deleteProject(projectId) {
      if (lock.current) throw Error('請等待目前的工作完成');
      lock.current = true;
      setBusy(true);
      try {
        const { data, error } = await cloud.from('projects').delete()
          .eq('id', projectId).eq('owner_id', user.id).select('id').maybeSingle();
        if (error) throw Error('刪除失敗，請確認連線後再試。');
        if (!data) {
          await load();
          throw Error('專案不存在或無法刪除，已更新清單。');
        }
        deleted.current.add(projectId);
        setProjects(rows => rows.filter(p => p.id !== projectId));
        setPosts(rows => rows.filter(p => p.id !== projectId));
        choose(current => current === projectId ? '' : current);
        const workspaceKey = scope + '.workspace.' + projectId;
        sessionStorage.removeItem(workspaceKey);
        sessionStorage.removeItem(scope + '.explore.' + projectId);
        localStorage.removeItem(workspaceKey + '.board');
        for (const key of Object.keys(localStorage)) {
          if (key.startsWith('ncu.mail.' + projectId + '.')) localStorage.removeItem(key);
        }
        await load();
      } finally {
        setBusy(false);
        lock.current = false;
      }
    },
    busy,
    stage,
    posts,
    async begin(mode, input, files, draft) {
      const workflow = { mode, input, files, draft };
      const { data, error } = await cloud
        .from('projects')
        .insert({ brief: input, workflow })
        .select()
        .single();
      if (error) throw Error('建立專案失敗，請重試');
      setProjects((rows) => [data, ...rows]);
      choose(data.id);
    },
    async patchWorkflow(fields) {
      if (!project) throw Error('請先開啟專案');
      const { data, error } = await cloud
        .from('projects')
        .update({
          workflow: { ...project.workflow, ...fields },
          revision: project.revision + 1,
        })
        .eq('id', project.id)
        .eq('revision', project.revision)
        .select()
        .single();
      if (error) {
        await load();
        throw Error('專案版本已更新，請重試');
      }
      setProjects((rows) => rows.map((p) => (p.id === data.id ? data : p)));
    },
    async publish(card) {
      if (!project) throw Error('請先開啟專案');
      const { error } = await cloud
        .from('campus_posts')
        .upsert({
          project_id: project.id,
          published: true,
          card: { ...card, id: project.id, mine: false },
        });
      if (error) throw Error('刊登失敗，請重試');
      await load();
    },
    async unpublish(projectId) {
      const {error,data} = await cloud.from('campus_posts').update({published:false})
        .eq('project_id',projectId).eq('owner_id',user.id).select('project_id').maybeSingle();
      if(error || !data) throw Error('無法撤下刊登，請確認這是你發布的專案後再試一次。');
      postsVersion.current++;
      setPosts(rows=>rows.filter(row=>row.id!==projectId));
    },
    async contact(project_id, kind, message) {
      const { error } = await cloud
        .from('campus_requests')
        .insert({ project_id, kind, message });
      if (error)
        throw Error(
          error.code === '23505' ? '這項請求已送出' : '送出失敗，請重試',
        );
      await load();
    },
    async generate(draft) {
      if (lock.current) return false;
      lock.current = true;
      setBusy(true);
      try {
        const brief = [
          draft.title,
          draft.input,
          JSON.stringify(draft.answers),
          ...draft.resources.filter((r) => r.active).map((r) => r.label),
        ].join('\n');
        if (brief.length > 90000) throw Error('專案描述過長，請節錄重點。');
        let target = project;
        if (!target) {
          const { data, error } = await cloud
            .from('projects')
            .insert({ brief })
            .select()
            .single();
          if (error) throw error;
          target = data as Project;
          setProjects((rows) => [data, ...rows]);
        }
        const saved = await invoke(target, 'plan', '', undefined, {
          brief,
          draft,
        });
        choose(saved.id);
        return true;
      } catch (e) {
        notify(e instanceof Error ? e.message : '產生失敗，請重試');
        return false;
      } finally {
        lock.current = false;
        setStage('');
        setBusy(false);
      }
    },
    async request(action, question, selectedId, options) {
      if (!project || lock.current) throw Error('請等待目前的工作完成');
      lock.current = true;
      setBusy(true);
      try {
        const saved = await invoke(project, action, question, selectedId, options);
        return saved.history.at(-1);
      } finally {
        lock.current = false;
        setStage('');
        setBusy(false);
      }
    },
    userId:user.id,
    applications:requests.filter(r=>r.kind==='apply'),
    async reviewApplication(id,status) {
      const {data,error} = await cloud.from('campus_requests').update({status}).eq('id',id).eq('kind','apply').eq('status','pending').select('id').maybeSingle();
      await loadInvitations();
      if(error || !data) throw Error(error?.message.includes('招募名額已滿')?'招募名額已滿':'回覆失敗，請確認申請狀態');
      notify(status==='accepted'?'已接受加入申請':'已婉拒加入申請');
    },
    invitations:invites,
    collaborations,
    async withdrawInvitation(id) {
      const {error,data}=await cloud.from('invitations').delete().eq('id',id).eq('sender',user.id).eq('status','pending').select('id').maybeSingle();
      await loadInvitations();
      notify(!error && data ? '已撤回邀請' : '無法撤回，請確認邀請狀態');
    },
    async respond(id,status) {
      const {data,error} = await cloud.from('invitations').update({status}).eq('id',id).eq('recipient',user.id).eq('status','pending').select('id').maybeSingle();
      await loadInvitations();
      if(error || !data) throw Error(error?.message.includes('招募名額已滿') ? '招募名額已滿。' : '無法更新邀請，請確認最新狀態。');
      notify(status === 'accepted' ? '已接受合作邀請' : '已婉拒合作邀請');
    },
    async invite(peer, message) {
      if (!project) return false;
      const { error } = await cloud
        .from('invitations')
        .insert({
          project_id: project.id,
          recipient: peer.slice(5),
          message: message?.trim() ||
            '邀請你參與「' + project.brief.split('\n')[0].slice(0, 200) + '」',
        });
      await loadInvitations();
      notify(error ? '邀請未送出，請確認是否已邀請過。' : '已送出合作邀請');
      return !error;
    },
  };
  return (
    <AuthContext.Provider
      value={{
        signedIn: true,
        account: 'owner',
        profile,
        accounts: { owner: profile, partner: profile },
        loginOpen: false,
        notice,
        openLogin: () => {},
        closeLogin: () => {},
        login: () => false,
        notify,
        logout: () => {
          void cloud.auth.signOut({ scope: 'local' }).then(({ error }) => {
            if (error) notify(error.message);
            else {
              sessionStorage.removeItem('ncu.live.active');
              location.assign(location.pathname + '#project-plan');
            }
          });
        },
        saveProfile: async (next) => {
          const { error } = await cloud.rpc('save_workspace_profile', {
            doc: next,
            weekly: Math.max(1, Math.min(168, parseInt(next.weeklyHours) || 1)),
          });
          if (error) {
            notify('個人資料同步失敗，請稍後重試');
            return false;
          }
          setProfile(next);
          localStorage.setItem(scope + '.profile', JSON.stringify(next));
          notify('個人資料已更新');
          return true;
        },
      }}
    >
      <LiveContext.Provider value={live}>
        <DemoProvider
          key={id}
          progress={project?.workflow}
          scope={scope + '.workspace.' + id}
          initialPlan={
            project?.workflow?.input
              ? {
                  version: 1,
                  mode: project.workflow.mode || 'idea',
                  prompt: project.workflow.input,
                  files: project.workflow.files || [],
                }
              : undefined
          }
          liveScenario={toScenario(project)}
        >
          <ExplorationProvider
            storageKey={scope + '.explore.' + id}
            initialDraft={project?.workflow?.draft}
            hasPlan={!!project?.plan}
          >
            {loaded ? <App /> : <p role="status">{notice || '載入專案中…'}</p>}
          </ExplorationProvider>
        </DemoProvider>
      </LiveContext.Provider>
      {requests
        .filter((r) => r.kind === 'contact' && r.status === 'pending' && r.sender !== user.id)
        .slice(0, 1)
        .map((r) => (
          <aside className="member-toast visible" key={r.id}>
            {r.kind === 'apply' ? '加入申請' : '聯絡訊息'}：{r.message}
            {['accepted', 'declined'].map((status) => (
              <button
                key={status}
                onClick={async () => {
                  const { error } = await cloud
                    .from('campus_requests')
                    .update({ status })
                    .eq('id', r.id);
                  if (error) notify(error.message.includes('招募名額已滿') ? '招募名額已滿。' : '回覆失敗');
                  else await load();
                }}
              >
                {status === 'accepted' ? '接受' : '婉拒'}
              </button>
            ))}
          </aside>
        ))}
      {requests
        .filter(
          (r) =>
            r.kind === 'contact' && r.sender === user.id &&
            r.status !== 'pending' &&
            !seen.includes(r.id),
        )
        .slice(0, 1)
        .map((r) => (
          <aside key={r.id} className="member-toast visible">
            你的{r.kind === 'apply' ? '加入申請' : '聯絡請求'}
            {r.status === 'accepted' ? '已獲接受' : '已被婉拒'}。
            <button
              onClick={() => {
                const next = [...seen, r.id];
                setSeen(next);
                sessionStorage.setItem(scope + '.seen', JSON.stringify(next));
              }}
            >
              知道了
            </button>
          </aside>
        ))}
      <div
        role="status"
        className={'member-toast' + (notice ? ' visible' : '')}
      >
        {notice}
      </div>
    </AuthContext.Provider>
  );
}
