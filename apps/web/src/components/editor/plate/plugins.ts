import { AIChatPlugin, AIPlugin } from '@platejs/ai/react';
import {
  BlockquoteRules,
  BoldRules,
  CodeRules,
  HeadingRules,
  HorizontalRuleRules,
  ItalicRules,
  StrikethroughRules,
} from '@platejs/basic-nodes';
import {
  BasicBlocksPlugin,
  BasicMarksPlugin,
  BlockquotePlugin,
  BoldPlugin,
  CodePlugin,
  H1Plugin,
  H2Plugin,
  H3Plugin,
  H4Plugin,
  H5Plugin,
  H6Plugin,
  HighlightPlugin,
  HorizontalRulePlugin,
  ItalicPlugin,
  StrikethroughPlugin,
  SubscriptPlugin,
  SuperscriptPlugin,
  UnderlinePlugin,
} from '@platejs/basic-nodes/react';
import { CaptionPlugin } from '@platejs/caption/react';
import { CodeBlockRules } from '@platejs/code-block';
import { CodeBlockPlugin, CodeLinePlugin, CodeSyntaxPlugin } from '@platejs/code-block/react';
import { CODE_DRAWING_KEY, CODE_DRAWING_TYPE, VIEW_MODE } from '@platejs/code-drawing';
import { CodeDrawingPlugin } from '@platejs/code-drawing/react';
import { ColumnItemPlugin, ColumnPlugin } from '@platejs/layout/react';
import { LinkPlugin } from '@platejs/link/react';
import { BulletedListRules, OrderedListRules, TaskListRules } from '@platejs/list';
import { ListPlugin } from '@platejs/list/react';
import { MarkdownPlugin, remarkMdx, type MdRules } from '@platejs/markdown';
import { MathRules } from '@platejs/math';
import { EquationPlugin, InlineEquationPlugin } from '@platejs/math/react';
import { AudioPlugin, ImagePlugin, MediaEmbedPlugin, VideoPlugin } from '@platejs/media/react';
import { SlashInputPlugin, SlashPlugin } from '@platejs/slash-command/react';
import {
  TableCellHeaderPlugin,
  TableCellPlugin,
  TablePlugin,
  TableRowPlugin,
} from '@platejs/table/react';
import remarkGfm from 'remark-gfm';
import remarkMath from 'remark-math';
import {
  AudioElement,
  BlockquoteElement,
  CodeBlockElement,
  CodeDrawingElement,
  CodeLeaf,
  CodeLineElement,
  ColumnElement,
  ColumnGroupElement,
  EquationElement,
  HeadingElement,
  HighlightLeaf,
  HorizontalRuleElement,
  ImageElement,
  InlineEquationElement,
  LinkElement,
  ListBelowNodes,
  MediaEmbedElement,
  ParagraphElement,
  SlashInputElement,
  TableCellElement,
  TableElement,
  TableRowElement,
  VideoElement,
} from './components';

const MERMAID_MARKDOWN_RULES: MdRules = {
  // Round-trip Mermaid code drawings cleanly as standard ```mermaid fenced blocks.
  [CODE_DRAWING_KEY]: {
    serialize: (node: { data?: { code?: string; drawingType?: string } }) => ({
      type: 'code',
      lang: (node.data?.drawingType ?? 'mermaid').toLowerCase(),
      value: node.data?.code ?? '',
    }),
  },
  code_block: {
    deserialize: (mdastNode, _deco, options) => {
      const lang = (mdastNode.lang ?? '').trim().toLowerCase();
      if (lang === 'mermaid') {
        return {
          type: CODE_DRAWING_KEY,
          data: {
            drawingType: CODE_DRAWING_TYPE.Mermaid,
            drawingMode: VIEW_MODE.Both,
            code: mdastNode.value ?? '',
          },
          children: [{ text: '' }],
        } as never;
      }
      const lines = (mdastNode.value ?? '').split('\n');
      return {
        type: options.editor?.getType('code_block') ?? 'code_block',
        lang: mdastNode.lang ?? '',
        children: lines.map((line) => ({
          type: options.editor?.getType('code_line') ?? 'code_line',
          children: [{ text: line }],
        })),
      };
    },
  },
};

/**
 * Full Plate v53 Markdown++ plugin configuration covering:
 * - Standard Markdown & GFM (headings, marks, blockquotes, links, HR, code blocks)
 * - Lists & Checkboxes (with native v53 markdown typing input rules)
 * - Tables
 * - Multi-column layouts
 * - KaTeX formulas (inline `$` and block `$$`)
 * - Mermaid diagrams (`code_drawing`, round-tripped via fenced ```mermaid blocks)
 * - Image, Audio, Video, and Media embeds (+ captions)
 * - `/` Slash-command powerbox menu
 * - AIPlugin / AIChatPlugin (ready to wire Claude or Gemini API)
 */
export function createMarkdownPlusPlusPlugins() {
  return [
    BasicBlocksPlugin.configure({
      inputRules: [
        HeadingRules.markdown(),
        BlockquoteRules.markdown(),
        HorizontalRuleRules.markdown(),
      ],
    }),
    H1Plugin.withComponent((props) => HeadingElement({ ...props, level: 1 })),
    H2Plugin.withComponent((props) => HeadingElement({ ...props, level: 2 })),
    H3Plugin.withComponent((props) => HeadingElement({ ...props, level: 3 })),
    H4Plugin.withComponent((props) => HeadingElement({ ...props, level: 4 })),
    H5Plugin.withComponent((props) => HeadingElement({ ...props, level: 5 })),
    H6Plugin.withComponent((props) => HeadingElement({ ...props, level: 6 })),
    BlockquotePlugin.withComponent(BlockquoteElement),
    HorizontalRulePlugin.withComponent(HorizontalRuleElement),

    BasicMarksPlugin.configure({
      inputRules: [
        BoldRules.markdown(),
        ItalicRules.markdown(),
        StrikethroughRules.markdown(),
        CodeRules.markdown(),
      ],
    }),
    BoldPlugin,
    ItalicPlugin,
    UnderlinePlugin,
    StrikethroughPlugin,
    CodePlugin.withComponent(CodeLeaf),
    HighlightPlugin.withComponent(HighlightLeaf),
    SubscriptPlugin,
    SuperscriptPlugin,

    ListPlugin.configure({
      render: {
        belowNodes: ListBelowNodes,
      },
      inputRules: [
        BulletedListRules.markdown(),
        OrderedListRules.markdown(),
        TaskListRules.markdown(),
      ],
    }),

    LinkPlugin.withComponent(LinkElement),

    CodeBlockPlugin.configure({
      inputRules: [CodeBlockRules.markdown({ on: 'match' })],
    }).withComponent(CodeBlockElement),
    CodeLinePlugin.withComponent(CodeLineElement),
    CodeSyntaxPlugin,

    CodeDrawingPlugin.withComponent(CodeDrawingElement),

    EquationPlugin.configure({
      inputRules: [MathRules.markdown({ on: 'match', variant: '$$' })],
    }).withComponent(EquationElement),
    InlineEquationPlugin.configure({
      inputRules: [MathRules.markdown({ variant: '$' })],
    }).withComponent(InlineEquationElement),

    TablePlugin.withComponent(TableElement),
    TableRowPlugin.withComponent(TableRowElement),
    TableCellPlugin.withComponent(TableCellElement),
    TableCellHeaderPlugin.withComponent((props) => TableCellElement({ ...props, isHeader: true })),

    ColumnPlugin.withComponent(ColumnGroupElement),
    ColumnItemPlugin.withComponent(ColumnElement),

    ImagePlugin.withComponent(ImageElement),
    AudioPlugin.withComponent(AudioElement),
    VideoPlugin.withComponent(VideoElement),
    MediaEmbedPlugin.withComponent(MediaEmbedElement),
    CaptionPlugin.configure({
      options: {
        query: {
          allow: [ImagePlugin.key, VideoPlugin.key, AudioPlugin.key, MediaEmbedPlugin.key],
        },
      },
    }),

    SlashPlugin,
    SlashInputPlugin.withComponent(SlashInputElement),

    AIPlugin,
    AIChatPlugin,

    MarkdownPlugin.configure({
      options: {
        remarkPlugins: [remarkGfm, remarkMath, remarkMdx],
        rules: MERMAID_MARKDOWN_RULES,
      },
    }),
  ];
}

export const DEFAULT_NODE_COMPONENTS = {
  p: ParagraphElement,
};
