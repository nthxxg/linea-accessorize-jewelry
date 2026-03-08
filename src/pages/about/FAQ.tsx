import { useState, useMemo } from "react";
import { Search, X, Truck, Gem, CreditCard, User } from "lucide-react";
import { Header } from "@/components/header/Header";
import { Footer } from "@/components/footer/Footer";
import AboutSidebar from "@/components/about/AboutSidebar";
import { Input } from "@/components/ui/input";
import {
  Accordion,
  AccordionContent,
  AccordionItem,
  AccordionTrigger,
} from "@/components/ui/accordion";
import { cn } from "@/lib/utils";

// ── FAQ Data ──────────────────────────────────────────────────────────────────

type CategoryId = "orders" | "products" | "payments" | "account";

interface FaqItem {
  id: string;
  question: string;
  answer: string;
}

interface FaqCategory {
  id: CategoryId;
  label: string;
  icon: React.ElementType;
  items: FaqItem[];
}

const FAQ_CATEGORIES: FaqCategory[] = [
  {
    id: "orders",
    label: "Orders & Shipping",
    icon: Truck,
    items: [
      {
        id: "orders-1",
        question: "How long does delivery take?",
        answer:
          "Standard delivery takes 3–5 business days within Vietnam. Express delivery (1–2 business days) is available for an additional fee. Delivery times may vary during peak seasons or public holidays.",
      },
      {
        id: "orders-2",
        question: "Can I track my order?",
        answer:
          "Yes, once your order ships you will receive an email with a tracking number and a link to follow your package in real time. You can also view order status from My Orders in your account dashboard.",
      },
      {
        id: "orders-3",
        question: "Do you ship internationally?",
        answer:
          "Currently we ship within Vietnam only. We are working on expanding our international shipping options — stay tuned for updates by subscribing to our newsletter.",
      },
      {
        id: "orders-4",
        question: "What if my order is delayed?",
        answer:
          "If your order hasn't arrived within the estimated timeframe, please contact our customer care team via email or live chat. We will investigate immediately and keep you updated throughout the process.",
      },
    ],
  },
  {
    id: "products",
    label: "Products & Materials",
    icon: Gem,
    items: [
      {
        id: "products-1",
        question: "What materials do you use?",
        answer:
          "We use 18K gold, sterling silver (925), and rose gold plating in our collections. All gemstones are ethically sourced and certified. Our pieces are nickel-free and safe for sensitive skin.",
      },
      {
        id: "products-2",
        question: "How do I find my ring size?",
        answer:
          "Visit our Size Guide page for detailed instructions on measuring your ring size at home, or use our printable ring sizer. You can also visit one of our stores for a professional fitting.",
      },
      {
        id: "products-3",
        question: "Are your products hypoallergenic?",
        answer:
          "Most of our pieces are crafted from hypoallergenic materials including sterling silver and 18K gold. We recommend avoiding pieces with brass or copper alloys if you have sensitive skin. Product descriptions specify the exact materials used.",
      },
      {
        id: "products-4",
        question: "Do you offer customization or engraving?",
        answer:
          "We offer engraving services on selected pieces such as bangles, pendants, and rings. You can add a personal message of up to 20 characters during checkout. Custom orders for bespoke designs are available — please contact us for details.",
      },
    ],
  },
  {
    id: "payments",
    label: "Payments",
    icon: CreditCard,
    items: [
      {
        id: "payments-1",
        question: "What payment methods do you accept?",
        answer:
          "We accept Cash on Delivery (COD), VNPay, bank transfer, and all major credit and debit cards (Visa, Mastercard). All online transactions are secured with SSL encryption.",
      },
      {
        id: "payments-2",
        question: "Is my payment information secure?",
        answer:
          "Absolutely. All transactions are encrypted using industry-standard SSL technology. We never store your full card details on our servers. Our payment processing is PCI DSS compliant.",
      },
      {
        id: "payments-3",
        question: "Can I pay in installments?",
        answer:
          "We currently do not offer installment payment plans. However, we plan to introduce buy-now-pay-later options in the near future. Subscribe to our newsletter to be notified when this feature launches.",
      },
      {
        id: "payments-4",
        question: "How do refunds work?",
        answer:
          "Refunds are processed within 5–7 business days after we receive and inspect your returned item. The refund will be credited back to your original payment method. For COD orders, refunds are made via bank transfer.",
      },
    ],
  },
  {
    id: "account",
    label: "Account & Returns",
    icon: User,
    items: [
      {
        id: "account-1",
        question: "How do I create an account?",
        answer:
          "Click 'Sign Up' in the top navigation bar and fill in your name, email address, and a password. You can also sign up quickly using your Google account. A verification email will be sent to confirm your address.",
      },
      {
        id: "account-2",
        question: "What is your return policy?",
        answer:
          "We accept returns within 30 days of delivery for items in their original, unworn condition with all original packaging. Custom-engraved items are non-returnable. Please initiate a return request from your Order Detail page.",
      },
      {
        id: "account-3",
        question: "How do I reset my password?",
        answer:
          "Click 'Forgot Password' on the Sign In page and enter your registered email address. You will receive a password reset link within a few minutes. If you don't see it, check your spam folder.",
      },
      {
        id: "account-4",
        question: "Can I delete my account?",
        answer:
          "To delete your account and all associated data, please contact our customer care team. We will process the deletion request within 7 business days in compliance with data privacy regulations.",
      },
      {
        id: "account-5",
        question: "How do I update my shipping address?",
        answer:
          "Go to My Account → My Addresses to add, edit, or remove shipping addresses. You can also set a default address for faster checkout. Address changes do not affect orders already placed.",
      },
    ],
  },
];

const ALL_TAB = { id: "all", label: "All" };
const TABS = [ALL_TAB, ...FAQ_CATEGORIES.map((c) => ({ id: c.id, label: c.label }))];

// ── Component ─────────────────────────────────────────────────────────────────

export default function FAQ() {
  const [searchQuery, setSearchQuery] = useState("");
  const [activeCategory, setActiveCategory] = useState<"all" | CategoryId>("all");

  const filtered = useMemo(() => {
    return FAQ_CATEGORIES.filter(
      (cat) => activeCategory === "all" || cat.id === activeCategory,
    )
      .map((cat) => ({
        ...cat,
        items: cat.items.filter(
          (item) =>
            !searchQuery ||
            item.question.toLowerCase().includes(searchQuery.toLowerCase()) ||
            item.answer.toLowerCase().includes(searchQuery.toLowerCase()),
        ),
      }))
      .filter((cat) => cat.items.length > 0);
  }, [searchQuery, activeCategory]);

  return (
    <div className="min-h-screen bg-background">
      <Header />

      <div className="flex max-w-7xl mx-auto">
        {/* Sidebar */}
        <div className="hidden lg:block shrink-0">
          <AboutSidebar />
        </div>

        {/* Main content */}
        <main className="flex-1 px-6 lg:px-10 py-12 min-w-0">
          {/* Page header */}
          <div className="mb-8">
            <h1 className="font-serif text-3xl text-foreground mb-2">
              Frequently Asked Questions
            </h1>
            <p className="text-muted-foreground text-sm">
              Find answers to common questions about our products and services
            </p>
          </div>

          {/* Search bar */}
          <div className="relative mb-4">
            <Search
              size={16}
              className="absolute left-3 top-1/2 -translate-y-1/2 text-muted-foreground pointer-events-none"
            />
            <Input
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              placeholder="Search questions..."
              className="pl-9 pr-9 rounded-xl h-11 focus-visible:ring-[hsl(var(--gold))]"
            />
            {searchQuery && (
              <button
                onClick={() => setSearchQuery("")}
                className="absolute right-3 top-1/2 -translate-y-1/2 text-muted-foreground hover:text-foreground transition-colors"
              >
                <X size={14} />
              </button>
            )}
          </div>

          {/* Category tabs */}
          <div className="flex gap-0.5 flex-wrap mb-8 border-b border-border">
            {TABS.map((tab) => {
              const isActive = activeCategory === tab.id;
              return (
                <button
                  key={tab.id}
                  onClick={() => setActiveCategory(tab.id as "all" | CategoryId)}
                  className={cn(
                    "px-4 py-2.5 text-sm transition-colors border-b-2 -mb-px whitespace-nowrap font-sans",
                    isActive
                      ? "border-[hsl(var(--gold))] text-[hsl(var(--gold))] font-medium"
                      : "border-transparent text-muted-foreground hover:text-foreground",
                  )}
                >
                  {tab.label}
                </button>
              );
            })}
          </div>

          {/* Accordion sections */}
          {filtered.length > 0 ? (
            filtered.map((cat) => {
              const Icon = cat.icon;
              return (
                <div key={cat.id} className="mb-10">
                  <div className="flex items-center gap-2.5 mb-5">
                    <Icon size={18} className="text-[hsl(var(--gold))] shrink-0" />
                    <h3 className="font-serif text-xl text-foreground">{cat.label}</h3>
                  </div>
                  <Accordion type="multiple" className="space-y-1">
                    {cat.items.map((item) => (
                      <AccordionItem
                        key={item.id}
                        value={item.id}
                        className="border rounded-xl px-4 data-[state=open]:border-l-4 data-[state=open]:border-l-[hsl(var(--gold))] data-[state=open]:pl-3 transition-all bg-card"
                      >
                        <AccordionTrigger className="text-left font-medium text-sm hover:no-underline py-4">
                          {item.question}
                        </AccordionTrigger>
                        <AccordionContent className="text-muted-foreground text-sm leading-relaxed pb-4">
                          {item.answer}
                        </AccordionContent>
                      </AccordionItem>
                    ))}
                  </Accordion>
                </div>
              );
            })
          ) : (
            <div className="text-center py-16">
              <p className="text-foreground font-medium">
                No questions match &ldquo;{searchQuery}&rdquo;
              </p>
              <p className="text-sm text-muted-foreground mt-1">
                Try different keywords or browse categories above
              </p>
            </div>
          )}
        </main>
      </div>

      <Footer />
    </div>
  );
}
