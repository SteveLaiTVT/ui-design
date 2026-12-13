import { useRef, useState } from 'react'
import {
  Check,
  ChevronDown,
  Plus,
  AlignLeft,
  ListPlus,
  UserRound,
  UsersRound,
  Trash2,
  PenLine,
  MessageSquarePlus,
  X,
  CircleCheck,
  Circle,
  ArrowUp,
  CheckCheck,
} from 'lucide-react'
import { newId, canEdit, completeCount, Issue, person, selfManaged, status } from './state'
import type { Board, Op, Task, Step, Pending } from './state'
import { Modal, FaceArt, Detail, Picture, Meter, Facts } from './parts'

export type Writer = (op: Op) => Promise<{ board: Board; stored: boolean }>
export type Draft = { title: string; goal: string; steps: string[]; owner: string }
export function startDraft(connected: boolean, agent?: string, t?: Task): Draft {
  return t
    ? {
        title: t.title,
        goal: t.title === t.goal ? '' : t.goal,
        owner: t.steps[0].owner ?? '',
        steps: t.checklist ? t.steps.map((s) => s.title) : [],
      }
    : { title: '', goal: '', owner: agent || (connected ? '' : 'user'), steps: [] }
}
export function Editor({
  board: b,
  task: t,
  seed,
  demo,
  online,
  write,
  done,
  close,
  remove,
  toPrivate,
}: {
  board: Board
  task?: Task
  seed: Draft
  demo: boolean
  online: boolean
  write: Writer
  done: (task: Task, stored: boolean) => void
  close: (v: Draft) => void
  remove?: (draft: Draft) => void
  toPrivate?: () => void
}) {
  const id = useRef(t?.id || newId())
  const [field, input] = useState(seed)
  const { title, goal, owner, steps } = field
  const [notes, addNotes] = useState(!!goal)
  const [busy, wait] = useState(false)
  const [error, warn] = useState('')
  const form = useRef<HTMLDivElement>(null)
  const chosen = person(b, owner)
  const locked = !!t && !!completeCount(t)
  const change = (patch: Partial<Draft>) => {
    input((old) => ({ ...old, ...patch }))
    warn('')
  }
  const addStep = () => {
    if (steps.length >= 30) return
    change({ steps: [...steps, ''] })
    requestAnimationFrame(() => {
      form.current?.querySelector<HTMLInputElement>('.plan-row:last-child input')?.focus()
    })
  }
  const submit = async () => {
    if (!title.trim() || busy) return
    wait(true)
    try {
      const result = await write({
        op: t ? 'task_change' : 'task_request',
        values: {
          task: id.current,
          rev: t?.rev,
          title,
          goal: goal.trim(),
          owner: owner || null,
          steps: steps.map((s) => s.trim()).filter(Boolean),
          ...(t && t.goal === (goal.trim() || title.trim())
            ? { facts: t.facts, clarify: t.clarify, utterances: t.utterances }
            : {}),
        },
      })
      done(
        result.board.tasks.find((x) => x.id === id.current)!,
        result.stored,
      )
    } catch (e) {
      warn(e instanceof Issue ? e.message : '暂时无法添加，内容已保留。')
      wait(false)
    }
  }
  const cancel = () => {
    if (!busy) close(field)
  }
  return (
    <Modal title={t ? '编辑任务' : '添加任务'} close={cancel} kind="editor-modal">
      <form
        className="edit-form"
        onSubmit={(e) => {
          e.preventDefault()
          submit()
        }}
        onKeyDown={(e) => {
          if (
            e.key === 'Enter' &&
            (e.metaKey || e.ctrlKey) &&
            !e.nativeEvent.isComposing &&
            e.keyCode !== 229
          ) {
            e.preventDefault()
            submit()
          }
        }}
      >
        <div className="modal-body" ref={form}>
          <fieldset disabled={busy}>
            <div className="compose">
              <input
                data-focus
                autoComplete="off"
                enterKeyHint="done"
                aria-label="任务名称"
                placeholder="想完成什么？"
                value={title}
                maxLength={88}
                onChange={(e) => change({ title: e.target.value })}
                onPaste={(e) => {
                  const data = e.clipboardData.getData('text/plain').trim()
                  if (
                    !title &&
                    !goal &&
                    data.length <= 480 &&
                    (data.includes('\n') || data.length > 88)
                  ) {
                    e.preventDefault()
                    change({ title: Array.from(data.split('\n')[0]).slice(0, 44).join(''), goal: data })
                    addNotes(true)
                  }
                }}
              />
              {notes && (
                <textarea
                  className="compose-notes"
                  aria-label="任务说明"
                  value={goal}
                  maxLength={480}
                  rows={3}
                  onChange={(e) => change({ goal: e.target.value })}
                  placeholder="补充背景、要求或希望得到的结果"
                />
              )}
            </div>
            {steps.length > 0 && (
              <div className="plan-lines">
                {steps.map((s, i) => (
                  <div className="plan-row" key={i}>
                    <span>{i + 1}</span>
                    <input
                      autoComplete="off"
                      value={s}
                      disabled={locked}
                      onChange={(e) =>
                        change({ steps: steps.map((v, j) => (j === i ? e.target.value : v)) })
                      }
                      maxLength={96}
                      placeholder={'第 ' + (i + 1) + ' 步'}
                      aria-label={'步骤 ' + (i + 1)}
                      onKeyDown={(e) => {
                        if (
                          e.key === 'Enter' &&
                          !e.nativeEvent.isComposing &&
                          e.keyCode !== 229 &&
                          !e.metaKey &&
                          !e.ctrlKey
                        ) {
                          e.preventDefault()
                          if (i === steps.length - 1) {
                            if (s.trim()) addStep()
                            else submit()
                          } else
                            form.current
                              ?.querySelectorAll<HTMLInputElement>('.plan-row input')
                              [i + 1]?.focus()
                        }
                      }}
                    />
                    {!locked && (
                      <button
                        type="button"
                        className="icon"
                        aria-label={'移除步骤 ' + (i + 1)}
                        onClick={() => change({ steps: steps.filter((_, j) => j !== i) })}
                      >
                        <X />
                      </button>
                    )}
                  </div>
                ))}
              </div>
            )}
            <div className="composer-tools">
              {(demo || online) && (
                <label className="assign" data-locked={locked}>
                  <span>
                    {chosen ? (
                      <FaceArt face={chosen.face} />
                    ) : owner === 'user' ? (
                      <UserRound />
                    ) : (
                      <UsersRound />
                    )}
                    <span>{chosen?.name || (owner === 'user' ? '自己处理' : '助手认领')}</span>
                    <ChevronDown />
                  </span>
                  <select
                    aria-label="由谁处理"
                    value={owner}
                    disabled={locked}
                    onChange={(e) => change({ owner: e.target.value })}
                  >
                    <option value="user">自己处理</option>
                    {(demo || online) && <option value="">由助手认领</option>}
                    {b.people.map((a) => (
                      <option key={a.id} value={a.id}>
                        {a.name} · {a.role}
                      </option>
                    ))}
                  </select>
                </label>
              )}
              {!notes && (
                <button
                  className="chip"
                  type="button"
                  onClick={() => {
                    addNotes(true)
                    requestAnimationFrame(() =>
                      form.current?.querySelector<HTMLTextAreaElement>('textarea')?.focus(),
                    )
                  }}
                >
                  <AlignLeft />
                  说明
                </button>
              )}
              {!locked && steps.length < 30 && (
                <button type="button" className="chip" onClick={addStep}>
                  <ListPlus />
                  {steps.length ? '再加一步' : '添加步骤'}
                </button>
              )}
            </div>
            {locked && <p className="edit-hint">有步骤已完成，目前可修改任务名称和说明。</p>}
            {demo && owner !== 'user' ? (
              <p className="edit-hint">示例助手只用于体验分工，不会实际执行任务。</p>
            ) : owner !== 'user' && online && !b.people.length ? (
              <p className="edit-hint">已接入的助手可以从队列认领。当前还没有助手登记。</p>
            ) : (
              online && <p className="edit-hint">本机协作空间中的助手可以看到这项任务。</p>
            )}
            {demo && owner === 'user' && (
              <p className="edit-hint">
                保存在此浏览器的示例空间。
                {toPrivate && (
                  <button type="button" onClick={toPrivate}>
                    切换到个人清单
                  </button>
                )}
              </p>
            )}
          </fieldset>
          {error && (
            <p role="alert" className="error">
              {error}
            </p>
          )}
        </div>
        <div className="dialog-foot">
          {t && remove && (
            <button
              aria-label="删除任务"
              title="删除任务"
              className="icon delete-button"
              type="button"
              onClick={() => remove(field)}
              disabled={busy}
            >
              <Trash2 />
            </button>
          )}
          <button
            type="button"
            className="soft-button"
            disabled={busy}
            onClick={() => close({ ...seed, title: '', goal: '', steps: [] })}
          >
            取消
          </button>
          <button type="submit" className="primary-button" disabled={busy || !title.trim()}>
            {t ? <Check /> : <Plus />}
            {busy ? '正在保存…' : t ? '保存修改' : '添加任务'}
          </button>
        </div>
      </form>
    </Modal>
  )
}
export function ComposeNote({
  task: t,
  write,
  close,
  done,
  demo,
}: {
  task: Task
  write: Writer
  close: () => void
  done: (s: boolean) => void
  demo: boolean
}) {
  const [text, edit] = useState('')
  const [hold, wait] = useState(false)
  const [error, warn] = useState('')
  const send = async () => {
    if (!text.trim() || hold) return
    wait(true)
    try {
      const result = await write({ op: 'task_message', values: { task: t.id, text } })
      done(result.stored)
    } catch (e) {
      warn(e instanceof Error ? e.message : '没有收到确认，请重试。')
      wait(false)
    }
  }
  return (
    <Modal
      title="补充说明"
      close={() => {
        if (!hold) close()
      }}
      kind="message-modal"
    >
      <div className="modal-body">
        <div className="mini-task">
          <Picture icon={t.icon} />
          {t.title}
        </div>
        <textarea
          aria-label="补充说明"
          disabled={hold}
          className="new-note"
          data-focus
          rows={4}
          placeholder="想让助手留意什么？"
          value={text}
          onChange={(e) => edit(e.target.value)}
          onKeyDown={(e) => {
            if (e.key === 'Enter' && (e.ctrlKey || e.metaKey) && !e.nativeEvent.isComposing) send()
          }}
          maxLength={500}
        />
        <p className="edit-hint">
          {demo ? '仅写入示例任务，不会发送给真实助手。' : '协作助手下次读取任务时会看到这条说明。'}
        </p>
        {error && (
          <p className="error" role="alert">
            {error}
          </p>
        )}
      </div>
      <div className="dialog-foot">
        <button className="soft-button" disabled={hold} onClick={close}>
          取消
        </button>
        <button className="primary-button" onClick={send} disabled={hold || !text.trim()}>
          <ArrowUp />
          提交说明
        </button>
      </div>
    </Modal>
  )
}
type ViewProps = {
  b: Board
  t: Task
  dual: boolean
  answer: (p: Pending) => void
  edit: () => void
  add: () => void
  clarify: () => void
  tick: (t: Task, s: Step) => void
  withdraw: (t: Task, s: Step) => void
}
export function TaskView({ b, t, dual, answer, edit, add, clarify, tick, withdraw }: ViewProps) {
  const self = selfManaged(t)
  const finished = status(t) === 'done'
  const can = canEdit(t)
  const retract = t.steps.filter((s) => s.owner === s.answers.at(-1)?.question.by && s.state === 'queued')
  const heading = finished ? '已完成' : '我的待办'
  const actions = (
    <div className="view-tools">
      {can && (
        <button className="soft-button" onClick={edit}>
          <PenLine />
          编辑任务
        </button>
      )}
      {!self && !finished && (
        <button className="soft-button" onClick={add}>
          <MessageSquarePlus />
          补充说明
        </button>
      )}
      {retract.map((s) => (
        <button key={s.id} title={s.title} className="soft-button" onClick={() => withdraw(t, s)}>
          撤回回复{retract.length > 1 ? ' · ' + s.title : ''}
        </button>
      ))}
      {self && t.steps.length === 1 && (
        <button
          className={finished ? 'soft-button' : 'primary-button'}
          onClick={() => tick(t, t.steps[0])}
        >
          <CheckCheck />
          {finished ? '重新打开' : '标记完成'}
        </button>
      )}
    </div>
  )
  return (
    <div className={'view-panel' + (self ? ' self-view' : '')}>
      <div className={dual ? 'view-scroll' : 'modal-body'}>
        {self ? (
          <div className="detail-content">
            <div className="detail-summary">
              {dual && <div className="inline-head">任务详情</div>}
              <div className="task-heading">
                <Picture icon={t.icon} />
                <div>
                  <span className={'phase ' + (finished ? 'done' : 'active')}>{heading}</span>
                  <h2>{t.title}</h2>
                </div>
              </div>
              <Facts task={t} />
              {t.goal !== t.title && <p className="goal">{t.goal}</p>}
              {t.facts && !t.clarify && !finished && t.goal.length < 478 && (
                <button className="append-intake" onClick={clarify}>
                  <MessageSquarePlus />
                  补一句
                </button>
              )}
              {!!t.clarify && !finished && (
                <button className="intake-question" onClick={clarify}>
                  <img src={window.__ART__.mark} alt="" width="24" height="24" />
                  <span>{t.clarify}</span>
                  <b>补充</b>
                </button>
              )}
              {t.updates?.length ? (
                <aside className="updates">
                  <h3>你的补充</h3>
                  {t.updates.map((v, i) => (
                    <p key={i}>{v.text}</p>
                  ))}
                </aside>
              ) : null}
            </div>
            {t.checklist && (
              <div className="detail-work">
                <section className="steps">
                  <div className="steps-title">
                    <h3>任务步骤</h3>
                    <Meter task={t} large />
                  </div>
                  {t.steps.map((s) => (
                    <button
                      role="checkbox"
                      aria-checked={s.state === 'done'}
                      className="personal-step"
                      key={s.id}
                      onClick={() => tick(t, s)}
                    >
                      {s.state === 'done' ? <CircleCheck /> : <Circle />}
                      <span>{s.title}</span>
                    </button>
                  ))}
                </section>
              </div>
            )}
          </div>
        ) : (
          <Detail task={t} board={b} answer={answer} embedded={dual} />
        )}
      </div>
      {(self || can || !finished) && actions}
    </div>
  )
}
export function ConfirmRemove({
  t,
  close,
  done,
  write,
}: {
  t: Task
  close: () => void
  done: () => void
  write: Writer
}) {
  const [error, warn] = useState('')
  const [busy, wait] = useState(false)
  const submit = async () => {
    if (busy) return
    wait(true)
    try {
      await write({ op: 'task_remove', values: { task: t.id, rev: t.rev } })
      done()
    } catch (e) {
      warn(e instanceof Error ? e.message : '暂时无法删除。')
      wait(false)
    }
  }
  return (
    <Modal
      title="删除任务"
      close={() => {
        if (!busy) close()
      }}
      kind="reset-modal"
    >
      <div className="modal-body">
        <p>确定删除「{t.title}」及其步骤吗？</p>
        {error && (
          <p role="alert" className="error">
            {error}
          </p>
        )}
      </div>
      <div className="dialog-foot">
        <button disabled={busy} className="soft-button" onClick={close}>
          取消
        </button>
        <button disabled={busy} className="primary-button critical" onClick={submit}>
          确认删除
        </button>
      </div>
    </Modal>
  )
}
