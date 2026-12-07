import { remark } from 'remark'
import remarkGfm from 'remark-gfm'
import remarkRehype from 'remark-rehype'
import rehypeRaw from 'rehype-raw'
import rehypeSlug from 'rehype-slug'
import rehypeHighlight from 'rehype-highlight'
import rehypeStringify from 'rehype-stringify'
import { visit } from 'unist-util-visit'

export type TocItem = { id: string; text: string; depth: number }

type HastElement = {
  type: 'element'
  tagName: string
  properties?: Record<string, unknown>
  children?: HastNode[]
}
type HastRoot = { type: 'root'; children: HastNode[] }
type HastNode = HastElement | { type: string; value?: string; children?: HastNode[] }

function textOf(node: HastNode): string {
  if (node.type === 'text' || node.type === 'raw') return node.value ?? ''
  if ('children' in node && node.children) return node.children.map(textOf).join('')
  return ''
}

/** Collects h2/h3 headings (post rehype-slug) for the sticky table of contents. */
function tocPlugin(toc: TocItem[]) {
  return () => (tree: HastRoot) => {
    visit(tree, 'element', (node: HastElement) => {
      const m = /^h([23])$/.exec(node.tagName)
      if (!m) return
      const id = String(node.properties?.id ?? '')
      if (!id) return
      toc.push({ id, text: textOf(node), depth: Number(m[1]) })
    })
  }
}

function makeProcessor(toc: TocItem[]) {
  return remark()
    .use(remarkGfm)
    .use(remarkRehype, { allowDangerousHtml: true })
    .use(rehypeRaw)
    .use(rehypeSlug)
    .use(tocPlugin(toc))
    .use(rehypeHighlight, { detect: true, ignoreMissing: true })
    .use(rehypeStringify, { allowDangerousHtml: true })
}

export async function renderMarkdown(md: string): Promise<{ html: string; toc: TocItem[] }> {
  const toc: TocItem[] = []
  const file = await makeProcessor(toc).process(md)
  return { html: String(file), toc }
}

/** Highlight a raw code string (used for snippets from code.json). */
export async function highlightCode(code: string, lang = 'javascript'): Promise<string> {
  const fence = '```'
  const file = await makeProcessor([]).process(`${fence}${lang}\n${code.replace(/```/g, '``‍`')}\n${fence}`)
  return String(file)
}
