import { useParams, Link, useNavigate } from 'react-router-dom';
import Header from '@/components/header/Header';
import Footer from '@/components/footer/Footer';
import { Badge } from '@/components/ui/badge';
import { Card, CardContent } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import {
  Breadcrumb, BreadcrumbItem, BreadcrumbLink,
  BreadcrumbList, BreadcrumbPage, BreadcrumbSeparator,
} from '@/components/ui/breadcrumb';
// Migrated from useToast to Sonner for consistent toast notifications
import { toast } from "sonner";
import { Link2, Facebook, Twitter, ArrowLeft } from 'lucide-react';
import { MOCK_POSTS } from './Blog';

const CATEGORY_LABELS: Record<string, string> = {
  collections: 'Collections',
  'style-tips': 'Style Tips',
  'behind-the-scenes': 'Behind the Scenes',
  events: 'Events',
};

function formatDate(iso: string) {
  return new Intl.DateTimeFormat('en-US', { year: 'numeric', month: 'long', day: 'numeric' }).format(new Date(iso));
}

type ContentBlock =
  | { type: 'paragraph'; text: string }
  | { type: 'h2'; text: string }
  | { type: 'blockquote'; text: string }
  | { type: 'list'; items: string[] };

const ARTICLE_BODIES: Record<string, ContentBlock[]> = {
  'introducing-pantheon-collection': [
    { type: 'paragraph', text: 'The Pantheon Collection draws inspiration from the enduring beauty of classical architecture — columns, cornices, and the interplay of light on stone. Each piece is a quiet celebration of structure and grace.' },
    { type: 'h2', text: 'The Design Philosophy' },
    { type: 'paragraph', text: 'Our creative director Sophie Laurent spent months studying the proportions of ancient Greek temples before translating their geometry into wearable form. The result is a collection that feels monumental yet intimate.' },
    { type: 'blockquote', text: '"I wanted these pieces to feel like fragments of something ancient — as though they had always existed and we simply discovered them." — Sophie Laurent, Creative Director' },
    { type: 'h2', text: 'Craftsmanship & Materials' },
    { type: 'paragraph', text: 'Every piece is cast in 18k gold using the lost-wax method, a technique unchanged for over 4,000 years. The surfaces are hand-finished to create a subtle contrast between matte and polished areas, evoking the texture of aged stone.' },
    { type: 'list', items: ['18k yellow gold throughout', 'Hand-polished finish with intentional matte details', 'Conflict-free diamonds in select pieces', 'Signature Linea gift packaging included'] },
    { type: 'h2', text: 'How to Wear It' },
    { type: 'paragraph', text: 'The Pantheon Collection is designed to be worn as a statement or layered with existing pieces. The bold column earrings pair beautifully with a simple chain necklace, while the cuff bracelet stands alone.' },
  ],
  'how-to-layer-necklaces': [
    { type: 'paragraph', text: 'Layering necklaces has become one of the most versatile styling moves in fine jewelry. Done well, it creates a curated, personal look that no single piece can achieve on its own.' },
    { type: 'h2', text: 'Start With Length' },
    { type: 'paragraph', text: 'The golden rule of layering is to vary your lengths. A choker at 14–16 inches, a princess length at 18 inches, and a matinee at 20–22 inches create a natural cascade that draws the eye downward.' },
    { type: 'blockquote', text: '"Think of layering necklaces the way you\'d layer clothing — each piece should be visible and contribute something unique to the overall look." — Mia Chen, Stylist' },
    { type: 'h2', text: 'Mixing Metals' },
    { type: 'paragraph', text: 'Modern styling embraces mixed metals. The key is intention — choose one dominant metal and use the other as an accent. Yellow gold as your primary with a single white gold piece feels effortless and current.' },
    { type: 'list', items: ['Mix textures: chain + pendant + collar', 'Keep proportions varied — delicate + statement', 'Odd numbers layer better than even', 'Consider neckline: V-necks invite longer layers'] },
  ],
  'behind-the-scenes-ateliers': [
    { type: 'paragraph', text: 'Tucked behind an unmarked door in Hanoi\'s Old Quarter, the Linea atelier hums with quiet concentration. Twelve artisans work at low wooden benches surrounded by the tools of an ancient craft.' },
    { type: 'h2', text: 'From Sketch to Wax' },
    { type: 'paragraph', text: 'Every piece begins as a pencil sketch on thin paper. Once a design is approved, it is transferred into a wax carving — a painstaking process that requires complete steadiness of hand.' },
    { type: 'blockquote', text: '"The wax carving is where the piece either works or doesn\'t. You can\'t fake proportion at this stage." — Thu Nguyen, Lead Artisan' },
    { type: 'h2', text: 'Casting & Finishing' },
    { type: 'paragraph', text: 'After casting, each piece goes through up to eight stages of finishing: filing, sanding, polishing, stone setting, quality inspection, and final cleaning. The process for a single earring pair can take up to three days.' },
    { type: 'list', items: ['Lost-wax casting process', 'Up to 8 finishing stages per piece', '3-day production time for complex designs', 'Each piece individually quality checked'] },
  ],
  default: [
    { type: 'paragraph', text: 'Linea Jewelry is built on a foundation of quiet luxury, thoughtful design, and a deep respect for craft. Every article we share reflects this commitment to beauty that endures.' },
    { type: 'h2', text: 'Our Approach' },
    { type: 'paragraph', text: 'We believe jewelry should tell a story — about where it came from, how it was made, and the person who wears it. Our editorial content is an extension of that philosophy.' },
    { type: 'blockquote', text: '"Good jewelry, like good writing, requires patience, intention, and a willingness to take the long way around." — Linea Editorial Team' },
    { type: 'paragraph', text: 'Whether you\'re discovering Linea for the first time or returning to explore a new collection, we hope these stories deepen your connection to the pieces you love.' },
  ],
};

function ArticleBody({ slug }: { slug: string }) {
  const blocks = ARTICLE_BODIES[slug] ?? ARTICLE_BODIES.default;
  return (
    <div className="max-w-[720px] mx-auto space-y-6">
      {blocks.map((block, i) => {
        if (block.type === 'paragraph') {
          return (
            <p key={i} className="text-lg leading-relaxed font-light text-foreground">
              {block.text}
            </p>
          );
        }
        if (block.type === 'h2') {
          return (
            <h2
              key={i}
              className="font-serif text-2xl font-semibold text-foreground border-l-4 border-[hsl(var(--gold))] pl-4 mt-10"
            >
              {block.text}
            </h2>
          );
        }
        if (block.type === 'blockquote') {
          return (
            <blockquote
              key={i}
              className="italic border-l-4 border-[hsl(var(--gold))] bg-[#FDF8F0] pl-5 pr-4 py-4 text-muted-foreground rounded-r-lg"
            >
              {block.text}
            </blockquote>
          );
        }
        if (block.type === 'list') {
          return (
            <ul key={i} className="space-y-2 ml-2">
              {block.items.map((item, j) => (
                <li key={j} className="flex items-start gap-3 text-foreground">
                  <span className="mt-1 text-[hsl(var(--gold))] font-bold shrink-0">•</span>
                  <span className="leading-relaxed">{item}</span>
                </li>
              ))}
            </ul>
          );
        }
        return null;
      })}
    </div>
  );
}

function SmallArticleCard({ post }: { post: (typeof MOCK_POSTS)[0] }) {
  return (
    <Link to={`/blog/${post.slug}`} className="group block">
      <Card className="rounded-2xl overflow-hidden border border-border shadow-sm hover:shadow-lg transition-shadow h-full flex flex-col">
        <div className="aspect-video overflow-hidden">
          <img
            src={post.heroImageUrl}
            alt={post.title}
            className="w-full h-full object-cover group-hover:scale-105 transition-transform duration-500"
          />
        </div>
        <CardContent className="p-4 flex flex-col gap-2 flex-1">
          <Badge variant="outline" className="w-fit text-xs border-[hsl(var(--gold))] text-[hsl(var(--gold))]">
            {CATEGORY_LABELS[post.category]}
          </Badge>
          <h3 className="font-serif text-base font-semibold text-foreground line-clamp-2 leading-snug">
            {post.title}
          </h3>
          <p className="text-xs text-muted-foreground line-clamp-2 flex-1">{post.excerpt}</p>
          <p className="text-xs text-muted-foreground mt-auto pt-2 border-t border-border">
            {formatDate(post.publishedAt)} · {post.readTimeMinutes} min read
          </p>
        </CardContent>
      </Card>
    </Link>
  );
}

export default function BlogDetail() {
  const { slug } = useParams<{ slug: string }>();
  const navigate = useNavigate();

  const post = MOCK_POSTS.find((p) => p.slug === slug);

  if (!post) {
    return (
      <div className="min-h-screen bg-background">
        <Header />
        <div className="flex flex-col items-center justify-center py-32 gap-4">
          <p className="text-xl text-muted-foreground">Article not found.</p>
          <Button variant="ghost" onClick={() => navigate('/blog')}>
            <ArrowLeft className="h-4 w-4 mr-2" /> Back to Journal
          </Button>
        </div>
        <Footer />
      </div>
    );
  }

  const related = MOCK_POSTS.filter((p) => p.category === post.category && p.id !== post.id).slice(0, 3);

  const handleCopyLink = () => {
    navigator.clipboard.writeText(window.location.href).then(() => {
      toast.success('Link copied to clipboard', { description: 'Share this article with your friends.' });
    });
  };

  const handleShare = (platform: 'facebook' | 'twitter') => {
    const url = encodeURIComponent(window.location.href);
    const text = encodeURIComponent(post.title);
    const shareUrl =
      platform === 'facebook'
        ? `https://www.facebook.com/sharer/sharer.php?u=${url}`
        : `https://twitter.com/intent/tweet?url=${url}&text=${text}`;
    window.open(shareUrl, '_blank', 'noopener,noreferrer');
  };

  return (
    <div className="min-h-screen bg-background">
      <Header />

      <div className="max-w-4xl mx-auto px-4 md:px-8 py-8">
        {/* Breadcrumb */}
        <Breadcrumb className="mb-8">
          <BreadcrumbList>
            <BreadcrumbItem>
              <BreadcrumbLink asChild>
                <Link to="/blog" className="text-[hsl(var(--gold))] hover:underline">Blog</Link>
              </BreadcrumbLink>
            </BreadcrumbItem>
            <BreadcrumbSeparator className="text-[hsl(var(--gold))]" />
            <BreadcrumbItem>
              <BreadcrumbLink asChild>
                <Link
                  to={`/blog`}
                  className="text-muted-foreground hover:text-foreground"
                  onClick={(e) => { e.preventDefault(); navigate('/blog'); }}
                >
                  {CATEGORY_LABELS[post.category]}
                </Link>
              </BreadcrumbLink>
            </BreadcrumbItem>
            <BreadcrumbSeparator className="text-[hsl(var(--gold))]" />
            <BreadcrumbItem>
              <BreadcrumbPage className="text-foreground truncate max-w-[200px] md:max-w-[400px]">
                {post.title.length > 40 ? post.title.slice(0, 40) + '…' : post.title}
              </BreadcrumbPage>
            </BreadcrumbItem>
          </BreadcrumbList>
        </Breadcrumb>

        {/* Article header */}
        <header className="mb-8 space-y-4">
          <div className="flex flex-wrap items-center gap-3">
            <Badge variant="outline" className="border-[hsl(var(--gold))] text-[hsl(var(--gold))] text-xs">
              {CATEGORY_LABELS[post.category]}
            </Badge>
            <span className="text-sm text-muted-foreground">{formatDate(post.publishedAt)}</span>
            <span className="text-sm text-muted-foreground">·</span>
            <span className="text-sm text-muted-foreground">{post.readTimeMinutes} min read</span>
          </div>
          <h1 className="font-serif text-3xl md:text-5xl font-light text-foreground leading-tight">
            {post.title}
          </h1>
          {/* Author row */}
          <div className="flex items-center gap-3 pt-2">
            <div
              className={`w-10 h-10 rounded-full flex items-center justify-center text-xs font-bold text-foreground ${post.author.avatarColor}`}
            >
              {post.author.avatarInitials}
            </div>
            <div>
              <p className="text-sm font-semibold text-foreground">{post.author.name}</p>
              <p className="text-xs text-muted-foreground">{post.author.title}</p>
            </div>
          </div>
        </header>

        {/* Hero image */}
        <div className="mb-12 rounded-2xl overflow-hidden">
          <img
            src={post.heroImageUrl}
            alt={post.title}
            className="w-full object-cover"
            style={{ aspectRatio: '16/7' }}
          />
        </div>

        {/* Article body */}
        <ArticleBody slug={post.slug} />

        {/* Tags */}
        <div className="max-w-[720px] mx-auto mt-12 flex flex-wrap gap-2">
          {post.tags.map((tag) => (
            <Badge key={tag} variant="outline" className="rounded-full text-xs px-3 py-1">
              {tag}
            </Badge>
          ))}
        </div>

        {/* Share buttons */}
        <div className="max-w-[720px] mx-auto mt-10 pt-8 border-t border-border flex flex-wrap items-center gap-3">
          <span className="text-sm font-medium text-foreground mr-2">Share this article</span>
          <Button
            variant="outline"
            size="sm"
            className="rounded-full gap-2 text-xs"
            onClick={handleCopyLink}
          >
            <Link2 className="h-3.5 w-3.5" /> Copy Link
          </Button>
          <Button
            variant="outline"
            size="sm"
            className="rounded-full gap-2 text-xs"
            onClick={() => handleShare('facebook')}
          >
            <Facebook className="h-3.5 w-3.5" /> Facebook
          </Button>
          <Button
            variant="outline"
            size="sm"
            className="rounded-full gap-2 text-xs"
            onClick={() => handleShare('twitter')}
          >
            <Twitter className="h-3.5 w-3.5" /> Twitter / X
          </Button>
        </div>

        {/* Related articles */}
        {related.length > 0 && (
          <section className="mt-20">
            <h2 className="font-serif text-2xl md:text-3xl font-light text-foreground mb-8">
              You May Also Like
            </h2>
            <div className="grid grid-cols-1 md:grid-cols-3 gap-5">
              {related.map((p) => (
                <SmallArticleCard key={p.id} post={p} />
              ))}
            </div>
          </section>
        )}
      </div>

      <Footer />
    </div>
  );
}
