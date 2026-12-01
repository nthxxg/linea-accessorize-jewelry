import { useState } from 'react';
import { Link } from 'react-router-dom';
import CheckIcon from 'lucide-react/dist/esm/icons/check';
import CopyIcon from 'lucide-react/dist/esm/icons/copy';
import { formatVND } from '@/lib/utils';
import type { VoucherType } from '@/types/api.types';

interface CouponCardProps {
  code: string;
  type: VoucherType;
  value: number;
  minOrderValue?: number | null;
  maxDiscount?: number | null;
  validTo: string;
}

function formatValue(type: VoucherType, value: number): string {
  if (type === 'PERCENTAGE') return `${value}%`;
  if (type === 'FIXED_AMOUNT') return `−${formatVND(value)}`;
  return 'FREE SHIP';
}

function formatTypeLabel(type: VoucherType): string {
  if (type === 'PERCENTAGE') return 'Phần trăm';
  if (type === 'FIXED_AMOUNT') return 'Cố định';
  return 'Vận chuyển';
}

function formatCondition(type: VoucherType, minOrderValue?: number | null, maxDiscount?: number | null): string {
  const parts: string[] = [];
  if (minOrderValue) parts.push(`Đơn từ ${formatVND(minOrderValue)}`);
  if (type === 'PERCENTAGE' && maxDiscount) parts.push(`Tối đa −${formatVND(maxDiscount)}`);
  if (type === 'FREE_SHIPPING' && !minOrderValue) return 'Không giới hạn giá trị đơn';
  return parts.join(' · ') || 'Không điều kiện';
}

export default function CouponCard({ code, type, value, minOrderValue, maxDiscount, validTo }: CouponCardProps) {
  const [copied, setCopied] = useState(false);

  const handleCopy = () => {
    navigator.clipboard.writeText(code);
    setCopied(true);
    setTimeout(() => setCopied(false), 2000);
  };

  const expiryDate = new Date(validTo).toLocaleDateString('vi-VN', {
    day: '2-digit',
    month: '2-digit',
    year: 'numeric',
  });

  return (
    <div className="border-dashed border border-border rounded-md overflow-hidden bg-card hover:border-foreground/30 hover:shadow-sm transition-all duration-150">
      {/* Top: value + condition */}
      <div className="px-4 pt-4 pb-3 border-b border-dashed border-border">
        <p className="text-[10px] uppercase tracking-widest text-muted-foreground mb-1">
          {formatTypeLabel(type)}
        </p>
        <p className="text-3xl font-bold tracking-tight leading-none">
          {formatValue(type, value)}
        </p>
        <p className="text-[11px] text-muted-foreground mt-1.5 leading-snug">
          {formatCondition(type, minOrderValue, maxDiscount)}
        </p>
      </div>

      {/* Bottom: code + actions */}
      <div className="px-4 py-3">
        <div className="flex items-center justify-between mb-2">
          <code className="text-[12px] font-semibold tracking-widest bg-muted border border-border rounded px-2 py-0.5 text-foreground">
            {code}
          </code>
          <button
            onClick={handleCopy}
            className="flex items-center gap-1 text-[11px] px-2.5 py-1 border border-border rounded bg-background hover:bg-muted transition-colors"
          >
            {copied ? (
              <>
                <CheckIcon size={11} />
                <span>Đã sao chép</span>
              </>
            ) : (
              <>
                <CopyIcon size={11} />
                <span>Sao chép</span>
              </>
            )}
          </button>
        </div>
        <p className="text-[10px] text-muted-foreground mb-3">Hết hạn {expiryDate}</p>
        <Link
          to="/danh-muc/cua-hang"
          className="block w-full text-center bg-foreground text-primary-foreground text-[11px] tracking-wide py-2 rounded hover:opacity-90 transition-opacity"
        >
          Mua ngay →
        </Link>
      </div>
    </div>
  );
}
