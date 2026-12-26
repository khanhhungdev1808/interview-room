import { merge as merge3 } from 'node-diff3'

/**
 * Git thu nhỏ chạy trong trình duyệt để tập gõ lệnh. Kết quả và thông báo theo đúng Git thật
 * (tests/git.test.ts chạy cùng một chuỗi lệnh ở cả hai rồi so), note là lời giải thích thêm bằng tiếng Việt.
 */
export type Tree = Record<string, string>
export interface Commit { id: string; n: number; message: string; parents: string[]; tree: Tree }
export interface Result { out: string; ok: boolean; note?: string }

interface Stash { message: string; base: Tree; index: Tree; work: Tree }
interface Paused { kind: 'merge' | 'rebase' | 'cherry-pick' | 'revert'; message: string; other?: string; label: string; before: string; branch: string | null; todo: string[] }

class Refuse extends Error {
  constructor(message: string, readonly note?: string) {
    super(message)
  }
}
const refuse = (message: string, note?: string): never => {
  throw new Refuse(message, note)
}
const same = (a: Tree, b: Tree) => {
  const names = new Set([...Object.keys(a), ...Object.keys(b)])
  return [...names].every((f) => a[f] === b[f])
}
const names = (...trees: Tree[]) => [...new Set(trees.flatMap((t) => Object.keys(t)))].sort()
const plural = (n: number, word: string) => `${n} ${word}${n === 1 ? '' : 's'}`

export class GitSim {
  commits = new Map<string, Commit>()
  branches: Record<string, string> = {}
  /** Bản nhớ của máy mình về GitHub, chỉ đổi khi push, fetch, pull. */
  tracking: Record<string, string> = {}
  /** Tình trạng thật trên GitHub. */
  server: Record<string, string> = {}
  upstream = new Set<string>()
  branch: string | null = 'main'
  detached: string | null = null
  index: Tree = {}
  work: Tree = {}
  conflicts = new Set<string>()
  paused: Paused | null = null
  stashes: Stash[] = []
  reflog: { id: string; text: string }[] = []
  pullRebase: boolean | null = null
  private count = 0

  get head(): string | null {
    return this.branch ? (this.branches[this.branch] ?? null) : this.detached
  }
  tree(id = this.head): Tree {
    return id ? this.commits.get(id)!.tree : {}
  }

  /** Chạy một dòng, nối được nhiều lệnh bằng &&. */
  run(line: string): Result {
    let last: Result = { out: '', ok: true }
    const outs: string[] = []
    for (const part of splitAnd(line)) {
      last = this.one(part)
      if (last.out) outs.push(last.out)
      if (!last.ok) break
    }
    return { ...last, out: outs.join('\n') }
  }

  private one(line: string): Result {
    if (line.startsWith('@team ')) return this.teammate(line.slice(6))
    try {
      const words = tokenize(line)
      const [program, ...args] = words
      if (!program) return { out: '', ok: true }
      // Nhánh và file nằm trong object thường, nên tên như constructor sẽ trúng thuộc tính có sẵn của JavaScript.
      const reserved = words.flatMap((w) => w.split(/[/.~^]+/)).find((w) => w in Object.prototype)
      if (reserved) return refuse(`fatal: '${reserved}' is not a valid name here`, 'Sân tập không dùng được tên này. Trên máy thật thì vẫn được.')
      const answer = program === 'git' ? this.git(args) : this.shell(program, args)
      return { ok: true, ...(typeof answer === 'string' ? { out: answer } : answer) }
    } catch (e) {
      if (e instanceof Refuse) return { ok: false, out: e.message, note: e.note }
      throw e
    }
  }

  /* ---------- Lệnh thường ---------- */
  private shell(program: string, args: string[]): string {
    const at = args.findIndex((a) => a === '>' || a === '>>')
    if (program === 'echo') {
      const text = (at < 0 ? args : args.slice(0, at)).join(' ')
      if (at < 0) return text
      const file = args[at + 1] ?? refuse('bash: syntax error near unexpected token `newline\'')
      this.work[file] = args[at] === '>>' ? `${this.work[file] ?? ''}${text}\n` : `${text}\n`
      return ''
    }
    if (program === 'touch') return args.forEach((f) => (this.work[f] ??= '')) ?? ''
    if (program === 'ls') return Object.keys(this.work).filter((f) => !f.startsWith('.') || args.includes('-a')).sort().join('  ')
    if (program === 'cat') return args.map((f) => this.work[f] ?? refuse(`cat: ${f}: No such file or directory`)).join('').replace(/\n$/, '')
    if (program === 'rm') {
      for (const f of args.filter((a) => !a.startsWith('-'))) {
        if (this.work[f] === undefined) refuse(`rm: cannot remove '${f}': No such file or directory`)
        delete this.work[f]
      }
      return ''
    }
    return refuse(`${program}: command not found`, 'Sân tập chỉ có git và vài lệnh: echo, touch, cat, ls, rm.')
  }

  /* ---------- git ---------- */
  private git([command, ...args]: string[]): string | Omit<Result, 'ok'> {
    const flags = args.filter((a) => a.startsWith('-') && a !== '--')
    const rest = args.filter((a) => !a.startsWith('-'))
    const has = (...f: string[]) => f.some((x) => flags.includes(x))
    switch (command) {
      case undefined: case 'help': return 'usage: git <command> [<args>]'
      case '--version': case 'version': return 'git version (sân tập)'
      case 'init': return 'Reinitialized existing Git repository in ./.git/'
      case 'status': return this.status(has('-s', '--short'))
      case 'add': return this.add(rest, has('-A', '--all'))
      case 'commit': return this.commit(args)
      case 'log': return this.log(rest, flags)
      case 'show': return this.show(rest[0] ?? 'HEAD')
      case 'diff': return this.diff(rest, has('--staged', '--cached'))
      case 'branch': return this.branchCommand(rest, has)
      case 'switch': return this.switchTo(rest, has('-c', '--create', '-C'), has('--detach', '-d'))
      case 'checkout': return this.checkout(args, rest, has('-b'))
      case 'merge': return this.merge(rest[0], has)
      case 'rebase': return this.rebase(rest[0], has)
      case 'cherry-pick': return has('--abort', '--continue') ? this.resume('cherry-pick', has('--abort')) : this.pickOne('cherry-pick', rest[0])
      case 'revert': return has('--abort', '--continue') ? this.resume('revert', has('--abort')) : this.pickOne('revert', rest[0], args.includes('-m') ? Number(args[args.indexOf('-m') + 1]) : undefined)
      case 'reset': return this.reset(rest, flags)
      case 'restore': return this.restore(rest, has('--staged', '-S'), has('--worktree', '-W'))
      case 'rm': return this.remove(rest, has('--cached'))
      case 'stash': return this.stash(rest[0] ?? 'push', has('-u', '--include-untracked'), has('-m') ? rest.at(-1) : undefined)
      case 'reflog': return this.reflog.map((r, i) => `${r.id} HEAD@{${i}}: ${r.text}`).join('\n')
      case 'remote': return has('-v') ? 'origin\tgit@github.com:ban/du-an.git (fetch)\norigin\tgit@github.com:ban/du-an.git (push)' : rest[0] === 'add' ? refuse('error: remote origin already exists.') : 'origin'
      case 'push': return this.push(rest, has('-f', '--force'), has('--force-with-lease'), has('-u', '--set-upstream'))
      case 'fetch': return this.fetch()
      case 'pull': return this.pull(rest, has)
      case 'config': return this.config(rest)
      default: return refuse(`git: '${command}' is not a git command. See 'git --help'.`, 'Hoặc sân tập này chưa có lệnh đó. Gõ thử trên máy thật nhé.')
    }
  }

  private config([key, value]: string[]) {
    if (key === 'pull.rebase' && value) this.pullRebase = value === 'true'
    return ''
  }

  private ignored(file: string) {
    return (this.work['.gitignore'] ?? '').split('\n').some((raw) => {
      const p = raw.trim().replace(/\/$/, '')
      if (!p || p.startsWith('#')) return false
      return p.startsWith('*') ? file.endsWith(p.slice(1)) : file === p || file.startsWith(`${p}/`) || file.endsWith(`/${p}`)
    })
  }
  changes() {
    const head = this.tree()
    const list = (from: Tree, to: Tree) =>
      names(from, to).filter((f) => from[f] !== to[f]).map((f) => ({ file: f, kind: from[f] === undefined ? 'new file' : to[f] === undefined ? 'deleted' : 'modified' }))
    const tracked = Object.fromEntries(Object.entries(this.work).filter(([f]) => this.index[f] !== undefined))
    return {
      staged: list(head, this.index).filter((c) => !this.conflicts.has(c.file)),
      unstaged: list(this.index, tracked).filter((c) => !this.conflicts.has(c.file)),
      untracked: Object.keys(this.work).filter((f) => this.index[f] === undefined && !this.conflicts.has(f) && !this.ignored(f)).sort(),
      conflicts: [...this.conflicts].sort(),
    }
  }

  private status(short: boolean): string {
    const { staged, unstaged, untracked, conflicts } = this.changes()
    if (short) {
      const letter: Record<string, string> = { 'new file': 'A', deleted: 'D', modified: 'M' }
      const files = names(Object.fromEntries([...staged, ...unstaged].map((c) => [c.file, ''])))
      return [
        ...conflicts.map((f) => `UU ${f}`),
        ...files.map((f) => `${letter[staged.find((c) => c.file === f)?.kind ?? ''] ?? ' '}${letter[unstaged.find((c) => c.file === f)?.kind ?? ''] ?? ' '} ${f}`),
        ...untracked.map((f) => `?? ${f}`),
      ].join('\n')
    }
    const lines = [this.paused?.kind === 'rebase' ? `interactive rebase in progress; onto ${this.paused.label}` : this.branch ? `On branch ${this.branch}` : `HEAD detached at ${this.detached}`]
    const mine = this.branch && this.upstream.has(this.branch) ? this.tracking[this.branch] : undefined
    if (mine && this.head) {
      const ahead = this.missing(mine, this.head).length
      const behind = this.missing(this.head, mine).length
      const name = `'origin/${this.branch}'`
      lines.push(
        ahead && behind ? `Your branch and ${name} have diverged,\nand have ${ahead} and ${behind} different commits each, respectively.`
        : ahead ? `Your branch is ahead of ${name} by ${plural(ahead, 'commit')}.\n  (use "git push" to publish your local commits)`
        : behind ? `Your branch is behind ${name} by ${plural(behind, 'commit')}, and can be fast-forwarded.\n  (use "git pull" to update your local branch)`
        : `Your branch is up to date with ${name}.`,
      )
    }
    if (this.paused && conflicts.length) {
      const fix = { merge: '  (fix conflicts and run "git commit")\n  (use "git merge --abort" to abort the merge)', rebase: '  (fix conflicts and then run "git rebase --continue")\n  (use "git rebase --abort" to check out the original branch)', 'cherry-pick': '  (fix conflicts and run "git cherry-pick --continue")', revert: '  (fix conflicts and run "git revert --continue")' }[this.paused.kind]
      lines.push(`You have unmerged paths.\n${fix}`)
    } else if (this.paused?.kind === 'merge') lines.push('All conflicts fixed but you are still merging.\n  (use "git commit" to conclude merge)')
    if (!this.head) lines.push('\nNo commits yet')
    const block = (title: string, hint: string, files: { file: string; kind: string }[]) =>
      files.length && lines.push(`\n${title}\n  (${hint})\n${files.map((c) => `\t${c.kind ? `${`${c.kind}:`.padEnd(12)}` : ''}${c.file}`).join('\n')}`)
    block('Changes to be committed:', this.head ? 'use "git restore --staged <file>..." to unstage' : 'use "git rm --cached <file>..." to unstage', staged)
    block('Unmerged paths:', 'use "git add <file>..." to mark resolution', conflicts.map((file) => ({ file, kind: 'both modified' })))
    block('Changes not staged for commit:', 'use "git add <file>..." to update what will be committed', unstaged)
    block('Untracked files:', 'use "git add <file>..." to include in what will be committed', untracked.map((file) => ({ file, kind: '' })))
    if (!staged.length && !conflicts.length) {
      if (unstaged.length) lines.push('\nno changes added to commit (use "git add" and/or "git commit -a")')
      else if (untracked.length) lines.push('\nnothing added to commit but untracked files present (use "git add" to track)')
      else if (!this.paused) lines.push(this.head ? 'nothing to commit, working tree clean' : '\nnothing to commit (create/copy files and use "git add" to track)')
    }
    return lines.join('\n')
  }

  private add(files: string[], all: boolean, tracked = false): string {
    if (!files.length && !all) return refuse('Nothing specified, nothing added.', 'Ghi tên file, hoặc dấu chấm để lấy tất cả: git add .')
    const wanted = tracked ? files : all || files.includes('.') ? names(this.work, this.index).filter((f) => this.index[f] !== undefined || !this.ignored(f)) : files
    for (const f of wanted) {
      if (this.work[f] === undefined && this.index[f] === undefined && !this.conflicts.has(f)) refuse(`fatal: pathspec '${f}' did not match any files`)
      if (this.index[f] === undefined && this.work[f] !== undefined && this.ignored(f)) refuse(`The following paths are ignored by one of your .gitignore files:\n${f}`)
    }
    for (const f of wanted) {
      if (this.work[f] === undefined) delete this.index[f]
      else this.index[f] = this.work[f]
      this.conflicts.delete(f)
    }
    return ''
  }

  private commit(args: string[]): string | Omit<Result, 'ok'> {
    if (args.some((a) => /^-[a-z]*a[a-z]*$/.test(a) || a === '--all')) this.add(names(this.index, Object.fromEntries([...this.conflicts].map((f) => [f, '']))), true, true)
    if (this.conflicts.size) return refuse(`error: Committing is not possible because you have unmerged files.\nhint: Fix them up in the work tree, and then use 'git add/rm <file>'`, 'Sửa file cho đúng, xoá các dấu <<<<<<< rồi git add file đó.')
    const amend = args.includes('--amend')
    const at = args.findIndex((a) => /^-[a-z]*m$/.test(a) || a === '--message')
    if (amend && this.paused && this.paused.kind !== 'rebase') return refuse(`fatal: You are in the middle of a ${this.paused.kind === 'merge' ? 'merge' : 'cherry-pick'} -- cannot amend.`)
    const old = this.head ? this.commits.get(this.head)! : null
    const message = at >= 0 ? args[at + 1] : amend ? old?.message : this.paused?.message
    if (at >= 0 && !message) return refuse('error: switch `m\' requires a value')
    const changed = !same(this.index, this.tree())
    if (!changed && !amend && this.paused?.kind !== 'merge') return refuse(this.status(false), 'Chưa có gì trong vùng chuẩn bị. Chạy git add trước.')
    if (!message) return refuse('error: there was a problem with the editor', 'Git thật sẽ mở trình soạn thảo để bạn viết lời mô tả. Ở đây hãy ghi luôn: git commit -m "lời mô tả"')
    const parents = amend ? (old ?? refuse('fatal: You have nothing to amend.')).parents : [this.head, this.paused?.kind === 'merge' ? this.paused.other! : null].filter((x): x is string => Boolean(x))
    const c = this.save(message, parents, this.index)
    const merging = this.paused?.kind === 'merge'
    this.move(c.id, `commit${amend ? ' (amend)' : merging ? ' (merge)' : old ? '' : ' (initial)'}: ${message}`)
    if (this.paused && this.paused.kind !== 'rebase') this.paused = null
    return `[${this.branch ?? 'detached HEAD'}${old ? '' : ' (root-commit)'} ${c.id}] ${message}`
  }

  private save(message: string, parents: string[], tree: Tree): Commit {
    const n = ++this.count
    const c = { id: hash(`${n}|${message}|${parents.join()}|${JSON.stringify(tree)}`), n, message, parents, tree: { ...tree } }
    this.commits.set(c.id, c)
    return c
  }
  /** Dời HEAD, và nhánh đang đứng, tới một commit. */
  private move(id: string, text: string) {
    if (this.branch) this.branches[this.branch] = id
    else this.detached = id
    this.reflog.unshift({ id, text })
  }

  /* ---------- Tìm commit ---------- */
  private resolve(name = 'HEAD'): string {
    const unknown = () => refuse(`fatal: ambiguous argument '${name}': unknown revision or path not in the working tree.`, 'Không có nhánh hay commit nào tên như vậy. Xem lại bằng git branch hoặc git log.')
    const [, base = '', tail = ''] = /^(.*?)((?:[~^]\d*)*)$/.exec(name) ?? []
    let id: string | undefined
    const log = /^(?:HEAD)?@\{(\d+)\}$/.exec(base)
    if (log) id = this.reflog[Number(log[1])]?.id ?? refuse(`fatal: log for 'HEAD' only has ${this.reflog.length} entries`)
    else if (base === 'HEAD' || base === '@') id = this.head ?? refuse("fatal: ambiguous argument 'HEAD': unknown revision or path not in the working tree.")
    else if (this.branches[base]) id = this.branches[base]
    else if (base.startsWith('origin/')) id = this.tracking[base.slice(7)]
    else if (base.length >= 4) id = [...this.commits.keys()].find((c) => c.startsWith(base) || base.startsWith(c))
    for (const step of tail.match(/[~^]\d*/g) ?? []) {
      const n = step.length > 1 ? Number(step.slice(1)) : 1
      if (step[0] === '^') id = n === 0 ? id : id && this.commits.get(id)!.parents[n - 1]
      else for (let i = 0; i < n; i++) id = id && this.commits.get(id)!.parents[0]
    }
    return id ?? unknown()
  }
  reach(id: string | null | undefined): Set<string> {
    const seen = new Set<string>()
    const next = id ? [id] : []
    while (next.length) {
      const c = next.pop()!
      if (seen.has(c)) continue
      seen.add(c)
      next.push(...this.commits.get(c)!.parents)
    }
    return seen
  }
  /** Những commit có ở to mà không có ở from, cũ trước mới sau. */
  private missing(from: string, to: string) {
    const have = this.reach(from)
    return [...this.reach(to)].filter((c) => !have.has(c)).map((c) => this.commits.get(c)!).sort((a, b) => a.n - b.n)
  }
  private mergeBase(a: string, b: string): string | undefined {
    const other = this.reach(b)
    const common = [...this.reach(a)].filter((c) => other.has(c))
    return common.filter((c) => !common.some((d) => d !== c && this.reach(d).has(c))).sort((x, y) => this.commits.get(y)!.n - this.commits.get(x)!.n)[0]
  }

  private log(rest: string[], flags: string[]): string {
    const [from, to] = rest[0]?.includes('..') ? rest[0].split('..') : [undefined, rest[0]]
    if (!this.head && !rest[0]) return refuse(`fatal: your current branch '${this.branch}' does not have any commits yet`)
    const start = flags.includes('--all') ? [this.head!, ...Object.values(this.branches), ...Object.values(this.tracking)] : [this.resolve(to || 'HEAD')]
    const hidden = this.reach(from ? this.resolve(from) : null)
    const limit = Number(flags.map((f) => /^-n?(\d+)$/.exec(f)?.[1]).find(Boolean) ?? 99)
    const list = [...new Set(start.flatMap((s) => [...this.reach(s)]))].filter((c) => !hidden.has(c)).map((c) => this.commits.get(c)!).sort((a, b) => b.n - a.n).slice(0, limit)
    return list
      .map((c) => {
        const labels = this.labels(c.id)
        const tail = labels.length ? ` (${labels.join(', ')})` : ''
        return flags.includes('--oneline') ? `${c.id}${tail} ${c.message}` : `commit ${c.id}${tail}\n${c.parents.length > 1 ? `Merge: ${c.parents.join(' ')}\n` : ''}Author: Bạn <ban@example.com>\n\n    ${c.message}\n`
      })
      .join('\n')
  }
  labels(id: string): string[] {
    const here = this.branch && this.branches[this.branch] === id ? [`HEAD -> ${this.branch}`] : !this.branch && this.detached === id ? ['HEAD'] : []
    return [...here, ...Object.keys(this.branches).filter((b) => this.branches[b] === id && b !== this.branch), ...Object.keys(this.tracking).filter((b) => this.tracking[b] === id).map((b) => `origin/${b}`)]
  }
  private show(name: string): string {
    const c = this.commits.get(this.resolve(name))!
    return `commit ${c.id}\nAuthor: Bạn <ban@example.com>\n\n    ${c.message}\n\n${patch(c.parents[0] ? this.tree(c.parents[0]) : {}, c.tree)}`
  }
  private diff(rest: string[], staged: boolean): string {
    const pick = (t: Tree) => (rest.length && !staged ? Object.fromEntries(Object.entries(t).filter(([f]) => rest.includes(f))) : t)
    if (staged) return patch(this.tree(), this.index)
    return patch(pick(this.index), pick(Object.fromEntries(Object.entries(this.work).filter(([f]) => this.index[f] !== undefined))))
  }

  /* ---------- Nhánh ---------- */
  private branchCommand(rest: string[], has: (...f: string[]) => boolean): string {
    const [name, from] = rest
    if (has('-d', '-D')) {
      if (!name || !this.branches[name]) return refuse(`error: branch '${name ?? ''}' not found`)
      if (name === this.branch) return refuse(`error: cannot delete branch '${name}' used by worktree at '.'`, 'Đang đứng trên nhánh này. Sang nhánh khác rồi hãy xoá.')
      const id = this.branches[name]
      if (has('-d') && !this.reach(this.head).has(id)) return refuse(`error: the branch '${name}' is not fully merged`, 'Nhánh còn commit chưa gộp vào đâu. Chắc chắn muốn bỏ thì dùng git branch -D.')
      delete this.branches[name]
      return `Deleted branch ${name} (was ${id}).`
    }
    if (has('-m', '-M')) {
      const to = from ?? name ?? refuse('fatal: branch name required')
      const old = from ? name! : this.branch!
      if (this.branches[old]) this.branches[to] = this.branches[old]
      delete this.branches[old]
      if (this.branch === old) this.branch = to
      return ''
    }
    if (!name) return Object.keys(this.branches).sort().map((b) => `${b === this.branch ? '*' : ' '} ${b}`).concat(has('-a') ? Object.keys(this.tracking).map((b) => `  remotes/origin/${b}`) : []).join('\n')
    this.create(name, from)
    return ''
  }
  private create(name: string, from?: string) {
    if (this.branches[name]) refuse(`fatal: a branch named '${name}' already exists`)
    if (/[\s~^:?*[\\]|^-|\.\.|\/$/.test(name)) refuse(`fatal: '${name}' is not a valid branch name`)
    this.branches[name] = this.resolve(from)
  }
  private switchTo([name, from]: string[], create: boolean, detach: boolean): string {
    if (this.paused) return refuse(`fatal: cannot switch branch while ${this.paused.kind === 'rebase' ? 'rebasing' : this.paused.kind === 'merge' ? 'merging' : `${this.paused.kind}ing`}`, `Đang ${this.paused.kind} dở. Làm cho xong, hoặc bỏ bằng git ${this.paused.kind} --abort.`)
    if (!name) return refuse('fatal: missing branch or commit argument')
    if (create) {
      if (!this.head) {
        this.branch = name
        return `Switched to a new branch '${name}'`
      }
      const target = this.resolve(from)
      if (this.branches[name]) refuse(`fatal: a branch named '${name}' already exists`)
      this.carry(target, 'checkout')
      this.create(name, from)
      return this.stand(name, `Switched to a new branch '${name}'`)
    }
    if (detach) {
      const id = this.resolve(name)
      this.carry(id, 'checkout')
      const was = this.branch ?? this.detached
      Object.assign(this, { branch: null, detached: id })
      this.reflog.unshift({ id, text: `checkout: moving from ${was} to ${name}` })
      return `HEAD is now at ${id} ${this.commits.get(id)!.message}`
    }
    if (name === this.branch) return this.head ? this.stand(name, `Already on '${name}'`) : `Already on '${name}'`
    // Nhánh chỉ có trên GitHub thì Git tự tạo bản trên máy.
    if (!this.branches[name] && this.tracking[name]) {
      this.carry(this.tracking[name], 'checkout')
      this.branches[name] = this.tracking[name]
      this.upstream.add(name)
      return this.stand(name, `branch '${name}' set up to track 'origin/${name}'.\nSwitched to a new branch '${name}'`)
    }
    if (!this.branches[name]) return refuse(`fatal: invalid reference: ${name}`, `Chưa có nhánh này. Muốn tạo mới thì thêm -c: git switch -c ${name}`)
    this.carry(this.branches[name], 'checkout')
    return this.stand(name, `Switched to branch '${name}'`)
  }
  private stand(name: string, out: string) {
    this.reflog.unshift({ id: this.branches[name]!, text: `checkout: moving from ${this.branch ?? this.detached} to ${name}` })
    Object.assign(this, { branch: name, detached: null })
    return out
  }
  private checkout(args: string[], rest: string[], create: boolean): string {
    const dash = args.indexOf('--')
    if (dash >= 0) return this.restore(args.slice(dash + 1), false, false)
    const side = args.find((a) => a === '--ours' || a === '--theirs')
    if (side && this.paused) {
      const other = side === '--ours' ? this.tree() : this.tree(this.paused.kind === 'merge' ? this.paused.other : this.paused.todo[0])
      rest.forEach((f) => other[f] !== undefined && (this.work[f] = other[f]))
      return `Updated ${plural(rest.length, 'path')} from the index`
    }
    const name = rest[0]
    if (!create && name && !this.branches[name] && !this.tracking[name]) {
      if (this.index[name] !== undefined) return this.restore(rest, false, false)
      try {
        this.resolve(name)
      } catch {
        return refuse(`error: pathspec '${name}' did not match any file(s) known to git`)
      }
      return this.switchTo(rest, false, true)
    }
    return this.switchTo(rest, create, false)
  }

  /** Đổi file sang bản của commit khác, giữ lại sửa đổi không liên quan. Có nguy cơ đè mất thì từ chối. */
  private carry(target: string, verb: string) {
    const from = this.tree()
    const to = this.tree(target)
    const touched = names(from, to).filter((f) => from[f] !== to[f])
    const lost = touched.filter((f) => (this.index[f] !== from[f] && this.index[f] !== to[f]) || (this.work[f] !== from[f] && this.work[f] !== this.index[f]) || (this.index[f] === from[f] && this.work[f] !== from[f]))
    if (lost.length) {
      const fresh = lost.every((f) => this.index[f] === undefined)
      refuse(
        `error: ${fresh ? `The following untracked working tree files would be overwritten by ${verb}` : `Your local changes to the following files would be overwritten by ${verb}`}:\n${lost.map((f) => `\t${f}`).join('\n')}\nPlease ${fresh ? `move or remove them before you ${verb === 'merge' ? 'merge' : 'switch branches'}` : `commit your changes or stash them before you ${verb === 'merge' ? 'merge' : 'switch branches'}`}.\nAborting`,
        'Bạn còn sửa đổi chưa lưu. Commit, hoặc cất tạm bằng git stash.',
      )
    }
    for (const f of touched) this.put(f, to[f])
  }
  private put(f: string, content: string | undefined) {
    if (content === undefined) {
      delete this.index[f]
      delete this.work[f]
    } else this.index[f] = this.work[f] = content
  }
  private get dirty() {
    const c = this.changes()
    return c.staged.length + c.unstaged.length + c.conflicts.length > 0
  }

  /* ---------- Gộp ---------- */
  /** Gộp ba bên: gốc chung, bên mình, bên kia. */
  private combine(base: Tree, ours: Tree, theirs: Tree, label: string, mine = 'HEAD') {
    const tree: Tree = {}
    const conflicts: string[] = []
    for (const f of names(base, ours, theirs)) {
      const [o, a, b] = [base[f], ours[f], theirs[f]]
      let result = a === b || b === o ? a : a === o ? b : undefined
      if (!(a === b || b === o || a === o)) {
        if (a === undefined || b === undefined) {
          result = a ?? b
          conflicts.push(f)
        } else {
          const lines = (t = '') => (t ? t.replace(/\n$/, '').split('\n') : [])
          const m = merge3(lines(a), lines(o), lines(b), { excludeFalseConflicts: true, label: { a: mine, b: label } })
          result = m.result.length ? `${m.result.join('\n')}\n` : ''
          if (m.conflict) conflicts.push(f)
        }
      }
      if (result !== undefined) tree[f] = result
    }
    return { tree, conflicts }
  }
  /** Ghi kết quả gộp ra file. File đang conflict thì vùng chuẩn bị giữ bản của mình. */
  private apply({ tree, conflicts }: { tree: Tree; conflicts: string[] }) {
    const from = this.tree()
    for (const f of names(from, tree)) {
      if (from[f] === tree[f] && !conflicts.includes(f)) continue
      if (conflicts.includes(f)) {
        this.conflicts.add(f)
        this.work[f] = tree[f]!
      } else this.put(f, tree[f])
    }
  }

  private merge(name: string | undefined, has: (...f: string[]) => boolean, from?: string): string {
    if (has('--abort')) {
      if (this.paused?.kind !== 'merge') return refuse('fatal: There is no merge to abort (MERGE_HEAD missing).')
      return this.giveUp()
    }
    if (has('--continue')) return this.paused?.kind === 'merge' ? this.text(this.commit([])) : refuse('fatal: There is no merge in progress (MERGE_HEAD missing).')
    if (this.paused) return refuse('error: Merging is not possible because you have unmerged files.', 'Lần gộp trước còn dở. Xử lý conflict xong rồi git commit, hoặc git merge --abort.')
    if (!name) return refuse('fatal: No remote for the current branch.')
    const other = this.branches[name] ?? this.resolve(name)
    const head = this.head
    if (!head) return refuse('fatal: refusing to merge')
    if (this.reach(head).has(other)) return 'Already up to date.'
    if (this.reach(other).has(head) && !has('--no-ff')) {
      this.carry(other, 'merge')
      this.move(other, `merge ${name}: Fast-forward`)
      return `Updating ${head}..${other}\nFast-forward`
    }
    if (has('--ff-only')) return refuse('fatal: Not possible to fast-forward, aborting.')
    const base = this.mergeBase(head, other) ?? refuse('fatal: refusing to merge unrelated histories')
    const mixed = this.combine(this.tree(base), this.tree(), this.tree(other), name)
    this.guard(mixed.tree, mixed.conflicts)
    const message = from ? `Merge branch '${from}' of github.com:ban/du-an${this.branch === 'main' ? '' : ` into ${this.branch}`}` : `Merge ${name.startsWith('origin/') ? 'remote-tracking branch' : 'branch'} '${name}'${this.branch === 'main' ? '' : ` into ${this.branch}`}`
    this.apply(mixed)
    this.paused = { kind: 'merge', message, other, label: name, before: head, branch: this.branch, todo: [] }
    if (mixed.conflicts.length) return refuse(`${mixed.conflicts.map((f) => `Auto-merging ${f}\nCONFLICT (content): Merge conflict in ${f}`).join('\n')}\nAutomatic merge failed; fix conflicts and then commit the result.`, 'Hai bên sửa cùng một chỗ. Dùng cat để xem file, sửa lại cho đúng, rồi git add và git commit.')
    const c = this.save(message, [head, other], this.index)
    this.paused = null
    this.move(c.id, `merge ${name}: Merge made by the 'ort' strategy.`)
    return "Merge made by the 'ort' strategy."
  }
  /** Gộp mà đụng tới file đang sửa dở thì từ chối trước khi làm gì. */
  private guard(tree: Tree, conflicts: string[]) {
    const head = this.tree()
    if (!same(this.index, head)) refuse('error: Your local changes to the following files would be overwritten by merge:\n' + names(this.index, head).filter((f) => this.index[f] !== head[f]).map((f) => `  ${f}`).join('\n'), 'Bạn còn thay đổi chưa commit. Commit hoặc git stash trước.')
    const lost = names(tree, head).filter((f) => (tree[f] !== head[f] || conflicts.includes(f)) && this.work[f] !== head[f])
    if (lost.length) refuse(`error: Your local changes to the following files would be overwritten by merge:\n${lost.map((f) => `\t${f}`).join('\n')}\nPlease commit your changes or stash them before you merge.\nAborting`, 'Bạn còn thay đổi chưa commit. Commit hoặc git stash trước.')
  }
  private text = (r: string | Omit<Result, 'ok'>) => (typeof r === 'string' ? r : r.out)
  private giveUp(): string {
    const p = this.paused!
    // Sửa đổi không dính tới lần gộp thì giữ lại, giống git reset --merge.
    const head = this.tree()
    const mine = p.kind === 'rebase' ? [] : Object.keys(this.work).filter((f) => !this.conflicts.has(f) && this.index[f] === head[f] && this.work[f] !== this.index[f]).map((f) => [f, this.work[f]!] as const)
    this.hard(p.before)
    for (const [f, text] of mine) this.work[f] = text
    this.paused = null
    if (p.branch) Object.assign(this, { branch: p.branch, detached: null })
    if (p.kind === 'rebase') {
      this.branches[p.branch!] = p.before
      this.reflog.unshift({ id: p.before, text: `rebase (abort): returning to refs/heads/${p.branch}` })
    }
    return ''
  }

  private rebase(name: string | undefined, has: (...f: string[]) => boolean): string {
    if (has('--abort', '--continue', '--skip')) {
      if (this.paused?.kind !== 'rebase') return refuse('fatal: no rebase in progress')
      if (has('--abort')) return this.giveUp()
      if (has('--skip')) {
        this.hard(this.head!)
        this.paused.todo.shift()
        return this.replay()
      }
      if (this.conflicts.size) return refuse(`${[...this.conflicts].map((f) => `${f}: needs merge`).join('\n')}\nYou must edit all merge conflicts and then\nmark them as resolved using git add`, 'Sửa file rồi git add, sau đó mới --continue.')
      const c = this.commits.get(this.paused.todo.shift()!)!
      if (!same(this.index, this.tree())) this.move(this.save(c.message, [this.head!], this.index).id, `rebase (continue): ${c.message}`)
      return this.replay()
    }
    if (this.paused?.kind === 'rebase' || this.conflicts.size) return refuse(this.paused?.kind === 'rebase' ? 'fatal: It seems that there is already a rebase-merge directory, and\nI wonder if you are in the middle of another rebase.' : 'error: cannot rebase: You have unstaged changes.\nerror: Please commit or stash them.', 'Việc trước còn dở. Làm cho xong hoặc --abort rồi mới rebase.')
    if (this.dirty) return refuse(`error: cannot rebase: ${this.changes().unstaged.length ? 'You have unstaged changes' : 'Your index contains uncommitted changes'}.\nerror: Please commit or stash them.`, 'Commit hoặc git stash trước rồi rebase.')
    if (!name) return refuse('There is no tracking information for the current branch.\nPlease specify which branch you want to rebase against.')
    const onto = this.resolve(name)
    const head = this.head!
    if (!this.branch) return refuse('fatal: rebase ở trạng thái detached HEAD chưa có trong sân tập')
    if (this.reach(head).has(onto) && this.missing(onto, head).every((c) => c.parents.length === 1)) return `Current branch ${this.branch} is up to date.`
    // Commit có cùng thay đổi đã nằm sẵn bên kia thì bỏ qua, giống Git.
    const change = (c: Commit) => patch(c.parents[0] ? this.tree(c.parents[0]) : {}, c.tree)
    const already = new Set(this.missing(head, onto).filter((c) => c.parents.length === 1).map(change))
    const todo = this.missing(onto, head).filter((c) => c.parents.length === 1 && !already.has(change(c))).map((c) => c.id)
    this.carry(onto, 'checkout')
    this.paused = { kind: 'rebase', message: '', label: onto, before: head, branch: this.branch, todo }
    Object.assign(this, { detached: onto, branch: null })
    this.reflog.unshift({ id: onto, text: `rebase (start): checkout ${name}` })
    return this.replay()
  }
  private replay(): string {
    const p = this.paused!
    while (p.todo.length) {
      const c = this.commits.get(p.todo[0]!)!
      const mixed = this.combine(this.tree(c.parents[0]), this.tree(), c.tree, `${c.id} (${c.message})`)
      this.apply(mixed)
      if (mixed.conflicts.length) return refuse(`${mixed.conflicts.map((f) => `CONFLICT (content): Merge conflict in ${f}`).join('\n')}\nerror: could not apply ${c.id}... ${c.message}\nhint: Resolve all conflicts manually, mark them as resolved with\nhint: "git add/rm <conflicted_files>", then run "git rebase --continue".`, 'Sửa file cho đúng, git add, rồi git rebase --continue. Muốn thôi thì git rebase --abort.')
      if (!same(mixed.tree, this.tree())) this.move(this.save(c.message, [this.head!], mixed.tree).id, `rebase (pick): ${c.message}`)
      p.todo.shift()
    }
    this.branches[p.branch!] = this.head!
    Object.assign(this, { branch: p.branch, detached: null, paused: null })
    this.reflog.unshift({ id: this.head!, text: `rebase (finish): returning to refs/heads/${p.branch}` })
    return `Successfully rebased and updated refs/heads/${p.branch}.`
  }

  private pickOne(kind: 'cherry-pick' | 'revert', name: string | undefined, side?: number): string {
    if (!name) return refuse(`usage: git ${kind} <commit>`)
    if (this.paused) return refuse(`error: ${kind} is not possible because you have unmerged files.`)
    const c = this.commits.get(this.resolve(name))!
    if (c.parents.length > 1 && !side) return refuse(`error: commit ${c.id} is a merge but no -m option was given.\nfatal: ${kind} failed`, 'Merge commit có hai cha, Git cần biết giữ bên nào. Thường là -m 1, tức nhánh đã nhận gộp.')
    const before = this.tree(c.parents[(side ?? 1) - 1])
    const parent = c.parents.length ? before : {}
    const label = kind === 'revert' ? `parent of ${c.id} (${c.message})` : `${c.id} (${c.message})`
    const mixed = kind === 'revert' ? this.combine(c.tree, this.tree(), parent, label) : this.combine(parent, this.tree(), c.tree, label)
    this.guard(mixed.tree, mixed.conflicts)
    const message = kind === 'cherry-pick' ? c.message : /^Revert "(?!Revert ")(.*)"$/.test(c.message) ? c.message.replace('Revert', 'Reapply') : `Revert "${c.message}"`
    this.apply(mixed)
    this.paused = { kind, message, label, before: this.head!, branch: this.branch, todo: [c.id] }
    if (mixed.conflicts.length) return refuse(`${mixed.conflicts.map((f) => `CONFLICT (content): Merge conflict in ${f}`).join('\n')}\nerror: could not ${kind === 'revert' ? 'revert' : 'apply'} ${c.id}... ${c.message}`, `Sửa file, git add, rồi git ${kind} --continue.`)
    if (same(mixed.tree, this.tree())) {
      return refuse(`The previous ${kind} is now empty, possibly due to conflict resolution.\nOtherwise, please use 'git ${kind} --skip'`, `Thay đổi này đã có sẵn nên không còn gì để ghi. Bỏ qua bằng git ${kind} --abort.`)
    }
    this.paused = null
    const made = this.save(message, [this.head!], mixed.tree)
    this.move(made.id, `${kind}: ${message}`)
    return `[${this.branch ?? 'detached HEAD'} ${made.id}] ${message}`
  }
  private resume(kind: 'cherry-pick' | 'revert', abort: boolean): string {
    if (this.paused?.kind !== 'cherry-pick' && this.paused?.kind !== 'revert') return refuse(`error: no cherry-pick or revert in progress\nfatal: ${kind} failed`)
    return abort ? this.giveUp() : this.text(this.commit([]))
  }

  /* ---------- Hoàn tác ---------- */
  private hard(id: string) {
    const to = this.tree(id)
    for (const f of names(this.index, this.tree(), to)) this.put(f, to[f])
    for (const f of this.conflicts) if (to[f] === undefined) delete this.work[f]
    this.conflicts.clear()
  }
  private reset(rest: string[], flags: string[]): string {
    const mode = (['--soft', '--hard'] as const).find((m) => flags.includes(m)) ?? '--mixed'
    const known = rest[0] !== undefined && (this.index[rest[0]] !== undefined || this.tree()[rest[0]] !== undefined || rest[0] === '.')
    if (mode === '--mixed' && known && !this.branches[rest[0]!]) return this.restore(rest, true, false)
    const id = this.resolve(rest[0])
    if (mode === '--soft' && this.conflicts.size) return refuse('fatal: Cannot do a soft reset in the middle of a merge.')
    if (mode === '--hard') this.hard(id)
    else if (mode === '--mixed') {
      this.index = { ...this.tree(id) }
      this.conflicts.clear()
    }
    if (mode !== '--soft' && this.paused?.kind !== 'rebase') this.paused = null
    this.move(id, `reset: moving to ${rest[0] ?? 'HEAD'}`)
    if (mode === '--hard') return `HEAD is now at ${id} ${this.commits.get(id)!.message}`
    const { unstaged } = this.changes()
    return mode === '--mixed' && unstaged.length ? `Unstaged changes after reset:\n${unstaged.map((c) => `${c.kind === 'deleted' ? 'D' : 'M'}\t${c.file}`).join('\n')}` : ''
  }
  private restore(files: string[], staged: boolean, both: boolean): string {
    if (!files.length) return refuse('fatal: you must specify path(s) to restore')
    const source = staged ? this.tree() : this.index
    const list = files.includes('.') ? names(source, staged ? this.index : {}) : files
    if (!list.length) refuse("error: pathspec '.' did not match any file(s) known to git")
    for (const f of list) if (source[f] === undefined && !(staged && this.index[f] !== undefined)) refuse(`error: pathspec '${f}' did not match any file(s) known to git`)
    for (const f of list) {
      if (staged) {
        if (source[f] === undefined) delete this.index[f]
        else this.index[f] = source[f]
      }
      if (!staged || both) {
        if (source[f] === undefined) delete this.work[f]
        else this.work[f] = source[f]
      }
    }
    return ''
  }
  private remove(files: string[], cached: boolean): string {
    for (const f of files) if (this.index[f] === undefined) refuse(`fatal: pathspec '${f}' did not match any files`)
    const head = this.tree()
    const lost = files.filter((f) => (cached ? this.index[f] !== head[f] && this.index[f] !== this.work[f] && this.work[f] !== undefined : this.work[f] !== undefined && (this.work[f] !== this.index[f] || this.index[f] !== head[f])))
    if (lost.length) refuse(`error: the following file has ${this.work[lost[0]!] !== this.index[lost[0]!] ? 'local modifications' : 'changes staged in the index'}:\n${lost.map((f) => `    ${f}`).join('\n')}\n(use --cached to keep the file, or -f to force removal)`, 'File này còn sửa đổi chưa commit. Chỉ muốn Git thôi theo dõi thì dùng --cached.')
    for (const f of files) {
      delete this.index[f]
      if (!cached) delete this.work[f]
    }
    return files.map((f) => `rm '${f}'`).join('\n')
  }
  private stash(action: string, untracked: boolean, message?: string): string {
    const top = this.stashes[0]
    if (action === 'list') return this.stashes.map((s, i) => `stash@{${i}}: ${s.message}`).join('\n')
    if (action === 'push' || action === 'save') {
      const { staged, unstaged, untracked: loose } = this.changes()
      const extra = loose.filter((f) => this.tree()[f] === undefined)
      if (!this.head) return refuse('You do not have the initial commit yet')
      if (!staged.length && !unstaged.length && !(untracked && extra.length)) return { out: 'No local changes to save' }.out
      const where = this.branch ?? '(no branch)'
      const text = message ? `On ${where}: ${message}` : `WIP on ${where}: ${this.head} ${this.commits.get(this.head)!.message}`
      const keep = untracked ? [] : extra
      const work = Object.fromEntries(Object.entries(this.work).filter(([f]) => !keep.includes(f) && (this.index[f] !== undefined || this.tree()[f] !== undefined || untracked)))
      this.reflog.unshift({ id: this.head, text: 'reset: moving to HEAD' })
      this.stashes.unshift({ message: text, base: { ...this.tree() }, index: { ...this.index }, work })
      const stay = Object.fromEntries(keep.map((f) => [f, this.work[f]!]))
      this.index = { ...this.tree() }
      this.work = { ...this.tree(), ...stay }
      return `Saved working directory and index state ${text}`
    }
    if (!top) return refuse('No stash entries found.')
    if (action === 'drop') return `Dropped refs/stash@{0} (${hash(this.stashes.shift()!.message)})`
    if (action !== 'pop' && action !== 'apply') return refuse(`error: unknown stash subcommand: ${action}`)
    const lost = names(top.base, top.work).filter((f) => top.base[f] !== top.work[f] && (this.work[f] !== this.tree()[f] || this.index[f] !== this.tree()[f]))
    if (lost.length) return refuse(`error: Your local changes to the following files would be overwritten by merge:\n${lost.map((f) => `\t${f}`).join('\n')}\nThe stash entry is kept in case you need it again.`)
    const mixed = this.combine(top.base, this.tree(), top.work, 'Stashed changes', 'Updated upstream')
    for (const f of names(this.tree(), mixed.tree)) {
      if (mixed.conflicts.includes(f)) this.conflicts.add(f)
      if (mixed.tree[f] === undefined) delete this.work[f]
      else if (mixed.tree[f] !== this.tree()[f]) this.work[f] = mixed.tree[f]
      // File mới đã add trước khi cất thì lấy ra vẫn nằm trong vùng chuẩn bị.
      if (this.tree()[f] === undefined && top.index[f] !== undefined && mixed.tree[f] !== undefined) this.index[f] = mixed.tree[f]
    }
    if (mixed.conflicts.length) return refuse(`CONFLICT (content): Merge conflict in ${mixed.conflicts.join(', ')}\nThe stash entry is kept in case you need it again.`)
    if (action === 'pop') this.stashes.shift()
    return this.status(false)
  }

  /* ---------- GitHub ---------- */
  private push([, wanted]: string[], force: boolean, lease: boolean, set: boolean): string {
    const name = wanted ?? this.branch
    if (!name) return refuse('fatal: You are not currently on a branch.')
    const mine = this.branches[name]
    if (!mine) return refuse(`error: src refspec ${name} does not match any\nerror: failed to push some refs to 'github.com:ban/du-an.git'`, 'Chưa có commit nào trên nhánh này, hoặc gõ sai tên nhánh.')
    if (!wanted && !set && !this.upstream.has(name)) return refuse(`fatal: The current branch ${name} has no upstream branch.\nTo push the current branch and set the remote as upstream, use\n\n    git push --set-upstream origin ${name}`, 'Lần đầu đẩy một nhánh thì cần: git push -u origin tên-nhánh')
    const theirs = this.server[name]
    if (theirs && theirs !== mine && !this.reach(mine).has(theirs) && !force) {
      if (!lease || this.tracking[name] !== theirs) {
        const why = lease ? 'stale info' : this.tracking[name] === theirs ? 'non-fast-forward' : 'fetch first'
        return refuse(`To github.com:ban/du-an.git\n ! [rejected]        ${name} -> ${name} (${why})\nerror: failed to push some refs to 'github.com:ban/du-an.git'`, 'Trên GitHub có commit mà máy bạn chưa có. Lấy về và gộp trước, rồi hãy push.')
      }
    }
    if (set) this.upstream.add(name)
    const link = set ? `\nbranch '${name}' set up to track 'origin/${name}'.` : ''
    if (theirs === mine) {
      this.tracking[name] = mine
      return `Everything up-to-date${link}`
    }
    this.server[name] = this.tracking[name] = mine
    const forced = theirs && !this.reach(mine).has(theirs)
    return `To github.com:ban/du-an.git\n ${!theirs ? '* [new branch]     ' : forced ? `+ ${theirs}...${mine}` : `  ${theirs}..${mine}`} ${name} -> ${name}${forced ? ' (forced update)' : ''}${link}`
  }
  private fetch(): string {
    const lines = Object.entries(this.server).filter(([b, id]) => this.tracking[b] !== id).map(([b, id]) => ` ${this.tracking[b] ? `  ${this.tracking[b]}..${id}` : '* [new branch]     '} ${b} -> origin/${b}`)
    Object.assign(this.tracking, this.server)
    return lines.length ? `From github.com:ban/du-an\n${lines.join('\n')}` : ''
  }
  private pull(rest: string[], has: (...f: string[]) => boolean): string {
    const name = rest[1] ?? this.branch
    if (!name || (!rest[1] && !this.upstream.has(name))) return refuse('There is no tracking information for the current branch.\nPlease specify which branch you want to merge with.', 'Thử: git pull origin main')
    const news = this.fetch()
    const theirs = this.tracking[name]
    if (!theirs || !this.head) return refuse(`fatal: couldn't find remote ref ${name}`)
    const out = (text: string) => [news, text].filter(Boolean).join('\n')
    const rebase = has('--rebase', '-r') || (this.pullRebase === true && !has('--no-rebase'))
    const diverged = !this.reach(this.head).has(theirs) && !this.reach(theirs).has(this.head)
    if (diverged && !rebase && this.pullRebase === null && !has('--no-rebase', '--ff-only', '--no-ff', '--ff'))
      return refuse(out('hint: You have divergent branches and need to specify how to reconcile them.\nhint:   git config pull.rebase false  # merge\nhint:   git config pull.rebase true   # rebase\nhint:   git config pull.ff only       # fast-forward only\nfatal: Need to specify how to reconcile divergent branches.'), 'Hai bên đều có commit mới, Git hỏi bạn muốn gộp kiểu nào: git pull --no-rebase để merge, hoặc git pull --rebase để xếp thẳng hàng.')
    return out(rebase ? this.rebase(`origin/${name}`, () => false) : this.merge(`origin/${name}`, (...f) => f.includes('--ff-only') && has('--ff-only'), name))
  }

  /** Chỉ dùng khi dựng tình huống: đồng đội đẩy một commit lên main. */
  private teammate(line: string): Result {
    const [change = '', message = 'Commit của đồng đội'] = line.split('::').map((x) => x.trim())
    const [, ...args] = tokenize(change)
    const at = args.indexOf('>')
    const base = this.server.main!
    this.server.main = this.save(message, [base], { ...this.tree(base), [args[at + 1]!]: `${args.slice(0, at).join(' ')}\n` }).id
    return { out: '', ok: true }
  }
}

/* ---------- Tiện ích ---------- */
function splitAnd(line: string): string[] {
  return line.split(/&&(?=(?:[^"']*["'][^"']*["'])*[^"']*$)/).map((x) => x.trim())
}
function tokenize(line: string): string[] {
  const words: string[] = []
  const pattern = /\s+|(>>?)|((?:"(?:[^"\\]|\\.)*"|'[^']*'|\\.|[^\s"'>])+)/gy
  let end = 0
  for (const m of line.matchAll(pattern)) {
    end = m.index + m[0].length
    if (m[1]) words.push(m[1])
    else if (m[2]) words.push(m[2].replace(/"((?:[^"\\]|\\.)*)"|'([^']*)'|\\(.)/g, (_, a, b, c) => (a !== undefined ? a.replace(/\\(["\\$`])/g, '$1') : (b ?? c))))
  }
  if (end < line.length) refuse('bash: unexpected EOF while looking for matching quote', 'Thiếu một dấu nháy.')
  return words
}
/** Mã ngắn 7 ký tự trông như mã commit thật, cùng đầu vào thì ra cùng mã. */
function hash(text: string): string {
  let a = 0x811c9dc5
  let b = 0x1000193
  for (let i = 0; i < text.length; i++) {
    a = Math.imul(a ^ text.charCodeAt(i), 0x01000193)
    b = Math.imul(b ^ text.charCodeAt(i), 0x5bd1e995) ^ (b >>> 13)
  }
  return ((a >>> 0).toString(16).padStart(8, '0') + (b >>> 0).toString(16)).slice(0, 7)
}
function patch(from: Tree, to: Tree): string {
  return names(from, to)
    .filter((f) => from[f] !== to[f])
    .map((f) => {
      const lines = (t?: string) => (t ? t.replace(/\n$/, '').split('\n') : [])
      const a = lines(from[f])
      const b = lines(to[f])
      let s = 0
      while (s < a.length && s < b.length && a[s] === b[s]) s++
      let e = 0
      while (e < a.length - s && e < b.length - s && a[a.length - 1 - e] === b[b.length - 1 - e]) e++
      return [`diff --git a/${f} b/${f}`, from[f] === undefined ? '--- /dev/null' : `--- a/${f}`, to[f] === undefined ? '+++ /dev/null' : `+++ b/${f}`, ...a.slice(Math.max(0, s - 1), s).map((l) => ` ${l}`), ...a.slice(s, a.length - e).map((l) => `-${l}`), ...b.slice(s, b.length - e).map((l) => `+${l}`), ...a.slice(a.length - e, a.length - e + 1).map((l) => ` ${l}`)].join('\n')
    })
    .join('\n')
}
