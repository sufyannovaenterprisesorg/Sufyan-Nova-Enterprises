import {
  CheckCircle2,
  Lock,
  ShoppingBag,
  Tag,
  Trash2,
  X,
} from 'lucide-react';
import { useEffect, useMemo, useState } from 'react';
import { DEFAULT_COUPONS } from '../data/defaultCourses';
import { lookupActivePromoCoupon } from '../services/marketplaceService';
import type {
  CartItem,
  EnrollmentPaymentMethod,
  PromoCoupon,
} from '../types';
import { calculateCartTotals } from '../utils/commerce';

interface CartDrawerProps {
  isOpen: boolean;
  onClose: () => void;
  items: CartItem[];
  onRemoveItem: (id: string) => void;
  onClearCart: () => void;
  isSignedIn: boolean;
  isRestricted: boolean;
  onRequestAuth: (reason: string) => void;
  onCheckoutComplete: (params: {
    coupon: PromoCoupon | null;
    applyFeeWaiver: boolean;
    paymentMethod: EnrollmentPaymentMethod;
    receiptNote: string;
  }) => Promise<void>;
}

export function CartDrawer({
  isOpen,
  onClose,
  items,
  onRemoveItem,
  isSignedIn,
  isRestricted,
  onRequestAuth,
  onCheckoutComplete,
}: CartDrawerProps) {
  const [couponInput, setCouponInput] = useState('');
  const [appliedCoupon, setAppliedCoupon] = useState<PromoCoupon | null>(null);
  const [couponMessage, setCouponMessage] = useState<string | null>(null);
  const [applyingCoupon, setApplyingCoupon] = useState(false);

  const [applyFeeWaiver, setApplyFeeWaiver] = useState(false);
  const [paymentMethod, setPaymentMethod] =
    useState<EnrollmentPaymentMethod>('Direct Checkout');
  const [receiptNote, setReceiptNote] = useState('');
  const [checkingOut, setCheckingOut] = useState(false);
  const [checkoutError, setCheckoutError] = useState<string | null>(null);

  useEffect(() => {
    if (!isOpen) {
      return;
    }
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        onClose();
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [isOpen, onClose]);

  const summary = useMemo(
    () => calculateCartTotals(items, appliedCoupon, applyFeeWaiver),
    [items, appliedCoupon, applyFeeWaiver],
  );

  const anyWaivable = items.some((i) => i.feeWaiverAvailable);

  const handleApplyCoupon = async () => {
    const code = couponInput.trim().toUpperCase();
    if (!code) {
      setCouponMessage('Enter a promo code first (e.g. NOVA25 or SCHOLAR50).');
      return;
    }

    setApplyingCoupon(true);
    setCouponMessage(null);
    try {
      // Check Firestore active coupons first when signed in, falling back cleanly to starter coupons
      let found: PromoCoupon | null = null;
      if (isSignedIn) {
        found = await lookupActivePromoCoupon(code);
      }
      if (!found) {
        found =
          DEFAULT_COUPONS.find((c) => c.code === code && c.active) ?? null;
      }

      if (!found) {
        setAppliedCoupon(null);
        setCouponMessage(`Code "${code}" is invalid or inactive.`);
        return;
      }

      setAppliedCoupon(found);
      setApplyFeeWaiver(false);
      setCouponMessage(
        `${found.code} applied: ${found.discountPercent}% off (${found.appliesTo}).`,
      );
    } finally {
      setApplyingCoupon(false);
    }
  };

  const handleCheckout = async () => {
    if (items.length === 0) {
      return;
    }
    if (!isSignedIn) {
      onRequestAuth(
        'Sign up or log in to complete enrollment and unlock your Study Vault & AI Mock Exams.',
      );
      return;
    }
    if (isRestricted) {
      setCheckoutError(
        'Your account is currently restricted from making new enrollments.',
      );
      return;
    }

    setCheckoutError(null);
    setCheckingOut(true);
    try {
      await onCheckoutComplete({
        coupon: appliedCoupon,
        applyFeeWaiver,
        paymentMethod: applyFeeWaiver ? 'Scholarship Fee Waiver' : paymentMethod,
        receiptNote,
      });
      setAppliedCoupon(null);
      setCouponInput('');
      setCouponMessage(null);
      setApplyFeeWaiver(false);
      setReceiptNote('');
    } catch (error) {
      setCheckoutError(
        error instanceof Error
          ? error.message
          : 'Checkout failed. Please try again.',
      );
    } finally {
      setCheckingOut(false);
    }
  };

  if (!isOpen) {
    return null;
  }

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-label="Shopping cart and checkout"
      className="fixed inset-0 z-50 flex justify-end bg-[#0F172A]/60 backdrop-blur-xs"
      onClick={onClose}
    >
      <aside
        className="flex h-full w-full max-w-md flex-col border-l border-[#E5E2DC] bg-white shadow-2xl dark:border-slate-800 dark:bg-[#111C2D]"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="flex items-center justify-between border-b border-[#E5E2DC] px-6 py-4 dark:border-slate-800">
          <div className="flex items-center gap-2">
            <ShoppingBag
              className="h-4 w-4 text-[var(--accent-primary)]"
              aria-hidden="true"
            />
            <h2 className="font-editorial text-lg font-semibold text-[#0F172A] dark:text-white">
              Your Enrollment Cart ({items.length})
            </h2>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close cart drawer"
            className="rounded-lg border border-[#E5E2DC] p-1.5 text-[#64748B] hover:bg-[#F8F7F4] dark:border-slate-700 dark:hover:bg-slate-800"
          >
            <X className="h-4 w-4" aria-hidden="true" />
          </button>
        </div>

        <div className="flex-1 space-y-5 overflow-y-auto p-6">
          {items.length === 0 ? (
            <div className="rounded-xl border border-dashed border-[#E5E2DC] p-8 text-center dark:border-slate-700">
              <p className="text-sm font-medium text-[#475569] dark:text-slate-300">
                Your cart is empty.
              </p>
              <p className="mt-1 text-xs text-[#64748B] dark:text-slate-400">
                Browse IELTS, DET, SAT, Admissions, or Research courses to get started.
              </p>
            </div>
          ) : (
            <>
              <ul className="space-y-3">
                {items.map((item) => (
                  <li
                    key={item.id}
                    className="flex items-start justify-between gap-3 rounded-xl border border-[#E5E2DC] bg-[#F8F7F4] p-3.5 dark:border-slate-800 dark:bg-[#0B111E]"
                  >
                    <div>
                      <div className="font-mono text-[10px] font-semibold uppercase tracking-wider text-[var(--accent-primary)]">
                        {item.kind} · {item.category}
                      </div>
                      <div className="mt-0.5 text-sm font-semibold text-[#0F172A] dark:text-white">
                        {item.title}
                      </div>
                      <div className="mt-0.5 text-[11px] text-[#64748B] dark:text-slate-400">
                        {item.subtitle}
                      </div>
                    </div>
                    <div className="flex flex-col items-end gap-2">
                      <span className="font-mono text-sm font-bold tabular-nums text-[#0F172A] dark:text-white">
                        ${item.priceUsd}
                      </span>
                      <button
                        type="button"
                        onClick={() => onRemoveItem(item.id)}
                        aria-label={`Remove ${item.title}`}
                        className="text-xs text-[#64748B] hover:text-red-600"
                      >
                        <Trash2 className="h-3.5 w-3.5" aria-hidden="true" />
                      </button>
                    </div>
                  </li>
                ))}
              </ul>

              {/* Promo Code Input */}
              <div className="rounded-xl border border-[#E5E2DC] p-4 dark:border-slate-800">
                <label
                  htmlFor="cart-promo-code"
                  className="flex items-center gap-1.5 font-mono text-[11px] font-semibold uppercase tracking-wider text-[#475569] dark:text-slate-300"
                >
                  <Tag className="h-3.5 w-3.5 text-[var(--accent-primary)]" aria-hidden="true" />
                  <span>Promo / Coupon Code</span>
                </label>
                <div className="mt-2 flex gap-2">
                  <input
                    id="cart-promo-code"
                    type="text"
                    value={couponInput}
                    onChange={(e) => setCouponInput(e.target.value.toUpperCase())}
                    placeholder="NOVA25 or SCHOLAR50"
                    className="flex-1 rounded-lg border border-[#E5E2DC] bg-[#F8F7F4] px-3 py-2 font-mono text-xs uppercase text-[#0F172A] dark:border-slate-700 dark:bg-[#0B111E] dark:text-white"
                  />
                  <button
                    type="button"
                    disabled={applyingCoupon}
                    onClick={() => void handleApplyCoupon()}
                    className="rounded-lg border border-[#E5E2DC] bg-white px-3.5 py-2 text-xs font-semibold text-[#0F172A] hover:bg-gray-50 dark:border-slate-700 dark:bg-slate-800 dark:text-white"
                  >
                    {applyingCoupon ? '...' : 'Apply'}
                  </button>
                </div>
                {couponMessage && (
                  <p className="mt-2 text-xs font-medium text-[var(--accent-primary)]">
                    {couponMessage}
                  </p>
                )}
              </div>

              {/* Scholarship Fee Waiver Option */}
              {anyWaivable && (
                <label className="flex cursor-pointer items-start gap-2.5 rounded-xl border border-[#E5E2DC] bg-[#F8F7F4] p-3.5 text-xs dark:border-slate-800 dark:bg-[#0B111E]">
                  <input
                    type="checkbox"
                    checked={applyFeeWaiver}
                    onChange={(e) => setApplyFeeWaiver(e.target.checked)}
                    className="mt-0.5 accent-[var(--accent-primary)]"
                  />
                  <span>
                    <strong className="block text-[#0F172A] dark:text-white">
                      Apply Scholarship Fee Waiver ($0)
                    </strong>
                    <span className="text-[#64748B] dark:text-slate-400">
                      Available for rural and under-resourced students who need equitable access.
                    </span>
                  </span>
                </label>
              )}

              {/* Checkout Method & Optional Receipt Note */}
              {!applyFeeWaiver && (
                <div className="space-y-3">
                  <div>
                    <label
                      htmlFor="cart-payment-method"
                      className="block text-xs font-semibold text-[#0F172A] dark:text-slate-200"
                    >
                      Payment / Verification Mode
                    </label>
                    <select
                      id="cart-payment-method"
                      value={paymentMethod}
                      onChange={(e) =>
                        setPaymentMethod(e.target.value as EnrollmentPaymentMethod)
                      }
                      className="mt-1 w-full rounded-lg border border-[#E5E2DC] bg-[#F8F7F4] px-3 py-2 text-xs text-[#0F172A] dark:border-slate-700 dark:bg-[#0B111E] dark:text-white"
                    >
                      <option value="Direct Checkout">
                        Instant Test Checkout (Unlock Immediately)
                      </option>
                      <option value="Card / Payment Link">
                        Card / Online Payment Link
                      </option>
                      <option value="Bank Transfer / JazzCash">
                        Bank Transfer / JazzCash Receipt
                      </option>
                    </select>
                  </div>

                  <div>
                    <label
                      htmlFor="cart-receipt-note"
                      className="block text-xs font-semibold text-[#0F172A] dark:text-slate-200"
                    >
                      Receipt Reference or Goal Note (Optional)
                    </label>
                    <input
                      id="cart-receipt-note"
                      type="text"
                      value={receiptNote}
                      onChange={(e) => setReceiptNote(e.target.value)}
                      placeholder="e.g. Exam target date or transfer ref"
                      className="mt-1 w-full rounded-lg border border-[#E5E2DC] bg-[#F8F7F4] px-3 py-2 text-xs text-[#0F172A] dark:border-slate-700 dark:bg-[#0B111E] dark:text-white"
                    />
                  </div>
                </div>
              )}
            </>
          )}
        </div>

        {items.length > 0 && (
          <div className="border-t border-[#E5E2DC] bg-[#F8F7F4] p-6 dark:border-slate-800 dark:bg-[#0B111E]">
            <div className="space-y-1.5 text-xs">
              <div className="flex justify-between text-[#475569] dark:text-slate-400">
                <span>Subtotal</span>
                <span className="font-mono tabular-nums">${summary.baseSubtotal}</span>
              </div>
              {summary.couponDiscountAmount > 0 && (
                <div className="flex justify-between text-emerald-700 dark:text-emerald-400">
                  <span>Promo ({summary.appliedCouponCode})</span>
                  <span className="font-mono tabular-nums">
                    -${summary.couponDiscountAmount}
                  </span>
                </div>
              )}
              {summary.feeWaiverDiscountAmount > 0 && (
                <div className="flex justify-between text-emerald-700 dark:text-emerald-400">
                  <span>Scholarship Fee Waiver</span>
                  <span className="font-mono tabular-nums">
                    -${summary.feeWaiverDiscountAmount}
                  </span>
                </div>
              )}
              <div className="flex justify-between border-t border-[#E5E2DC] pt-2 text-sm font-bold text-[#0F172A] dark:border-slate-800 dark:text-white">
                <span>Total Due</span>
                <span className="font-mono text-lg tabular-nums">
                  ${summary.finalTotal}
                </span>
              </div>
            </div>

            {checkoutError && (
              <p
                role="alert"
                className="mt-3 rounded-lg border border-red-200 bg-red-50 px-3 py-2 text-xs font-medium text-red-700 dark:border-red-900/50 dark:bg-red-950/30 dark:text-red-300"
              >
                {checkoutError}
              </p>
            )}

            <button
              type="button"
              disabled={checkingOut}
              onClick={() => void handleCheckout()}
              className="cta-tactile mt-4 inline-flex w-full items-center justify-center gap-2 rounded-lg bg-[var(--accent-primary)] px-5 py-3 text-sm font-semibold text-white hover:bg-[var(--accent-primary-hover)] disabled:opacity-60"
            >
              {isSignedIn ? (
                <CheckCircle2 className="h-4 w-4" aria-hidden="true" />
              ) : (
                <Lock className="h-4 w-4" aria-hidden="true" />
              )}
              <span>
                {!isSignedIn
                  ? 'Sign Up / Log In to Enroll'
                  : checkingOut
                    ? 'Unlocking Dashboard...'
                    : 'Complete Checkout & Unlock Vault'}
              </span>
            </button>
          </div>
        )}
      </aside>
    </div>
  );
}
