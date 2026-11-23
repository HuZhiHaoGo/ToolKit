import { existsSync, mkdirSync } from 'node:fs'
import { spawnSync } from 'node:child_process'
import { join } from 'node:path'
import { fileURLToPath } from 'node:url'

if (process.platform !== 'win32') {
  throw new Error('The native tools currently require Windows.')
}

const compiler = ['Framework64', 'Framework']
  .map((framework) => join(process.env.SystemRoot, 'Microsoft.NET', framework, 'v4.0.30319', 'csc.exe'))
  .find((path) => existsSync(path))

if (!compiler) {
  throw new Error('The Windows .NET Framework C# compiler (csc.exe) was not found.')
}

const output = fileURLToPath(new URL('../out/native/', import.meta.url))
mkdirSync(output, { recursive: true })

for (const name of ['AutoClicker', 'SubnetScan']) {
  const source = fileURLToPath(new URL(`../native/${name}.cs`, import.meta.url))
  const { error, status } = spawnSync(compiler, [
    '/nologo', '/optimize+', '/target:exe', `/out:${join(output, `${name}.exe`)}`, source
  ], { stdio: 'inherit' })

  if (error) throw error
  if (status !== 0) process.exit(status ?? 1)
}
