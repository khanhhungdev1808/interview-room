import { execFileSync, spawnSync } from 'node:child_process'
import { createHash } from 'node:crypto'
import { existsSync, mkdirSync, mkdtempSync, readdirSync, readFileSync, rmSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import type { GitSim, Tree } from '@/git/sim'

/** Mã commit trong dấu conflict thì hai bên khác nhau. */
const plain = (text: string) => text.replace(/^(>{7} (?:parent of )?)[0-9a-f]{7}\b/gm, '$1mã')
const blob = (raw: string, text = plain(raw)) => createHash('sha1').update(`blob ${Buffer.byteLength(text)}\0${text}`).digest('hex')
const treeKey = (t: Tree) => Object.keys(t).sort().map((f) => `${f}:${blob(t[f]!)}`).join(',')
const sorted = (o: Record<string, unknown>) => Object.fromEntries(Object.entries(o).sort(([a], [b]) => (a < b ? -1 : 1)))
const short = (text: string) => createHash('sha1').update(text).digest('hex').slice(0, 10)

/** Chạy cùng dòng lệnh trên Git thật trong một thư mục tạm, có kho "origin" riêng. */
export class RealGit {
  root = mkdtempSync(join(tmpdir(), 'git-'))
  dir = join(this.root, 'may')
  private time = 1_700_000_000
  constructor() {
    mkdirSync(this.dir)
    execFileSync('git', ['init', '-q', '--bare', '-b', 'main', join(this.root, 'origin')])
    this.run('git init -q -b main && git config user.name a && git config user.email a@a && git config core.editor true && git config advice.detachedHead false && git remote add origin ../origin')
  }
  run(line: string) {
    const date = `${++this.time} +0000`
    const env = { ...process.env, GIT_AUTHOR_DATE: date, GIT_COMMITTER_DATE: date, GIT_CONFIG_GLOBAL: '/dev/null', GIT_CONFIG_NOSYSTEM: '1', LC_ALL: 'C.UTF-8' }
    if (line.startsWith('@team ')) {
      const [change, message] = line.slice(6).split('::').map((x) => x.trim())
      line = `rm -rf ../ban && git clone -q ../origin ../ban && cd ../ban && git config user.name b && git config user.email b@b && ${change} && git add . && git commit -qm "${message}" && git push -q`
    }
    const r = spawnSync('bash', ['-c', line], { cwd: this.dir, env, encoding: 'utf8' })
    return { ok: r.status === 0, out: r.stdout + r.stderr }
  }
  private git = (...args: string[]) => execFileSync('git', args, { cwd: this.dir, encoding: 'utf8', stdio: ['ignore', 'pipe', 'ignore'] }).trim()
  state() {
    const listing = (args: string[], at: number) => this.git(...args).split('\n').filter(Boolean).map((l) => l.split(/\s+/)).map((p) => `${p[3]}:${p[at]}`).sort().join(',')
    const keys = new Map<string, string>()
    const log = this.git('log', '--all', '--reflog', 'HEAD', '--topo-order', '--reverse', '--format=%H|%P|%T|%s').split('\n')
    for (const l of log) {
      const [h, p, t, ...s] = l.split('|')
      keys.set(h!, short([s.join('|').replace(/ of \S+/, ''), listing(['ls-tree', '-r', t!], 2), ...(p ? p.split(' ').map((x) => keys.get(x)) : [])].join(';')))
    }
    const refs = Object.fromEntries(this.git('for-each-ref', '--format=%(refname:short) %(objectname)', 'refs/heads', 'refs/remotes').split('\n').filter(Boolean).map((l) => l.split(' ')).filter(([n]) => n !== 'origin').map(([n, h]) => [n, keys.get(h!)]))
    const unmerged = [...new Set(this.git('ls-files', '-u').split('\n').filter(Boolean).map((l) => l.split('\t')[1]!))]
    const staged = this.git('ls-files', '-s').split('\n').filter(Boolean).map((l) => l.split(/\s+/)).filter((p) => p[2] === '0').map((p) => `${p[3]}:${p[1]}`).sort().join(',')
    const work = Object.fromEntries(readdirSync(this.dir).filter((f) => f !== '.git').map((f) => [f, readFileSync(join(this.dir, f), 'utf8')]))
    const branch = (() => { try { return this.git('symbolic-ref', '--short', 'HEAD') } catch { return null } })()
    return { branch, head: keys.get(this.git('rev-parse', 'HEAD')), refs: sorted(refs), staged, unmerged: unmerged.sort().join(), work: treeKey(work) }
  }
  close = () => existsSync(this.root) && rmSync(this.root, { recursive: true, force: true })
}

export function simState(sim: GitSim) {
  const keys = new Map<string, string>()
  for (const c of [...sim.commits.values()].sort((a, b) => a.n - b.n)) keys.set(c.id, short([c.message.replace(/ of \S+/, ''), treeKey(c.tree), ...c.parents.map((p) => keys.get(p))].join(';')))
  const refs = Object.fromEntries([...Object.entries(sim.branches), ...Object.entries(sim.tracking).map(([b, id]) => [`origin/${b}`, id] as const)].map(([n, id]) => [n, keys.get(id)]))
  const staged = Object.fromEntries(Object.entries(sim.index).filter(([f]) => !sim.conflicts.has(f)))
  return { branch: sim.branch, head: keys.get(sim.head!), refs: sorted(refs), staged: treeKey(staged), unmerged: [...sim.conflicts].sort().join(), work: treeKey(sim.work) }
}
