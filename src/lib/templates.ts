import type { CanvasLayer, TextTemplate } from '../types/editor';
import { EXTRA_TEXT_TEMPLATES } from './extraTemplates';
import { SHOWCASE_TEXT_TEMPLATES } from './showcaseTemplates';
import { EDITORIAL_PACK_TEMPLATES } from './editorialPackTemplates';
import { cloneGradientFill } from './gradientUtils';

export const TEXT_TEMPLATES: TextTemplate[] = [
  ...SHOWCASE_TEXT_TEMPLATES,
  ...EDITORIAL_PACK_TEMPLATES,
  // -------------------------------------------------------------------------
  // Editorial & Poster
  // -------------------------------------------------------------------------
  {
    id: 'ed-magazine-cover',
    name: 'Editorial Magazine Cover',
    category: 'Editorial & Poster',
    description: 'Dramatic serif headline paired with a monospace kicker and sleek subtitle.',
    previewBg: '#16181F',
    previewAccent: '#F4F3EF',
    fonts: ['Playfair Display', 'JetBrains Mono', 'DM Sans'],
    layers: [
      {
        type: 'text',
        name: 'Issue Kicker',
        nx: 0.08,
        ny: 0.08,
        nw: 0.84,
        nh: 0.04,
        text: 'ISSUE 04 · ARCHITECTURE & SPACE',
        fontFamily: 'JetBrains Mono',
        baseFontSize: 22,
        fontWeight: 500,
        textAlign: 'left',
        letterSpacing: 3,
        lineHeight: 1.2,
        fill: '#D6CFC4',
      },
      {
        type: 'line',
        name: 'Top Divider',
        nx: 0.08,
        ny: 0.135,
        nw: 0.84,
        nh: 0.004,
        fill: '#D6CFC4',
        opacity: 0.45,
      },
      {
        type: 'text',
        name: 'Main Headline',
        nx: 0.08,
        ny: 0.18,
        nw: 0.84,
        nh: 0.28,
        text: 'New Forms of\nQuiet Space',
        fontFamily: 'Playfair Display',
        baseFontSize: 108,
        fontWeight: 600,
        textAlign: 'left',
        lineHeight: 1.02,
        letterSpacing: -1,
        fill: '#F4F3EF',
      },
      {
        type: 'text',
        name: 'Editorial Subheading',
        nx: 0.08,
        ny: 0.8,
        nw: 0.62,
        nh: 0.12,
        text: 'Exploring natural light, exposed concrete textures, and modern simplicity.',
        fontFamily: 'DM Sans',
        baseFontSize: 30,
        fontWeight: 400,
        textAlign: 'left',
        lineHeight: 1.45,
        fill: '#E5E2DC',
      },
    ],
  },
  {
    id: 'ed-brutalist-poster',
    name: 'Bold Type Poster',
    category: 'Editorial & Poster',
    description: 'High-contrast display poster layout with a sharp accent bar.',
    previewBg: '#0E1015',
    previewAccent: '#3B82F6',
    fonts: ['Bebas Neue', 'Space Grotesk', 'JetBrains Mono'],
    layers: [
      {
        type: 'text',
        name: 'Poster Title',
        nx: 0.07,
        ny: 0.1,
        nw: 0.86,
        nh: 0.44,
        text: 'CREATIVE\nSTUDIO\n2026',
        fontFamily: 'Bebas Neue',
        baseFontSize: 162,
        fontWeight: 400,
        textAlign: 'left',
        lineHeight: 0.88,
        letterSpacing: 2,
        fill: '#F4F3EF',
      },
      {
        type: 'rect',
        name: 'Accent Block',
        nx: 0.07,
        ny: 0.64,
        nw: 0.18,
        nh: 0.015,
        fill: '#3B82F6',
        cornerRadius: 2,
      },
      {
        type: 'text',
        name: 'Poster Description',
        nx: 0.07,
        ny: 0.69,
        nw: 0.68,
        nh: 0.12,
        text: 'Visual experiments, editorial layouts, and expressive typography without limits.',
        fontFamily: 'Space Grotesk',
        baseFontSize: 34,
        fontWeight: 500,
        textAlign: 'left',
        lineHeight: 1.35,
        fill: '#D6DAE3',
      },
      {
        type: 'text',
        name: 'Footer Note',
        nx: 0.07,
        ny: 0.88,
        nw: 0.86,
        nh: 0.05,
        text: 'NEW YORK — LONDON — TOKYO',
        fontFamily: 'JetBrains Mono',
        baseFontSize: 22,
        fontWeight: 500,
        textAlign: 'left',
        letterSpacing: 2,
        fill: '#9BA3B4',
      },
    ],
  },
  {
    id: 'ed-gallery-feature',
    name: 'Gallery Monograph',
    category: 'Editorial & Poster',
    description: 'Soft Fraunces italic pairing made for portraits and exhibitions.',
    previewBg: '#1D1A18',
    previewAccent: '#EAE2D6',
    fonts: ['Fraunces', 'DM Sans'],
    layers: [
      {
        type: 'text',
        name: 'Collection Label',
        nx: 0.1,
        ny: 0.11,
        nw: 0.8,
        nh: 0.05,
        text: 'Rainy Season Collection',
        fontFamily: 'DM Sans',
        baseFontSize: 24,
        fontWeight: 500,
        textAlign: 'center',
        letterSpacing: 4,
        textTransform: 'uppercase',
        fill: '#D6CBB9',
      },
      {
        type: 'text',
        name: 'Monograph Title',
        nx: 0.08,
        ny: 0.35,
        nw: 0.84,
        nh: 0.25,
        text: 'Stillness &\nLight',
        fontFamily: 'Fraunces',
        baseFontSize: 120,
        fontWeight: 400,
        fontStyle: 'italic',
        textAlign: 'center',
        lineHeight: 0.98,
        fill: '#F7F3EC',
      },
      {
        type: 'text',
        name: 'Curator Credit',
        nx: 0.15,
        ny: 0.84,
        nw: 0.7,
        nh: 0.06,
        text: 'Documentary photography curated by Rupa Gallery',
        fontFamily: 'DM Sans',
        baseFontSize: 24,
        fontWeight: 400,
        textAlign: 'center',
        fill: '#E5DEC9',
      },
    ],
  },

  // -------------------------------------------------------------------------
  // Promosi Bisnis & Katalog
  // -------------------------------------------------------------------------
  {
    id: 'biz-product-launch',
    name: 'Minimal Product Launch',
    category: 'Promosi Bisnis & Katalog',
    description: 'Ideal for skincare, coffee, or fashion catalogs with clear pricing.',
    previewBg: '#1C1B19',
    previewAccent: '#F59E0B',
    fonts: ['Plus Jakarta Sans', 'Bodoni Moda', 'JetBrains Mono'],
    layers: [
      {
        type: 'text',
        name: 'Product Label',
        nx: 0.08,
        ny: 0.09,
        nw: 0.4,
        nh: 0.05,
        text: 'NEW ARRIVAL',
        fontFamily: 'JetBrains Mono',
        baseFontSize: 22,
        fontWeight: 600,
        textAlign: 'left',
        letterSpacing: 2,
        fill: '#F59E0B',
      },
      {
        type: 'text',
        name: 'Product Name',
        nx: 0.08,
        ny: 0.16,
        nw: 0.84,
        nh: 0.18,
        text: 'Botanical\nNight Serum',
        fontFamily: 'Bodoni Moda',
        baseFontSize: 88,
        fontWeight: 600,
        textAlign: 'left',
        lineHeight: 1.05,
        fill: '#FFFFFF',
      },
      {
        type: 'rect',
        name: 'Price Panel',
        nx: 0.08,
        ny: 0.77,
        nw: 0.84,
        nh: 0.14,
        fill: '#111318',
        opacity: 0.82,
        cornerRadius: 16,
      },
      {
        type: 'text',
        name: 'Price Summary',
        nx: 0.12,
        ny: 0.8,
        nw: 0.48,
        nh: 0.08,
        text: '$48.00',
        fontFamily: 'Plus Jakarta Sans',
        baseFontSize: 48,
        fontWeight: 700,
        textAlign: 'left',
        fill: '#FFFFFF',
      },
      {
        type: 'text',
        name: 'Catalog CTA',
        nx: 0.6,
        ny: 0.815,
        nw: 0.28,
        nh: 0.06,
        text: 'SHOP NOW →',
        fontFamily: 'JetBrains Mono',
        baseFontSize: 20,
        fontWeight: 600,
        textAlign: 'right',
        fill: '#F59E0B',
      },
    ],
  },
  {
    id: 'biz-flash-sale',
    name: 'Modern Discount Promo',
    category: 'Promosi Bisnis & Katalog',
    description: 'Dominant discount numbers built to stand out in social feeds.',
    previewBg: '#121826',
    previewAccent: '#3B82F6',
    fonts: ['Bricolage Grotesque', 'DM Sans', 'JetBrains Mono'],
    layers: [
      {
        type: 'rect',
        name: 'Promo Ribbon',
        nx: 0.08,
        ny: 0.12,
        nw: 0.34,
        nh: 0.065,
        fill: '#3B82F6',
        cornerRadius: 8,
      },
      {
        type: 'text',
        name: 'Ribbon Text',
        nx: 0.08,
        ny: 0.132,
        nw: 0.34,
        nh: 0.045,
        text: 'WEEKEND SPECIAL',
        fontFamily: 'JetBrains Mono',
        baseFontSize: 20,
        fontWeight: 600,
        textAlign: 'center',
        fill: '#FFFFFF',
      },
      {
        type: 'text',
        name: 'Discount Figure',
        nx: 0.08,
        ny: 0.26,
        nw: 0.84,
        nh: 0.26,
        text: 'Save\n40%',
        fontFamily: 'Bricolage Grotesque',
        baseFontSize: 138,
        fontWeight: 800,
        textAlign: 'left',
        lineHeight: 0.94,
        letterSpacing: -3,
        fill: '#FFFFFF',
      },
      {
        type: 'text',
        name: 'Promo Terms',
        nx: 0.08,
        ny: 0.62,
        nw: 0.72,
        nh: 0.12,
        text: 'On the entire limited-edition drop through Sunday at 11:59 PM.',
        fontFamily: 'DM Sans',
        baseFontSize: 32,
        fontWeight: 400,
        textAlign: 'left',
        lineHeight: 1.4,
        fill: '#CBD5E1',
      },
      {
        type: 'text',
        name: 'Coupon Code',
        nx: 0.08,
        ny: 0.82,
        nw: 0.84,
        nh: 0.07,
        text: 'Code: RUPA40  ·  Valid online',
        fontFamily: 'JetBrains Mono',
        baseFontSize: 26,
        fontWeight: 500,
        textAlign: 'left',
        fill: '#93C5FD',
      },
    ],
  },
  {
    id: 'biz-menu-highlight',
    name: 'Menu & Price Highlight',
    category: 'Promosi Bisnis & Katalog',
    description: 'Clean layout for cafes, restaurants, and artisan food brands.',
    previewBg: '#1F1B17',
    previewAccent: '#E7C28D',
    fonts: ['Instrument Serif', 'DM Sans'],
    layers: [
      {
        type: 'text',
        name: 'Menu Item',
        nx: 0.08,
        ny: 0.64,
        nw: 0.64,
        nh: 0.16,
        text: 'Signature\nGayo Pour-Over',
        fontFamily: 'Instrument Serif',
        baseFontSize: 82,
        fontWeight: 400,
        textAlign: 'left',
        lineHeight: 0.98,
        fill: '#F7F3EC',
      },
      {
        type: 'text',
        name: 'Tasting Notes',
        nx: 0.08,
        ny: 0.83,
        nw: 0.62,
        nh: 0.08,
        text: 'Notes: Dark chocolate, orange zest, and warm caramel.',
        fontFamily: 'DM Sans',
        baseFontSize: 26,
        fontWeight: 400,
        textAlign: 'left',
        lineHeight: 1.35,
        fill: '#DFD7C8',
      },
      {
        type: 'text',
        name: 'Item Price',
        nx: 0.72,
        ny: 0.72,
        nw: 0.2,
        nh: 0.08,
        text: '$8',
        fontFamily: 'Instrument Serif',
        baseFontSize: 88,
        fontWeight: 400,
        textAlign: 'right',
        fill: '#E7C28D',
      },
    ],
  },

  // -------------------------------------------------------------------------
  // Quote & Storytelling
  // -------------------------------------------------------------------------
  {
    id: 'qt-editorial-serif',
    name: 'Warm Editorial Quote',
    category: 'Quote & Storytelling',
    description: 'Large centered serif quote with airy spacing and clean attribution.',
    previewBg: '#F4F3EF',
    previewAccent: '#181B22',
    suggestedCanvasBg: '#F4F3EF',
    fonts: ['Lora', 'JetBrains Mono'],
    layers: [
      {
        type: 'text',
        name: 'Quote Mark',
        nx: 0.08,
        ny: 0.14,
        nw: 0.84,
        nh: 0.1,
        text: '“',
        fontFamily: 'Lora',
        baseFontSize: 132,
        fontWeight: 700,
        textAlign: 'center',
        fill: '#3B82F6',
      },
      {
        type: 'text',
        name: 'Quote Body',
        nx: 0.1,
        ny: 0.29,
        nw: 0.8,
        nh: 0.36,
        text: 'Good design does not shout the loudest. It gives the story room to breathe.',
        fontFamily: 'Lora',
        baseFontSize: 56,
        fontWeight: 500,
        fontStyle: 'italic',
        textAlign: 'center',
        lineHeight: 1.38,
        fill: '#181B22',
      },
      {
        type: 'line',
        name: 'Attribution Line',
        nx: 0.42,
        ny: 0.72,
        nw: 0.16,
        nh: 0.004,
        fill: '#181B22',
        opacity: 0.35,
      },
      {
        type: 'text',
        name: 'Author Name',
        nx: 0.15,
        ny: 0.76,
        nw: 0.7,
        nh: 0.06,
        text: 'STUDIO NOTES · @RUPASTUDIO',
        fontFamily: 'JetBrains Mono',
        baseFontSize: 22,
        fontWeight: 500,
        textAlign: 'center',
        letterSpacing: 2,
        fill: '#4B5563',
      },
    ],
  },
  {
    id: 'qt-handwritten-journal',
    name: 'Handwritten Journal Note',
    category: 'Quote & Storytelling',
    description: 'Personal journal-style card featuring natural Caveat script.',
    previewBg: '#19222C',
    previewAccent: '#93C5FD',
    fonts: ['Caveat', 'DM Sans'],
    layers: [
      {
        type: 'text',
        name: 'Journal Title',
        nx: 0.1,
        ny: 0.22,
        nw: 0.8,
        nh: 0.38,
        text: 'Small things done consistently always grow the furthest.',
        fontFamily: 'Caveat',
        baseFontSize: 94,
        fontWeight: 600,
        textAlign: 'center',
        lineHeight: 1.08,
        fill: '#F8FAFC',
      },
      {
        type: 'text',
        name: 'Note Date',
        nx: 0.18,
        ny: 0.7,
        nw: 0.64,
        nh: 0.06,
        text: 'Friday Reflection · December 2026',
        fontFamily: 'DM Sans',
        baseFontSize: 26,
        fontWeight: 500,
        textAlign: 'center',
        fill: '#93C5FD',
      },
    ],
  },
  {
    id: 'qt-bold-statement',
    name: 'Bold Contrast Statement',
    category: 'Quote & Storytelling',
    description: 'Fearless statement card built for opinions and social threads.',
    previewBg: '#111318',
    previewAccent: '#10B981',
    fonts: ['Syne', 'Plus Jakarta Sans'],
    layers: [
      {
        type: 'text',
        name: 'Statement Text',
        nx: 0.08,
        ny: 0.25,
        nw: 0.84,
        nh: 0.38,
        text: 'Shipped today beats perfected someday.',
        fontFamily: 'Syne',
        baseFontSize: 66,
        fontWeight: 700,
        textAlign: 'left',
        lineHeight: 1.16,
        letterSpacing: -1,
        fill: '#F4F3EF',
      },
      {
        type: 'rect',
        name: 'Accent Bar',
        nx: 0.08,
        ny: 0.69,
        nw: 0.12,
        nh: 0.012,
        fill: '#10B981',
        cornerRadius: 2,
      },
      {
        type: 'text',
        name: 'Author',
        nx: 0.08,
        ny: 0.73,
        nw: 0.6,
        nh: 0.06,
        text: 'Creative Work Principles',
        fontFamily: 'Plus Jakarta Sans',
        baseFontSize: 28,
        fontWeight: 500,
        textAlign: 'left',
        fill: '#9BA3B4',
      },
    ],
  },

  // -------------------------------------------------------------------------
  // Edukasi & Carousel
  // -------------------------------------------------------------------------
  {
    id: 'edu-carousel-cover',
    name: 'Educational Carousel Cover',
    category: 'Edukasi & Carousel',
    description: 'Opening slide with series number, bold title, and swipe prompt.',
    previewBg: '#151923',
    previewAccent: '#3B82F6',
    fonts: ['Plus Jakarta Sans', 'DM Sans', 'JetBrains Mono'],
    layers: [
      {
        type: 'text',
        name: 'Slide Number',
        nx: 0.08,
        ny: 0.09,
        nw: 0.3,
        nh: 0.05,
        text: '01 / 06',
        fontFamily: 'JetBrains Mono',
        baseFontSize: 24,
        fontWeight: 600,
        textAlign: 'left',
        fill: '#60A5FA',
      },
      {
        type: 'text',
        name: 'Topic Title',
        nx: 0.08,
        ny: 0.24,
        nw: 0.84,
        nh: 0.34,
        text: '5 Principles of\nTypographic\nHierarchy',
        fontFamily: 'Plus Jakarta Sans',
        baseFontSize: 96,
        fontWeight: 800,
        textAlign: 'left',
        lineHeight: 1.04,
        letterSpacing: -2,
        fill: '#FFFFFF',
      },
      {
        type: 'text',
        name: 'Topic Subtitle',
        nx: 0.08,
        ny: 0.66,
        nw: 0.74,
        nh: 0.12,
        text: 'A quick guide to balancing scale, weight, and contrast so designs read effortlessly.',
        fontFamily: 'DM Sans',
        baseFontSize: 30,
        fontWeight: 400,
        textAlign: 'left',
        lineHeight: 1.45,
        fill: '#CBD5E1',
      },
      {
        type: 'line',
        name: 'Bottom Divider',
        nx: 0.08,
        ny: 0.84,
        nw: 0.84,
        nh: 0.003,
        fill: '#334155',
      },
      {
        type: 'text',
        name: 'Swipe Prompt',
        nx: 0.08,
        ny: 0.87,
        nw: 0.84,
        nh: 0.05,
        text: 'Swipe to read more →',
        fontFamily: 'Plus Jakarta Sans',
        baseFontSize: 26,
        fontWeight: 600,
        textAlign: 'right',
        fill: '#60A5FA',
      },
    ],
  },
  {
    id: 'edu-step-point',
    name: 'Key Point & Step Slide',
    category: 'Edukasi & Carousel',
    description: 'Oversized number paired with a concise takeaway for tips and tutorials.',
    previewBg: '#F4F3EF',
    previewAccent: '#1D4ED8',
    suggestedCanvasBg: '#F4F3EF',
    fonts: ['Oswald', 'DM Sans', 'JetBrains Mono'],
    layers: [
      {
        type: 'text',
        name: 'Step Number',
        nx: 0.08,
        ny: 0.1,
        nw: 0.4,
        nh: 0.22,
        text: '02',
        fontFamily: 'Oswald',
        baseFontSize: 168,
        fontWeight: 700,
        textAlign: 'left',
        lineHeight: 0.9,
        fill: '#1D4ED8',
      },
      {
        type: 'text',
        name: 'Point Title',
        nx: 0.08,
        ny: 0.36,
        nw: 0.84,
        nh: 0.16,
        text: 'Limit Your Font Families',
        fontFamily: 'Plus Jakarta Sans',
        baseFontSize: 64,
        fontWeight: 700,
        textAlign: 'left',
        lineHeight: 1.12,
        fill: '#111318',
      },
      {
        type: 'text',
        name: 'Explanation',
        nx: 0.08,
        ny: 0.54,
        nw: 0.8,
        nh: 0.26,
        text: 'Pair at most two typefaces: one expressive font for headlines and one clean font for comfortable body reading.',
        fontFamily: 'DM Sans',
        baseFontSize: 36,
        fontWeight: 400,
        textAlign: 'left',
        lineHeight: 1.5,
        fill: '#374151',
      },
      {
        type: 'text',
        name: 'Series Footer',
        nx: 0.08,
        ny: 0.87,
        nw: 0.84,
        nh: 0.05,
        text: 'TYPOGRAPHY SERIES · RUPA STUDIO',
        fontFamily: 'JetBrains Mono',
        baseFontSize: 20,
        fontWeight: 500,
        textAlign: 'left',
        letterSpacing: 2,
        fill: '#6B7280',
      },
    ],
  },
  {
    id: 'edu-comparison',
    name: 'Quick Comparison',
    category: 'Edukasi & Carousel',
    description: 'Clean two-column layout for Before/After or Do & Don’t posts.',
    previewBg: '#14171F',
    previewAccent: '#10B981',
    fonts: ['Manrope', 'JetBrains Mono'],
    layers: [
      {
        type: 'text',
        name: 'Slide Title',
        nx: 0.08,
        ny: 0.1,
        nw: 0.84,
        nh: 0.12,
        text: 'Contrast & Whitespace',
        fontFamily: 'Manrope',
        baseFontSize: 56,
        fontWeight: 700,
        textAlign: 'left',
        fill: '#FFFFFF',
      },
      {
        type: 'rect',
        name: 'Left Card',
        nx: 0.08,
        ny: 0.27,
        nw: 0.4,
        nh: 0.52,
        fill: '#222632',
        cornerRadius: 16,
      },
      {
        type: 'text',
        name: 'Left Label',
        nx: 0.12,
        ny: 0.32,
        nw: 0.32,
        nh: 0.05,
        text: 'AVOID',
        fontFamily: 'JetBrains Mono',
        baseFontSize: 20,
        fontWeight: 600,
        textAlign: 'left',
        fill: '#F87171',
      },
      {
        type: 'text',
        name: 'Left Body',
        nx: 0.12,
        ny: 0.4,
        nw: 0.32,
        nh: 0.32,
        text: 'Too much crowded text with no breathing room and nearly identical font sizes.',
        fontFamily: 'Manrope',
        baseFontSize: 28,
        fontWeight: 400,
        textAlign: 'left',
        lineHeight: 1.45,
        fill: '#CBD5E1',
      },
      {
        type: 'rect',
        name: 'Right Card',
        nx: 0.52,
        ny: 0.27,
        nw: 0.4,
        nh: 0.52,
        fill: '#132B24',
        cornerRadius: 16,
      },
      {
        type: 'text',
        name: 'Right Label',
        nx: 0.56,
        ny: 0.32,
        nw: 0.32,
        nh: 0.05,
        text: 'RECOMMENDED',
        fontFamily: 'JetBrains Mono',
        baseFontSize: 20,
        fontWeight: 600,
        textAlign: 'left',
        fill: '#34D399',
      },
      {
        type: 'text',
        name: 'Right Body',
        nx: 0.56,
        ny: 0.4,
        nw: 0.32,
        nh: 0.32,
        text: 'One standout message, generous margins, and crisp, readable color contrast.',
        fontFamily: 'Manrope',
        baseFontSize: 28,
        fontWeight: 500,
        textAlign: 'left',
        lineHeight: 1.45,
        fill: '#ECFDF5',
      },
    ],
  },

  // -------------------------------------------------------------------------
  // Event & Pengumuman
  // -------------------------------------------------------------------------
  {
    id: 'evt-workshop',
    name: 'Workshop & Class Invite',
    category: 'Event & Pengumuman',
    description: 'Structured date, time, and venue details for event promotions.',
    previewBg: '#12151C',
    previewAccent: '#60A5FA',
    fonts: ['Plus Jakarta Sans', 'JetBrains Mono', 'DM Sans'],
    layers: [
      {
        type: 'text',
        name: 'Event Category',
        nx: 0.08,
        ny: 0.1,
        nw: 0.84,
        nh: 0.05,
        text: 'OPEN CLASS · LIVE SESSION',
        fontFamily: 'JetBrains Mono',
        baseFontSize: 22,
        fontWeight: 600,
        textAlign: 'left',
        letterSpacing: 2,
        fill: '#60A5FA',
      },
      {
        type: 'text',
        name: 'Event Title',
        nx: 0.08,
        ny: 0.18,
        nw: 0.84,
        nh: 0.28,
        text: 'Workshop\nVisual Storytelling',
        fontFamily: 'Plus Jakarta Sans',
        baseFontSize: 84,
        fontWeight: 800,
        textAlign: 'left',
        lineHeight: 1.05,
        letterSpacing: -2,
        fill: '#FFFFFF',
      },
      {
        type: 'line',
        name: 'Divider Line',
        nx: 0.08,
        ny: 0.63,
        nw: 0.84,
        nh: 0.003,
        fill: '#475569',
      },
      {
        type: 'text',
        name: 'Schedule Left',
        nx: 0.08,
        ny: 0.68,
        nw: 0.4,
        nh: 0.15,
        text: 'SAT, JAN 24, 2027\n2:00 — 4:30 PM',
        fontFamily: 'JetBrains Mono',
        baseFontSize: 26,
        fontWeight: 500,
        textAlign: 'left',
        lineHeight: 1.5,
        fill: '#F1F5F9',
      },
      {
        type: 'text',
        name: 'Venue Right',
        nx: 0.52,
        ny: 0.68,
        nw: 0.4,
        nh: 0.15,
        text: 'DOWNTOWN STUDIO\nHALL B, FLOOR 3',
        fontFamily: 'JetBrains Mono',
        baseFontSize: 26,
        fontWeight: 500,
        textAlign: 'right',
        lineHeight: 1.5,
        fill: '#CBD5E1',
      },
      {
        type: 'text',
        name: 'RSVP Note',
        nx: 0.08,
        ny: 0.86,
        nw: 0.84,
        nh: 0.06,
        text: 'Limited seats · Register via link in bio',
        fontFamily: 'DM Sans',
        baseFontSize: 26,
        fontWeight: 500,
        textAlign: 'left',
        fill: '#93C5FD',
      },
    ],
  },
  {
    id: 'evt-announcement',
    name: 'Official Release Notice',
    category: 'Event & Pengumuman',
    description: 'Clean and formal card for schedule updates, launches, or team news.',
    previewBg: '#0E172A',
    previewAccent: '#F8FAFC',
    fonts: ['Outfit', 'DM Sans', 'JetBrains Mono'],
    layers: [
      {
        type: 'text',
        name: 'Notice Header',
        nx: 0.1,
        ny: 0.18,
        nw: 0.8,
        nh: 0.06,
        text: 'IMPORTANT ANNOUNCEMENT',
        fontFamily: 'JetBrains Mono',
        baseFontSize: 22,
        fontWeight: 600,
        textAlign: 'center',
        letterSpacing: 3,
        fill: '#93C5FD',
      },
      {
        type: 'text',
        name: 'Main Headline',
        nx: 0.08,
        ny: 0.28,
        nw: 0.84,
        nh: 0.24,
        text: 'Now Open\nDowntown',
        fontFamily: 'Outfit',
        baseFontSize: 94,
        fontWeight: 700,
        textAlign: 'center',
        lineHeight: 1.04,
        fill: '#FFFFFF',
      },
      {
        type: 'text',
        name: 'Short Description',
        nx: 0.12,
        ny: 0.59,
        nw: 0.76,
        nh: 0.14,
        text: 'Visit our new showroom and collaboration studio starting Monday, February 1, 2027.',
        fontFamily: 'DM Sans',
        baseFontSize: 32,
        fontWeight: 400,
        textAlign: 'center',
        lineHeight: 1.45,
        fill: '#CBD5E1',
      },
      {
        type: 'rect',
        name: 'Accent Rule',
        nx: 0.4,
        ny: 0.79,
        nw: 0.2,
        nh: 0.006,
        fill: '#3B82F6',
      },
      {
        type: 'text',
        name: 'Studio Address',
        nx: 0.12,
        ny: 0.83,
        nw: 0.76,
        nh: 0.05,
        text: '18 Market Street · Daily 9:00 AM — 9:00 PM',
        fontFamily: 'JetBrains Mono',
        baseFontSize: 22,
        fontWeight: 500,
        textAlign: 'center',
        fill: '#94A3B8',
      },
    ],
  },
  {
    id: 'evt-live-talk',
    name: 'Live Talk & Podcast',
    category: 'Event & Pengumuman',
    description: 'High-contrast livestream card or discussion thumbnail.',
    previewBg: '#18141F',
    previewAccent: '#EC4899',
    fonts: ['Unbounded', 'Plus Jakarta Sans', 'JetBrains Mono'],
    layers: [
      {
        type: 'rect',
        name: 'Live Tag',
        nx: 0.08,
        ny: 0.1,
        nw: 0.22,
        nh: 0.058,
        fill: '#EC4899',
        cornerRadius: 6,
      },
      {
        type: 'text',
        name: 'Live Label',
        nx: 0.08,
        ny: 0.112,
        nw: 0.22,
        nh: 0.038,
        text: 'LIVE TALK',
        fontFamily: 'JetBrains Mono',
        baseFontSize: 22,
        fontWeight: 700,
        textAlign: 'center',
        fill: '#FFFFFF',
      },
      {
        type: 'text',
        name: 'Discussion Topic',
        nx: 0.08,
        ny: 0.26,
        nw: 0.84,
        nh: 0.34,
        text: 'The Future\nof Creative\nCollab',
        fontFamily: 'Unbounded',
        baseFontSize: 64,
        fontWeight: 700,
        textAlign: 'left',
        lineHeight: 1.15,
        fill: '#FFFFFF',
      },
      {
        type: 'text',
        name: 'Speakers',
        nx: 0.08,
        ny: 0.72,
        nw: 0.84,
        nh: 0.12,
        text: 'With Maya Chen & Alex Rivera\nFriday Night · 7:30 PM',
        fontFamily: 'Plus Jakarta Sans',
        baseFontSize: 30,
        fontWeight: 500,
        textAlign: 'left',
        lineHeight: 1.48,
        fill: '#E2E8F0',
      },
    ],
  },
  ...EXTRA_TEXT_TEMPLATES,
];

let uidCounter = 0;

export function makeLayerId(prefix = 'layer'): string {
  uidCounter += 1;
  const rand = Math.random().toString(36).slice(2, 8);
  return `${prefix}-${Date.now().toString(36)}-${uidCounter}-${rand}`;
}

export function instantiateTemplate(
  template: TextTemplate,
  canvasWidth: number,
  canvasHeight: number
): CanvasLayer[] {
  const scale = Math.min(canvasWidth, canvasHeight) / 1080;

  return template.layers.map((spec) => {
    const x = Math.round(spec.nx * canvasWidth);
    const y = Math.round(spec.ny * canvasHeight);
    const width = Math.max(12, Math.round(spec.nw * canvasWidth));
    const height = Math.max(
      spec.type === 'line' ? 2 : 12,
      Math.round(spec.nh * canvasHeight)
    );

    if (spec.type === 'text') {
      const scaledSize = Math.max(12, Math.round((spec.baseFontSize || 42) * scale));
      return {
        id: makeLayerId('txt'),
        type: 'text',
        name: spec.name,
        x,
        y,
        width,
        height,
        rotation: spec.rotation || 0,
        opacity: spec.opacity ?? 1,
        visible: true,
        locked: false,
        blendMode: spec.blendMode || 'source-over',
        text: spec.text || 'New Text',
        fontFamily: spec.fontFamily || 'Plus Jakarta Sans',
        fontSize: scaledSize,
        fontWeight: spec.fontWeight || 400,
        fontStyle: spec.fontStyle || 'normal',
        textAlign: spec.textAlign || 'left',
        lineHeight: spec.lineHeight ?? 1.2,
        letterSpacing: Math.round((spec.letterSpacing || 0) * scale * 10) / 10,
        fill: spec.fill || '#FFFFFF',
        fillGradient: spec.fillGradient ? cloneGradientFill(spec.fillGradient) : undefined,
        textTransform: spec.textTransform || 'none',
        backgroundColor: spec.backgroundColor || '#000000',
        backgroundOpacity: spec.backgroundOpacity ?? 0,
        backgroundPadding: spec.backgroundPadding ?? 16,
        backgroundRadius: spec.backgroundRadius ?? 8,
        shadowEnabled: Boolean(spec.shadowEnabled),
        shadowColor: spec.shadowColor || '#000000',
        shadowBlur: spec.shadowBlur ?? 16,
        shadowOffsetX: spec.shadowOffsetX ?? 0,
        shadowOffsetY: spec.shadowOffsetY ?? 4,
        shadowOpacity: spec.shadowOpacity ?? 0.5,
        shadowSpread: spec.shadowSpread,
        shadowForStroke: spec.shadowForStroke,
        opacityFade: spec.opacityFade ? { ...spec.opacityFade } : undefined,
        stroke: spec.stroke || '#000000',
        strokeWidth: spec.strokeWidth ?? 0,
        curveAngle: spec.curveAngle ?? 0,
        filterGallery: spec.filterGallery
          ? {
              ...spec.filterGallery,
              stack: spec.filterGallery.stack?.map((item) => ({ ...item })),
            }
          : undefined,
      };
    }

    return {
      id: makeLayerId('shp'),
      type: spec.type,
      iconId: spec.iconId,
      name: spec.name,
      x,
      y,
      width,
      height,
      rotation: spec.rotation || 0,
      opacity: spec.opacity ?? 1,
      visible: true,
      locked: false,
      blendMode: spec.blendMode || 'source-over',
      fill: spec.fill || '#84CC16',
      fillGradient: spec.fillGradient ? cloneGradientFill(spec.fillGradient) : undefined,
      stroke: spec.stroke || 'transparent',
      strokeWidth: spec.strokeWidth || 0,
      cornerRadius: Math.round((spec.cornerRadius || 0) * scale),
      shadowEnabled: Boolean(spec.shadowEnabled),
      shadowColor: spec.shadowColor || '#000000',
      shadowBlur: spec.shadowBlur ?? 16,
      shadowOffsetX: spec.shadowOffsetX ?? 0,
      shadowOffsetY: spec.shadowOffsetY ?? 4,
      shadowOpacity: spec.shadowOpacity ?? 0.45,
      shadowSpread: spec.shadowSpread,
      shadowForStroke: spec.shadowForStroke,
      opacityFade: spec.opacityFade ? { ...spec.opacityFade } : undefined,
    };
  });
}

function roundNorm(val: number): number {
  return Math.round(val * 10000) / 10000;
}

function stripUndefined<T extends Record<string, unknown>>(obj: T): T {
  const out: Record<string, unknown> = {};
  for (const [k, v] of Object.entries(obj)) {
    if (v !== undefined) out[k] = v;
  }
  return out as T;
}

export function buildTemplateFromSlide(
  canvas: import('../types/editor').CanvasConfig,
  layers: CanvasLayer[],
  meta: {
    name: string;
    category: import('../types/editor').BuiltinTemplateCategory;
    description?: string;
  }
): TextTemplate {
  const exportable = layers
    .filter((l) => l.visible && l.type !== 'image')
    .slice(0, 40);

  if (exportable.length === 0) {
    throw new Error('Add at least 1 visible text or shape layer.');
  }

  const scale = Math.min(canvas.width, canvas.height) / 1080 || 1;
  const fontsSet = new Set<string>();

  const specs: import('../types/editor').TextTemplateLayerSpec[] = exportable.map((layer) => {
    const baseSpec: Record<string, unknown> = {
      type: layer.type,
      name: (layer.name || 'Layer').slice(0, 60),
      nx: roundNorm(layer.x / canvas.width),
      ny: roundNorm(layer.y / canvas.height),
      nw: roundNorm(Math.max(12, layer.width) / canvas.width),
      nh: roundNorm(Math.max(layer.type === 'line' ? 2 : 12, layer.height) / canvas.height),
      rotation: Math.round((layer.rotation || 0) * 10) / 10,
      opacity: Math.round((layer.opacity ?? 1) * 100) / 100,
    };

    if (layer.blendMode && layer.blendMode !== 'source-over') {
      baseSpec.blendMode = layer.blendMode;
    }

    if (layer.shadowEnabled) {
      baseSpec.shadowEnabled = true;
      baseSpec.shadowColor = (layer.shadowColor || '#000000').slice(0, 32);
      baseSpec.shadowBlur = Math.round(layer.shadowBlur ?? 16);
      baseSpec.shadowOffsetX = Math.round(layer.shadowOffsetX ?? 0);
      baseSpec.shadowOffsetY = Math.round(layer.shadowOffsetY ?? 4);
      baseSpec.shadowOpacity = Math.round((layer.shadowOpacity ?? 0.5) * 100) / 100;
      if (layer.shadowSpread !== undefined && layer.shadowSpread !== 0) {
        baseSpec.shadowSpread = Math.max(-20, Math.min(40, Math.round(layer.shadowSpread)));
      }
      if (layer.shadowForStroke !== undefined) {
        baseSpec.shadowForStroke = Boolean(layer.shadowForStroke);
      }
    }

    if (layer.opacityFade && layer.opacityFade.enabled) {
      baseSpec.opacityFade = { ...layer.opacityFade };
    }

    if (layer.type === 'text') {
      const fam = (layer.fontFamily || 'Plus Jakarta Sans').slice(0, 80);
      if (fontsSet.size < 10) fontsSet.add(fam);
      baseSpec.text = (layer.text || '').slice(0, 400);
      baseSpec.fontFamily = fam;
      baseSpec.baseFontSize = Math.max(12, Math.round(layer.fontSize / scale));
      baseSpec.fontWeight = layer.fontWeight || 400;
      baseSpec.fontStyle = layer.fontStyle || 'normal';
      baseSpec.textAlign = layer.textAlign || 'left';
      baseSpec.lineHeight = Math.round((layer.lineHeight ?? 1.2) * 100) / 100;
      baseSpec.letterSpacing = Math.round((layer.letterSpacing / scale) * 10) / 10;
      baseSpec.fill = (layer.fill || '#FFFFFF').slice(0, 32);
      if (layer.fillGradient && layer.fillGradient.enabled) {
        baseSpec.fillGradient = {
          ...cloneGradientFill(layer.fillGradient),
          enabled: true,
          from: (layer.fillGradient.from || '#84CC16').slice(0, 32),
          to: (layer.fillGradient.to || '#22C55E').slice(0, 32),
          angle: Math.max(0, Math.min(360, Math.round(layer.fillGradient.angle ?? 90))),
        };
      }
      baseSpec.textTransform = layer.textTransform || 'none';
      if (layer.backgroundOpacity > 0) {
        baseSpec.backgroundColor = (layer.backgroundColor || '#000000').slice(0, 32);
        baseSpec.backgroundOpacity = Math.round(layer.backgroundOpacity * 100) / 100;
        baseSpec.backgroundPadding = Math.round(layer.backgroundPadding ?? 16);
        baseSpec.backgroundRadius = Math.round(layer.backgroundRadius ?? 8);
      }
      if (layer.strokeWidth > 0) {
        baseSpec.stroke = (layer.stroke || '#000000').slice(0, 32);
        baseSpec.strokeWidth = Math.round(layer.strokeWidth * 10) / 10;
      }
      if (layer.curveAngle && Math.abs(layer.curveAngle) > 0) {
        baseSpec.curveAngle = Math.max(-360, Math.min(360, Math.round(layer.curveAngle)));
      }
      return stripUndefined(baseSpec) as unknown as import('../types/editor').TextTemplateLayerSpec;
    }

    // Shape layer
    const shape = layer as import('../types/editor').ShapeLayer;
    if (shape.type === 'icon' && shape.iconId) {
      baseSpec.iconId = shape.iconId;
    }
    baseSpec.fill = (shape.fill || '#84CC16').slice(0, 32);
    if (shape.fillGradient && shape.fillGradient.enabled) {
      baseSpec.fillGradient = {
        ...cloneGradientFill(shape.fillGradient),
        enabled: true,
        from: (shape.fillGradient.from || '#84CC16').slice(0, 32),
        to: (shape.fillGradient.to || '#22C55E').slice(0, 32),
        angle: Math.max(0, Math.min(360, Math.round(shape.fillGradient.angle ?? 90))),
      };
    }
    if (shape.strokeWidth > 0 && shape.stroke && shape.stroke !== 'transparent') {
      baseSpec.stroke = shape.stroke.slice(0, 32);
      baseSpec.strokeWidth = Math.round(shape.strokeWidth * 10) / 10;
    }
    if (shape.cornerRadius > 0) {
      baseSpec.cornerRadius = Math.round(shape.cornerRadius / scale);
    }
    return stripUndefined(baseSpec) as unknown as import('../types/editor').TextTemplateLayerSpec;
  });

  const cleanName = meta.name.trim().slice(0, 60) || 'Custom Template';
  const cleanDesc = (meta.description || '').trim().slice(0, 140);
  const firstAccentLayer = exportable.find(
    (l) => l.type !== 'text' && l.type !== 'image'
  ) as import('../types/editor').ShapeLayer | undefined;
  const firstTextLayer = exportable.find(
    (l) => l.type === 'text'
  ) as import('../types/editor').TextLayer | undefined;

  const previewBg = (
    canvas.backgroundGradient.enabled
      ? canvas.backgroundGradient.from
      : canvas.backgroundColor
  ).slice(0, 32);
  const previewAccent = (
    firstAccentLayer?.fill ||
    firstTextLayer?.fill ||
    '#84CC16'
  ).slice(0, 32);

  const tpl: TextTemplate = {
    id: `tpl-${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 7)}`,
    name: cleanName,
    category: meta.category,
    description: cleanDesc,
    previewBg: previewBg.length >= 4 ? previewBg : '#131713',
    previewAccent: previewAccent.length >= 4 ? previewAccent : '#84CC16',
    suggestedCanvasBg: (canvas.backgroundColor || '#131713').slice(0, 32),
    fonts: Array.from(fontsSet).slice(0, 10),
    layers: specs,
    isCustom: true,
    createdAt: Date.now(),
  };

  if (canvas.backgroundGradient.enabled) {
    tpl.suggestedGradient = {
      ...canvas.backgroundGradient,
      enabled: true,
      from: (canvas.backgroundGradient.from || '#0F172A').slice(0, 32),
      to: (canvas.backgroundGradient.to || '#1E293B').slice(0, 32),
      angle: Math.max(0, Math.min(360, Math.round(canvas.backgroundGradient.angle ?? 135))),
      stops: canvas.backgroundGradient.stops?.map((s) => ({ ...s })),
    };
  }

  return tpl;
}
