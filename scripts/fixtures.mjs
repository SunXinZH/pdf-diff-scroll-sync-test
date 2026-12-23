import { execFileSync } from 'node:child_process';
import { copyFileSync, lstatSync, mkdirSync, readdirSync, rmSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';

const root = fileURLToPath(new URL('../', import.meta.url));
const tests = join(root, 'tests');
const before = join(root, 'sources/before');
const after = join(root, 'sources/after');

function clean() {
  mkdirSync(tests, { recursive: true });
  if (!lstatSync(tests).isDirectory()) throw new Error('tests 必须是实际目录，不能是符号链接。');
  for (const name of readdirSync(tests)) {
    rmSync(join(tests, name), { recursive: true, force: true });
  }
}

function listPdfs(base, dir = '') {
  const paths = [];
  for (const entry of readdirSync(join(base, dir), { withFileTypes: true })) {
    const path = join(dir, entry.name);
    if (entry.isSymbolicLink()) throw new Error('源目录中不能使用符号链接 ' + path);
    if (entry.isDirectory()) paths.push(...listPdfs(base, path));
    if (entry.isFile() && /\.pdf$/i.test(entry.name)) paths.push(path);
  }
  return paths;
}

function pairedFiles() {
  const files = listPdfs(before);
  const remaining = new Set(listPdfs(after));
  const missing = files.filter(file => !remaining.delete(file));
  if (missing.length || remaining.size) {
    throw new Error([
      ...missing.map(file => '缺少 sources/after/' + file),
      ...Array.from(remaining, file => '缺少 sources/before/' + file),
    ].join('\n'));
  }
  if (!files.length) throw new Error('未找到 PDF 样本。');
  return files;
}

function copy(files, source) {
  for (const file of files) {
    const target = join(tests, file);
    mkdirSync(dirname(target), { recursive: true });
    copyFileSync(join(source, file), target);
  }
}

function git(...args) {
  return execFileSync('git', args, { cwd: root, encoding: 'utf8' });
}

function create() {
  const files = pairedFiles();
  if (git('rev-parse', '--show-prefix').trim()) throw new Error('请将项目放在独立的 Git 仓库根目录。');
  clean();
  copy(files, before);
  git('add', '-A', '-f', '--', 'tests');
  if (git('diff', '--cached', '--name-only', '--', 'tests')) {
    git('commit', '--only', '-m', 'test: refresh original PDF fixtures', '--', 'tests');
    console.log('已提交 tests/ 旧版基线。');
  } else {
    console.log('旧版基线未变化，跳过提交。');
  }
  copy(files, after);
  console.log(`已覆盖 ${files.length} 组新版 PDF，保留工作区差异。`);
}

const [action, target, ...extra] = process.argv.slice(2);
if (target !== 'test' || extra.length || !['create', 'clean'].includes(action)) {
  throw new Error('请使用 yarn create:test 或 yarn clean:test。');
}
if (action === 'create') {
  create();
} else {
  clean();
  console.log('已清空 tests/。');
}
