export const dimensions: Record<string, Record<string, number>> = {
  长度: { mm: 1, cm: 10, m: 1000, in: 25.4, ft: 304.8 },
  面积: { 'mm²': 1, 'cm²': 100, 'm²': 1e6, 'in²': 645.16 },
  体积: { 'mm³': 1, 'cm³': 1000, L: 1e6, 'm³': 1e9 },
  质量: { g: 1, kg: 1000, t: 1e6, lb: 453.59237 },
  压力: { Pa: 1, kPa: 1000, MPa: 1e6, bar: 1e5, psi: 6894.757293168 }
}

export function weight(
  shape: string,
  length: number,
  width: number,
  thickness: number,
  density: number,
  count: number
) {
  if (![length, width, density, count].every((x) => Number.isFinite(x) && x > 0) || !Number.isSafeInteger(count))
    return null
  if (shape !== '圆棒' && !(Number.isFinite(thickness) && thickness > 0)) return null
  if (shape === '圆管' && 2 * thickness >= width) return null
  const area =
    shape === '圆棒'
      ? (Math.PI * width ** 2) / 4
      : shape === '圆管'
        ? Math.PI * thickness * (width - thickness)
        : width * thickness
  const mass = (area * length * count * density) / 1e6
  return Number.isFinite(mass) ? mass : null
}

export const lines = (s: string) =>
  s
    .split(/\r?\n/)
    .map((x) => x.trim())
    .filter(Boolean)

// Validate the input, then only change whitespace outside strings. This keeps
// SQL bigint IDs, decimal literals, escape sequences and key order intact.
export function formatJson(source: string, pretty: boolean) {
  JSON.parse(source)
  const tokens = source.match(/"(?:[^"\\]|\\.)*"|[^\s"{}[\],:]+|[{}[\],:]/g) ?? []
  if (!pretty) return tokens.join('')
  let depth = 0
  const newline = () => '\n' + '  '.repeat(depth)
  return tokens
    .map((token, i) => {
      if (token === '{' || token === '[') {
        if (tokens[i + 1] === '}' || tokens[i + 1] === ']') return token
        if (++depth > 128) throw Error('嵌套超过 128 层，请使用压缩或校验。')
        return token + newline()
      }
      if (token === '}' || token === ']') {
        if (tokens[i - 1] === '{' || tokens[i - 1] === '[') return token
        depth--
        return newline() + token
      }
      if (token === ',') return ',' + newline()
      return token === ':' ? ': ' : token
    })
    .join('')
}

function bom(source: string, label: string) {
  const items = new Map<string, { qty: number; spec: string }>()
  source.split(/\r?\n/).forEach((line, i) => {
    if (!line.trim()) return
    const [id, qty, spec = '', ...other] = line.split(line.includes('\t') ? '\t' : ',').map((x) => x.trim())
    if (!items.size && /^(物料编码|编码|料号)$/i.test(id) && qty === '数量') return
    if (!id || !qty || !/^\d+(\.\d+)?$/.test(qty) || !Number.isFinite(Number(qty)) || other.length)
      throw Error(label + '第 ' + (i + 1) + ' 行格式有误')
    if (items.has(id)) throw Error(label + '第 ' + (i + 1) + ' 行有重复编码 ' + id + '，请先核对。')
    items.set(id, { qty: Number(qty), spec })
  })
  if (!items.size) throw Error('请填写' + label)
  return items
}
export function compareBom(left: string, right: string) {
  const before = bom(left, '旧版'),
    after = bom(right, '新版')
  const result: string[][] = []
  for (const id of new Set([...before.keys(), ...after.keys()])) {
    const a = before.get(id),
      b = after.get(id)
    const change = !a
      ? '新增'
      : !b
        ? '删除'
        : [a.qty !== b.qty ? '数量' : '', a.spec !== b.spec ? '规格' : ''].filter(Boolean).join('、')
    if (change)
      result.push([id, String(a?.qty ?? '—'), String(b?.qty ?? '—'), a?.spec || '—', b?.spec || '—', change])
  }
  return result
}
export function sqlPreview(raw: string, insert: boolean, table: string, field: string, numeric: boolean) {
  const identifier = (name: string) => {
    if (!/^[\p{L}_][\p{L}\d_]{0,127}$/u.test(name))
      throw Error('表名和列名只允许字母、汉字、数字和下划线，不能以数字开头。')
    return '[' + name + ']'
  }
  const literal = (v: string) => {
    if (!numeric) return "N'" + v.replaceAll("'", "''") + "'"
    if (!/^-?\d+(\.\d+)?$/.test(v)) throw Error('数值列存在空值或非数字内容。')
    return v
  }
  const rows = lines(raw)
  if (!rows.length) throw Error('请先粘贴数据。')
  if (!insert)
    return (
      'WHERE ' + identifier(field.trim()) + ' IN (\n  ' + [...new Set(rows)].map(literal).join(',\n  ') + '\n)'
    )
  const data = raw
    .split(/\r?\n/)
    .filter((x) => x.trim())
    .map((line) => line.split('\t').map((x) => x.trim()))
  const headers = data.shift()!.map(identifier)
  if (!data.length || data.some((row) => row.length !== headers.length))
    throw Error('首行为列名，各行列数必须一致。')
  if (new Set(headers.map((h) => h.toLowerCase())).size !== headers.length) throw Error('列名重复。')
  const target = table.trim().split('.').map(identifier).join('.')
  const result: string[] = []
  for (let i = 0; i < data.length; i += 1000) {
    const values = data.slice(i, i + 1000).map((row) => '(' + row.map(literal).join(', ') + ')')
    result.push('INSERT INTO ' + target + ' (' + headers.join(', ') + ') VALUES\n' + values.join(',\n') + ';')
  }
  return result.join('\n\n')
}
export const dateKey = (d = new Date()) =>
  [d.getFullYear(), String(d.getMonth() + 1).padStart(2, '0'), String(d.getDate()).padStart(2, '0')].join('-')
export function monday(date: string) {
  const d = new Date(date + 'T12:00:00')
  d.setDate(d.getDate() - ((d.getDay() + 6) % 7))
  return dateKey(d)
}
