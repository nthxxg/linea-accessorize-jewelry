import { useState, useEffect } from 'react';
import { useQuery } from '@tanstack/react-query';
import XIcon from 'lucide-react/dist/esm/icons/x';
import { orderService } from '@/services/orderService';

const STORAGE_KEY = 'linea-ann-bar-dismissed';

const STATIC_MESSAGES = [
  'Miễn phí vận chuyển cho đơn hàng từ 2.000.000₫',
  'Đổi trả miễn phí trong 7 ngày',
];

export default function AnnouncementBar() {
  const [dismissed, setDismissed] = useState(() =>
    typeof window !== 'undefined' && localStorage.getItem(STORAGE_KEY) === 'true'
  );
  const [index, setIndex] = useState(0);

  const { data: vouchers } = useQuery({
    queryKey: ['publicVouchers'],
    queryFn: () => orderService.getPublicVouchers(),
    staleTime: 5 * 60 * 1000,
  });

  const promoVoucher = vouchers?.find(
    (v) => v.type === 'PERCENTAGE' || v.type === 'FIXED_AMOUNT'
  );

  const messages = promoVoucher
    ? [
        STATIC_MESSAGES[0],
        `Mã ${promoVoucher.code} — Giảm ${promoVoucher.type === 'PERCENTAGE' ? `${promoVoucher.value}%` : `${Number(promoVoucher.value).toLocaleString('vi-VN')}₫`} cho đơn hàng`,
        STATIC_MESSAGES[1],
      ]
    : STATIC_MESSAGES;

  useEffect(() => {
    if (dismissed || messages.length <= 1) return;
    const id = setInterval(() => {
      setIndex((prev) => (prev + 1) % messages.length);
    }, 4000);
    return () => clearInterval(id);
  }, [dismissed, messages.length]);

  const handleDismiss = () => {
    setDismissed(true);
    localStorage.setItem(STORAGE_KEY, 'true');
  };

  if (dismissed) return null;

  return (
    <div className="bg-foreground text-primary-foreground w-full relative">
      <div className="max-w-5xl mx-auto px-4 py-2 flex items-center justify-center min-h-[36px]">
        <p className="text-xs tracking-wide text-center transition-all duration-300">
          {messages[index]}
        </p>
        <button
          onClick={handleDismiss}
          aria-label="Đóng thông báo"
          className="absolute right-4 top-1/2 -translate-y-1/2 opacity-50 hover:opacity-100 transition-opacity"
        >
          <XIcon size={14} />
        </button>
      </div>
    </div>
  );
}
