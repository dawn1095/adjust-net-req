/*
 * 节点关键词滤除
 *
 * 背景：Surge 模块不允许修改 [Proxy] / [Proxy Group] 段，而节点过滤只能靠
 * 策略组的 policy-regex-filter。因此本脚本读当前配置的 [Proxy Group] 段，
 * 为「含 policy-path / include-all-proxies / include-other-group」的组追加
 * 负向断言过滤，写回后重载配置；写回不可用（托管/企业配置、旧版本）时
 * 降级为通知，把可直接粘贴的正则和待改策略组名告诉用户。
 *
 * 参数（模块 #!arguments 传入，格式 k=v&k=v）：
 *   exclude 要滤除的关键词，正则片段，多个用 | 分隔
 *   groups  只处理这些策略组（英文逗号分隔），留空表示全部
 */

const DEFAULT_EXCLUDE = '推荐|剩余|到期|过期|官网|客服|订阅|流量|重置|套餐|群组|邀请|发布|网址|备用'
const OWN_FILTER = /^\^\(\?!\.\*\(.+\)\)\.\*\$/
const IMPORT_PARAM = /(?:^|,)\s*(?:policy-path|include-all-proxies|include-other-group)\s*=/

function parseArgs(raw) {
  const out = {}
  if (!raw) return out
  raw.split('&').forEach(function (pair) {
    const i = pair.indexOf('=')
    if (i > 0) out[pair.slice(0, i).trim()] = pair.slice(i + 1).trim()
  })
  return out
}

function isParam(part) {
  return part.indexOf('=') >= 0
}

// 负向断言：名字命中任一关键词即不保留
function buildFilter(keywords) {
  return '^(?!.*(' + keywords + ')).*$'
}

function splitLine(line) {
  const eq = line.indexOf('=')
  if (eq < 0) return null
  const name = line.slice(0, eq).trim()
  const parts = line.slice(eq + 1).split(',').map(function (s) { return s.trim() })
  if (!name || !parts.length || !parts[0]) return null
  // parts[0] 是组类型（select / url-test / smart ...），必须原样保留
  return { name: name, type: parts[0], params: parts.slice(1) }
}

function report(title, content) {
  console.log('[' + title + '] ' + content)
  $notification.post(title, '节点关键词滤除', content)
  $done()
}

function run() {
  const args = parseArgs($argument)
  const keywords = (args.exclude || DEFAULT_EXCLUDE).replace(/\s+/g, '')
  // groups 为 * 或留空表示处理全部可过滤的策略组
  const rawGroups = (args.groups || '').trim()
  const picked = rawGroups === '*' || rawGroups === ''
    ? []
    : rawGroups.split(',').map(function (s) { return s.trim() }).filter(Boolean)
  const filter = buildFilter(keywords)

  $httpAPI('GET', '/v1/profiles/section', { name: 'Proxy Group' }, function (res) {
    if (!res || typeof res.content !== 'string') {
      report('读取失败', '读不到 [Proxy Group] 段，请确认 Surge 版本支持该接口。可直接把下面的正则填进策略组的 policy-regex-filter：\n' + filter)
      return
    }

    const done = []
    const skipped = []
    let changed = false

    const output = res.content.split('\n').map(function (raw) {
      const line = raw.trim()
      if (!line || '#;/'.indexOf(line.charAt(0)) >= 0) return raw

      const parsed = splitLine(line)
      if (!parsed) return raw
      if (picked.length && picked.indexOf(parsed.name) < 0) return raw

      const hasImported = IMPORT_PARAM.test(line)
      const hasExplicit = parsed.params.some(function (p) { return !isParam(p) })
      if (!hasImported) {
        if (hasExplicit) skipped.push(parsed.name + '：显式成员，正则不生效')
        return raw
      }

      const idx = parsed.params.findIndex(function (p) { return /^policy-regex-filter\s*=/.test(p) })
      const existing = idx >= 0 ? parsed.params[idx].replace(/^policy-regex-filter\s*=\s*/, '') : ''
      if (existing && !OWN_FILTER.test(existing)) {
        skipped.push(parsed.name + '：已有自定义 policy-regex-filter')
        return raw
      }
      if (existing === filter) return raw

      const next = parsed.params.slice()
      if (idx >= 0) next[idx] = 'policy-regex-filter=' + filter
      else next.push('policy-regex-filter=' + filter)

      changed = true
      done.push(parsed.name)
      return parsed.name + ' = ' + [parsed.type].concat(next).join(', ')
    })

    const tail = skipped.length ? '\n\n跳过：\n' + skipped.join('\n') : ''

    if (!changed) {
      report('无需改动', '已匹配 ' + done.length + ' 个策略组，关键词：' + keywords + tail)
      return
    }

    $httpAPI('POST', '/v1/profiles/section', {
      name: 'Proxy Group',
      content: output.join('\n'),
      revision: res.revision
    }, function (writeRes) {
      if (!writeRes || writeRes.error) {
        report('需手动填写', '配置段不可写（托管或企业配置需先创建本地副本）。把下面正则填进这些策略组的 policy-regex-filter：\n' + filter + '\n\n' + done.join('\n') + tail)
        return
      }
      $httpAPI('POST', '/v1/profiles/reload', {}, function () {
        report('已滤除', '更新 ' + done.length + ' 个策略组，关键词：' + keywords + tail)
      })
    })
  })
}

run()
