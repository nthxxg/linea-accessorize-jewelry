/* eslint-disable react/no-unescaped-entities */
import Header from '@/components/header/Header';
import Footer from '@/components/footer/Footer';
import AboutSidebar from '@/components/about/AboutSidebar';
import PageHeader from '@/components/about/PageHeader';
import {
  ShoppingBag, Search, Heart, CreditCard, Gift,
  Wallet, Banknote, Smartphone, Truck, RotateCcw, Sparkles
} from 'lucide-react';
import { Card, CardContent } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import {
  Table, TableBody, TableCell, TableHead, TableHeader, TableRow
} from '@/components/ui/table';
import {
  Accordion, AccordionContent, AccordionItem, AccordionTrigger
} from '@/components/ui/accordion';

const STEPS = [
  {
    number: 1,
    icon: Search,
    title: 'Browse & Discover',
    description: 'Explore our collections by category, material, or style.',
  },
  {
    number: 2,
    icon: Heart,
    title: 'Select & Customize',
    description: 'Choose your size, add to cart or save to wishlist.',
  },
  {
    number: 3,
    icon: CreditCard,
    title: 'Secure Checkout',
    description: 'Complete your order with our secure payment options.',
  },
  {
    number: 4,
    icon: Gift,
    title: 'Enjoy & Share',
    description: 'Receive your jewelry beautifully packaged and ready to wear.',
  },
];

const PAYMENT_OPTIONS = [
  {
    icon: Banknote,
    title: 'Cash on Delivery (COD)',
    description: 'Pay when your order arrives. Available nationwide.',
  },
  {
    icon: Smartphone,
    title: 'VNPay',
    description: 'Pay via VNPay e-wallet or linked bank account. Instant confirmation.',
  },
  {
    icon: CreditCard,
    title: 'Credit / Debit Card',
    description: 'Visa, Mastercard accepted. Secured by Stripe.',
  },
];

const SHIPPING_ROWS = [
  { method: 'Standard', time: '3–5 business days', cost: '₫30,000', freeOver: 'Orders over ₫500,000' },
  { method: 'Express', time: '1–2 business days', cost: '₫60,000', freeOver: 'Orders over ₫1,000,000' },
  { method: 'Same Day (HCMC only)', time: 'Same day', cost: '₫100,000', freeOver: '—' },
];

const RETURN_POLICIES = [
  '30-day return window for unworn items with original packaging',
  'Free returns via our prepaid shipping label',
  'Exchanges available for different sizes on the same product',
  'Refunds processed within 5–7 business days to original payment method',
  'Custom / engraved items are non-returnable',
];

const CARE_TIPS = [
  {
    value: 'storing',
    trigger: 'Storing Your Jewelry',
    content:
      'Keep pieces in individual soft pouches or the original Linea gift box. Store away from direct sunlight and humidity to prevent tarnishing. Avoid piling jewelry together as this can cause scratches.',
  },
  {
    value: 'cleaning-gold',
    trigger: 'Cleaning Gold Jewelry',
    content:
      'Use warm water with mild soap and a soft-bristled brush to gently clean gold pieces. Rinse thoroughly and pat dry with a lint-free cloth. Avoid harsh chemicals, bleach, or abrasive materials.',
  },
  {
    value: 'caring-silver',
    trigger: 'Caring for Silver Pieces',
    content:
      'Polish with a dedicated silver cloth regularly to maintain shine and prevent tarnish. Store in anti-tarnish bags when not in use. Avoid exposure to perfumes, hairsprays, and household cleaning products.',
  },
  {
    value: 'avoiding-damage',
    trigger: 'Avoiding Damage',
    content:
      'Remove jewelry before swimming, showering, or exercising. Chlorine and saltwater can damage metals and gemstone settings. Put jewelry on last after applying perfume, lotion, or hairspray.',
  },
  {
    value: 'professional-care',
    trigger: 'When to Seek Professional Care',
    content:
      'If a stone becomes loose, a clasp breaks, or a piece shows significant tarnishing that home polishing cannot remedy, bring it to a professional jeweler. Annual cleaning and inspection is recommended for heirloom-quality pieces.',
  },
];

const SectionHeading = ({
  icon: Icon,
  title,
}: {
  icon: React.ElementType;
  title: string;
}) => (
  <div className="flex items-center gap-3 mb-8">
    <Icon className="h-6 w-6 text-[hsl(var(--gold))]" strokeWidth={1.5} />
    <h2 className="font-serif text-2xl md:text-3xl font-light text-foreground">{title}</h2>
  </div>
);

const ShoppingGuide = () => {
  return (
    <div className="min-h-screen bg-background">
      <Header />
      <div className="flex max-w-7xl mx-auto">
        {/* Sidebar */}
        <div className="hidden lg:block shrink-0">
          <AboutSidebar />
        </div>

        {/* Main content */}
        <main className="flex-1 px-6 lg:px-10 py-12 space-y-16">
          <PageHeader
            title="Shopping Guide"
            subtitle="Everything you need to know to shop with confidence."
          />

          {/* ── Section 1: How to Shop ── */}
          <section>
            <SectionHeading icon={ShoppingBag} title="How to Shop" />
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-6">
              {STEPS.map((step) => {
                const Icon = step.icon;
                return (
                  <Card key={step.number} className="rounded-2xl shadow-sm border border-border">
                    <CardContent className="p-6 flex flex-col gap-4">
                      {/* Gold circle with step number */}
                      <div className="flex items-center gap-4">
                        <div className="w-12 h-12 rounded-full bg-[hsl(var(--gold))] flex items-center justify-center shrink-0">
                          <span className="text-white font-bold text-lg leading-none">{step.number}</span>
                        </div>
                        <Icon className="h-6 w-6 text-[hsl(var(--gold))]" strokeWidth={1.5} />
                      </div>
                      <div>
                        <p className="font-semibold text-foreground mb-1">{step.title}</p>
                        <p className="text-sm text-muted-foreground leading-relaxed">{step.description}</p>
                      </div>
                    </CardContent>
                  </Card>
                );
              })}
            </div>
          </section>

          {/* ── Section 2: Payment Options ── */}
          <section>
            <SectionHeading icon={Wallet} title="Payment Options" />
            <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
              {PAYMENT_OPTIONS.map((opt) => {
                const Icon = opt.icon;
                return (
                  <Card key={opt.title} className="rounded-2xl shadow-sm border border-border">
                    <CardContent className="p-6 flex flex-col gap-3">
                      <Icon className="h-8 w-8 text-[hsl(var(--gold))]" strokeWidth={1.5} />
                      <p className="font-semibold text-foreground">{opt.title}</p>
                      <p className="text-sm text-muted-foreground leading-relaxed flex-1">{opt.description}</p>
                      <Badge
                        variant="outline"
                        className="w-fit text-xs border-green-500 text-green-600"
                      >
                        Available
                      </Badge>
                    </CardContent>
                  </Card>
                );
              })}
            </div>
          </section>

          {/* ── Section 3: Shipping Information ── */}
          <section>
            <SectionHeading icon={Truck} title="Shipping Information" />
            <Card className="rounded-xl border border-border overflow-hidden shadow-sm">
              <Table>
                <TableHeader>
                  <TableRow>
                    <TableHead className="font-semibold text-foreground">Method</TableHead>
                    <TableHead className="font-semibold text-foreground">Delivery Time</TableHead>
                    <TableHead className="font-semibold text-foreground">Cost</TableHead>
                    <TableHead className="font-semibold text-foreground">Free Shipping</TableHead>
                  </TableRow>
                </TableHeader>
                <TableBody>
                  {SHIPPING_ROWS.map((row) => (
                    <TableRow key={row.method}>
                      <TableCell className="font-medium">{row.method}</TableCell>
                      <TableCell className="text-muted-foreground">{row.time}</TableCell>
                      <TableCell className="text-muted-foreground">{row.cost}</TableCell>
                      <TableCell className="text-muted-foreground">{row.freeOver}</TableCell>
                    </TableRow>
                  ))}
                </TableBody>
              </Table>
            </Card>
            <p className="mt-3 text-sm text-muted-foreground italic">
              All orders are carefully packaged in our signature gift box.
            </p>
          </section>

          {/* ── Section 4: Returns & Exchanges ── */}
          <section>
            <SectionHeading icon={RotateCcw} title="Returns & Exchanges" />
            <Card className="rounded-2xl shadow-sm border border-border bg-[#FDF8F0]">
              <CardContent className="p-6 md:p-8">
                <ul className="space-y-3">
                  {RETURN_POLICIES.map((policy) => (
                    <li key={policy} className="flex items-start gap-3 text-sm text-foreground leading-relaxed">
                      <span className="mt-0.5 text-[hsl(var(--gold))] font-bold text-base leading-none shrink-0">•</span>
                      <span>{policy}</span>
                    </li>
                  ))}
                </ul>
              </CardContent>
            </Card>
          </section>

          {/* ── Section 5: Jewelry Care Tips ── */}
          <section>
            <SectionHeading icon={Sparkles} title="Care Tips" />
            <Accordion type="multiple" className="space-y-2">
              {CARE_TIPS.map((tip) => (
                <AccordionItem
                  key={tip.value}
                  value={tip.value}
                  className="rounded-xl border border-border px-5 data-[state=open]:border-l-4 data-[state=open]:border-l-[hsl(var(--gold))] transition-all"
                >
                  <AccordionTrigger className="font-medium text-foreground hover:no-underline py-4">
                    {tip.trigger}
                  </AccordionTrigger>
                  <AccordionContent className="text-muted-foreground leading-relaxed pb-5">
                    {tip.content}
                  </AccordionContent>
                </AccordionItem>
              ))}
            </Accordion>
          </section>
        </main>
      </div>
      <Footer />
    </div>
  );
};

export default ShoppingGuide;
