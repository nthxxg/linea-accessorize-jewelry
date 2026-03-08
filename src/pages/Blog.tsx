import { useState, useMemo } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import Header from '@/components/header/Header';
import Footer from '@/components/footer/Footer';
import { Badge } from '@/components/ui/badge';
import { Card, CardContent } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import {
  Pagination, PaginationContent, PaginationItem,
  PaginationLink, PaginationNext, PaginationPrevious,
} from '@/components/ui/pagination';
import { ArrowRight } from 'lucide-react';

import pantheonImg from '@/assets/pantheon.jpg';
import haloImg from '@/assets/halo.jpg';
import eclipseImg from '@/assets/eclipse.jpg';
import shadowlineImg from '@/assets/shadowline.jpg';
import obliqueImg from '@/assets/oblique.jpg';
import earringsImg from '@/assets/earrings-collection.png';
import heroImg from '@/assets/hero-image.png';
import circularImg from '@/assets/circular-collection.png';
import lintelImg from '@/assets/lintel.jpg';

interface BlogPost {
  id: string;
  slug: string;
  title: string;
  excerpt: string;
  category: 'collections' | 'style-tips' | 'behind-the-scenes' | 'events';
  heroImageUrl: string;
  author: { name: string; avatarInitials: string; avatarColor: string; title: string };
  tags: string[];
  readTimeMinutes: number;
  publishedAt: string;
  isFeatured?: boolean;
}

export const MOCK_POSTS: BlogPost[] = [
  {
    id: '1',
    slug: 'introducing-pantheon-collection',
    title: 'Introducing the Pantheon Collection: Timeless Gold for the Modern Woman',
    excerpt:
      'Inspired by the architectural grandeur of ancient Greece, the Pantheon Collection marries bold geometry with delicate craftsmanship. Each piece is hand-finished to highlight the warmth of 18k gold.',
    category: 'collections',
    heroImageUrl: pantheonImg,
    author: { name: 'Sophie Laurent', avatarInitials: 'SL', avatarColor: 'bg-amber-200', title: 'Creative Director' },
    tags: ['Gold Jewelry', 'New Collection', 'Architecture-Inspired'],
    readTimeMinutes: 5,
    publishedAt: '2026-02-15',
    isFeatured: true,
  },
  {
    id: '2',
    slug: 'how-to-layer-necklaces',
    title: 'The Art of Layering Necklaces: A Styling Guide',
    excerpt:
      'Layering necklaces is one of the easiest ways to elevate an everyday look. Learn how to mix lengths, textures, and metals for a perfectly curated neckline.',
    category: 'style-tips',
    heroImageUrl: haloImg,
    author: { name: 'Mia Chen', avatarInitials: 'MC', avatarColor: 'bg-rose-200', title: 'Stylist' },
    tags: ['Style Tips', 'Necklaces', 'Layering'],
    readTimeMinutes: 4,
    publishedAt: '2026-02-22',
  },
  {
    id: '3',
    slug: 'behind-the-scenes-ateliers',
    title: 'Inside Our Hanoi Atelier: Where Every Piece Begins',
    excerpt:
      "Step inside the quiet workshop where Linea's master craftspeople translate sketches into wearable art. From wax carving to final polish — a behind-the-scenes look.",
    category: 'behind-the-scenes',
    heroImageUrl: eclipseImg,
    author: { name: 'Thu Nguyen', avatarInitials: 'TN', avatarColor: 'bg-sky-200', title: 'Lead Artisan' },
    tags: ['Craftsmanship', 'Atelier', 'Behind the Scenes'],
    readTimeMinutes: 6,
    publishedAt: '2026-03-01',
  },
  {
    id: '4',
    slug: 'spring-events-2026',
    title: 'Join Us This Spring: Trunk Shows & Private Previews',
    excerpt:
      'From intimate trunk shows in Ho Chi Minh City to exclusive preview evenings in Hanoi, discover the in-person events where you can experience Linea Jewelry up close.',
    category: 'events',
    heroImageUrl: shadowlineImg,
    author: { name: 'Linh Tran', avatarInitials: 'LT', avatarColor: 'bg-violet-200', title: 'Events Manager' },
    tags: ['Events', 'Spring 2026', 'Trunk Show'],
    readTimeMinutes: 3,
    publishedAt: '2026-03-05',
  },
  {
    id: '5',
    slug: 'caring-for-gold-jewelry',
    title: 'How to Keep Your Gold Jewelry Radiant for Years',
    excerpt:
      'Gold jewelry is an investment. With the right care routine — proper storage, gentle cleaning, and knowing when to visit a professional — your pieces will last a lifetime.',
    category: 'style-tips',
    heroImageUrl: obliqueImg,
    author: { name: 'Mia Chen', avatarInitials: 'MC', avatarColor: 'bg-rose-200', title: 'Stylist' },
    tags: ['Gold Jewelry', 'Care Tips', 'Maintenance'],
    readTimeMinutes: 5,
    publishedAt: '2026-03-08',
  },
  {
    id: '6',
    slug: 'eclipse-earrings-story',
    title: 'Eclipse Earrings: The Design Story Behind Our Best-Seller',
    excerpt:
      'The Eclipse Earring started as a single sketch of a solar eclipse at dawn. Discover how our design team transformed a celestial moment into one of our most iconic silhouettes.',
    category: 'collections',
    heroImageUrl: earringsImg,
    author: { name: 'Sophie Laurent', avatarInitials: 'SL', avatarColor: 'bg-amber-200', title: 'Creative Director' },
    tags: ['Design Story', 'Earrings', 'Best-Seller'],
    readTimeMinutes: 4,
    publishedAt: '2026-01-20',
  },
  {
    id: '7',
    slug: 'summer-jewelry-guide-2026',
    title: 'Your Summer 2026 Jewelry Wardrobe: What to Wear & When',
    excerpt:
      "From beach-side bangles to rooftop-dinner necklaces, we've curated the ultimate guide to dressing your jewels through every summer occasion.",
    category: 'style-tips',
    heroImageUrl: heroImg,
    author: { name: 'Mia Chen', avatarInitials: 'MC', avatarColor: 'bg-rose-200', title: 'Stylist' },
    tags: ['Summer 2026', 'Style Guide', 'Seasonal'],
    readTimeMinutes: 5,
    publishedAt: '2026-01-10',
  },
  {
    id: '8',
    slug: 'sustainable-sourcing',
    title: 'Our Promise: Ethically Sourced Gold & Responsible Gemstones',
    excerpt:
      'Linea Jewelry is committed to transparency at every stage of our supply chain. Learn how we source conflict-free gold and partner with certified gemstone suppliers.',
    category: 'behind-the-scenes',
    heroImageUrl: circularImg,
    author: { name: 'Thu Nguyen', avatarInitials: 'TN', avatarColor: 'bg-sky-200', title: 'Lead Artisan' },
    tags: ['Sustainability', 'Ethical Sourcing', 'Brand Values'],
    readTimeMinutes: 7,
    publishedAt: '2026-01-05',
  },
  {
    id: '9',
    slug: 'tet-holiday-collection-launch',
    title: 'Lunar New Year Launch: The Linea Tết Limited Edition',
    excerpt:
      'Celebrating the Year of the Snake with a limited-edition capsule collection inspired by Vietnamese lacquerware, folklore motifs, and the vibrant spirit of Tết.',
    category: 'events',
    heroImageUrl: lintelImg,
    author: { name: 'Linh Tran', avatarInitials: 'LT', avatarColor: 'bg-violet-200', title: 'Events Manager' },
    tags: ['Lunar New Year', 'Limited Edition', 'Events'],
    readTimeMinutes: 3,
    publishedAt: '2026-01-25',
  },
];

const CATEGORY_LABELS: Record<string, string> = {
  all: 'All',
  collections: 'Collections',
  'style-tips': 'Style Tips',
  'behind-the-scenes': 'Behind the Scenes',
  events: 'Events',
};

const TABS = ['all', 'collections', 'style-tips', 'behind-the-scenes', 'events'];

const PAGE_SIZE = 9;

function formatDate(iso: string) {
  return new Intl.DateTimeFormat('en-US', { year: 'numeric', month: 'long', day: 'numeric' }).format(new Date(iso));
}

function ArticleCard({ post }: { post: BlogPost }) {
  return (
    <Link to={`/blog/${post.slug}`} className="group block">
      <Card className="rounded-2xl overflow-hidden border border-border shadow-sm hover:shadow-lg transition-shadow duration-300 h-full flex flex-col">
        <div className="aspect-video overflow-hidden">
          <img
            src={post.heroImageUrl}
            alt={post.title}
            className="w-full h-full object-cover group-hover:scale-105 transition-transform duration-500"
          />
        </div>
        <CardContent className="p-5 flex flex-col gap-3 flex-1">
          <Badge variant="outline" className="w-fit text-xs border-[hsl(var(--gold))] text-[hsl(var(--gold))]">
            {CATEGORY_LABELS[post.category]}
          </Badge>
          <h3 className="font-serif text-lg font-semibold text-foreground line-clamp-2 leading-snug">
            {post.title}
          </h3>
          <p className="text-sm text-muted-foreground line-clamp-2 leading-relaxed flex-1">
            {post.excerpt}
          </p>
          <div className="flex items-center gap-2 mt-auto pt-2 border-t border-border">
            <div
              className={`w-6 h-6 rounded-full flex items-center justify-center text-[10px] font-bold text-foreground ${post.author.avatarColor}`}
            >
              {post.author.avatarInitials}
            </div>
            <span className="text-xs text-muted-foreground">
              {post.author.name} · {formatDate(post.publishedAt)} · {post.readTimeMinutes} min read
            </span>
          </div>
        </CardContent>
      </Card>
    </Link>
  );
}

export default function Blog() {
  const [activeCategory, setActiveCategory] = useState('all');
  const [currentPage, setCurrentPage] = useState(1);
  const navigate = useNavigate();

  const featured = MOCK_POSTS.find((p) => p.isFeatured) ?? MOCK_POSTS[0];

  const filtered = useMemo(() => {
    const base = activeCategory === 'all' ? MOCK_POSTS : MOCK_POSTS.filter((p) => p.category === activeCategory);
    return base.filter((p) => p.id !== featured.id);
  }, [activeCategory, featured.id]);

  const totalPages = Math.max(1, Math.ceil(filtered.length / PAGE_SIZE));
  const paginated = filtered.slice((currentPage - 1) * PAGE_SIZE, currentPage * PAGE_SIZE);

  const handleCategoryChange = (cat: string) => {
    setActiveCategory(cat);
    setCurrentPage(1);
  };

  return (
    <div className="min-h-screen bg-background">
      <Header />

      {/* Page header */}
      <section className="bg-[#FDF8F0] py-16 text-center px-4">
        <h1 className="font-serif text-4xl md:text-5xl font-light text-foreground mb-3">Journal</h1>
        <p className="text-muted-foreground text-lg">Stories, style tips, and behind-the-scenes moments</p>
      </section>

      <div className="max-w-7xl mx-auto px-4 md:px-8 py-10">
        {/* Category filter */}
        <div className="flex flex-wrap gap-2 mb-10 justify-center">
          {TABS.map((cat) => (
            <button
              key={cat}
              onClick={() => handleCategoryChange(cat)}
              className={`px-5 py-2 rounded-full text-sm font-medium border transition-all ${
                activeCategory === cat
                  ? 'bg-[hsl(var(--gold))] text-white border-[hsl(var(--gold))]'
                  : 'bg-transparent text-foreground border-border hover:border-[hsl(var(--gold))] hover:text-[hsl(var(--gold))]'
              }`}
            >
              {CATEGORY_LABELS[cat]}
            </button>
          ))}
        </div>

        {/* Featured article */}
        {(activeCategory === 'all' || activeCategory === featured.category) && (
          <Link to={`/blog/${featured.slug}`} className="group block mb-12">
            <Card className="rounded-2xl overflow-hidden border border-border shadow-sm hover:shadow-lg transition-shadow duration-300">
              <div className="flex flex-col md:flex-row">
                <div className="md:w-3/5 aspect-video md:aspect-auto overflow-hidden">
                  <img
                    src={featured.heroImageUrl}
                    alt={featured.title}
                    className="w-full h-full object-cover group-hover:scale-105 transition-transform duration-500"
                  />
                </div>
                <div className="md:w-2/5 p-8 flex flex-col justify-center gap-4">
                  <div className="flex gap-2 flex-wrap">
                    <Badge className="bg-[hsl(var(--gold))] text-white border-0 text-xs">Featured</Badge>
                    <Badge variant="outline" className="text-xs border-[hsl(var(--gold))] text-[hsl(var(--gold))]">
                      {CATEGORY_LABELS[featured.category]}
                    </Badge>
                  </div>
                  <h2 className="font-serif text-2xl md:text-3xl font-semibold text-foreground leading-snug line-clamp-3">
                    {featured.title}
                  </h2>
                  <p className="text-muted-foreground leading-relaxed line-clamp-3">{featured.excerpt}</p>
                  <p className="text-xs text-muted-foreground">
                    {formatDate(featured.publishedAt)} · {featured.readTimeMinutes} min read
                  </p>
                  <span className="inline-flex items-center gap-1 text-sm font-medium text-[hsl(var(--gold))] group-hover:gap-2 transition-all">
                    Read More <ArrowRight className="h-4 w-4" />
                  </span>
                </div>
              </div>
            </Card>
          </Link>
        )}

        {/* Article grid */}
        {paginated.length > 0 ? (
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
            {paginated.map((post) => (
              <ArticleCard key={post.id} post={post} />
            ))}
          </div>
        ) : (
          <p className="text-center text-muted-foreground py-20">No articles in this category yet.</p>
        )}

        {/* Pagination */}
        {totalPages > 1 && (
          <div className="mt-12">
            <Pagination>
              <PaginationContent>
                <PaginationItem>
                  <PaginationPrevious
                    href="#"
                    onClick={(e) => { e.preventDefault(); setCurrentPage((p) => Math.max(1, p - 1)); }}
                    className={currentPage === 1 ? 'pointer-events-none opacity-50' : ''}
                  />
                </PaginationItem>
                {Array.from({ length: totalPages }, (_, i) => i + 1).map((page) => (
                  <PaginationItem key={page}>
                    <PaginationLink
                      href="#"
                      isActive={page === currentPage}
                      onClick={(e) => { e.preventDefault(); setCurrentPage(page); }}
                    >
                      {page}
                    </PaginationLink>
                  </PaginationItem>
                ))}
                <PaginationItem>
                  <PaginationNext
                    href="#"
                    onClick={(e) => { e.preventDefault(); setCurrentPage((p) => Math.min(totalPages, p + 1)); }}
                    className={currentPage === totalPages ? 'pointer-events-none opacity-50' : ''}
                  />
                </PaginationItem>
              </PaginationContent>
            </Pagination>
          </div>
        )}
      </div>

      <Footer />
    </div>
  );
}
