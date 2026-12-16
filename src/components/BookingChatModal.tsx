import { useEffect, useState, type FormEvent } from 'react';
import { CreditCard, Receipt, Send, ShieldAlert, Star, X } from 'lucide-react';
import type { Booking, ChatMessage, PaymentMethod, SafetyReport, UserProfile } from '../types/ruvyqo.ts';
import {
  payForBooking,
  sendBookingMessage,
  submitSafetyReport,
  submitTripReview,
  subscribeBookingMessages,
} from '../services/ruvyqoService.ts';

interface BookingChatModalProps {
  booking: Booking;
  currentUser: UserProfile;
  initialTab?: 'chat' | 'receipt' | 'rate' | 'report';
  onClose: () => void;
  onRefresh: () => void;
}

export function BookingChatModal({
  booking,
  currentUser,
  initialTab = 'chat',
  onClose,
  onRefresh,
}: BookingChatModalProps) {
  const [activeTab, setActiveTab] = useState<'chat' | 'receipt' | 'rate' | 'report'>(initialTab);
  const [messages, setMessages] = useState<ChatMessage[]>([]);
  const [msgText, setMsgText] = useState('');
  const [sending, setSending] = useState(false);

  const [rating, setRating] = useState(5);
  const [comment, setComment] = useState('');
  const [ratingBusy, setRatingBusy] = useState(false);
  const [ratingDone, setRatingDone] = useState(booking.ratingSubmitted);

  const [reportCategory, setReportCategory] = useState<SafetyReport['category']>('safety');
  const [reportDesc, setReportDesc] = useState('');
  const [reportBusy, setReportBusy] = useState(false);
  const [reportMsg, setReportMsg] = useState('');

  const [payBusy, setPayBusy] = useState(false);

  const role: 'passenger' | 'driver' = currentUser.uid === booking.driverId ? 'driver' : 'passenger';

  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose();
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [onClose]);

  useEffect(() => {
    const unsub = subscribeBookingMessages(booking.id, setMessages);
    return unsub;
  }, [booking.id]);

  const handleSend = async (e: FormEvent) => {
    e.preventDefault();
    if (!msgText.trim() || sending) return;
    setSending(true);
    try {
      await sendBookingMessage(booking.id, currentUser.uid, currentUser.fullName, role, msgText);
      setMsgText('');
    } finally {
      setSending(false);
    }
  };

  const handlePay = async (method: PaymentMethod) => {
    setPayBusy(true);
    try {
      await payForBooking(booking.id, method);
      onRefresh();
    } finally {
      setPayBusy(false);
    }
  };

  const handleReview = async (e: FormEvent) => {
    e.preventDefault();
    setRatingBusy(true);
    try {
      await submitTripReview(booking, currentUser.uid, currentUser.fullName, role, rating, comment);
      setRatingDone(true);
      onRefresh();
    } finally {
      setRatingBusy(false);
    }
  };

  const handleReport = async (e: FormEvent) => {
    e.preventDefault();
    if (reportDesc.trim().length < 5) return;
    setReportBusy(true);
    try {
      await submitSafetyReport(currentUser.uid, currentUser.fullName, {
        targetType: 'booking',
        targetId: booking.bookingRef,
        category: reportCategory,
        description: reportDesc,
      });
      setReportMsg('Safety report submitted to RUVYQO Support Team.');
      setReportDesc('');
    } finally {
      setReportBusy(false);
    }
  };

  return (
    <div
      className="fixed inset-0 z-50 bg-petrol-dark/60 backdrop-blur-sm flex items-center justify-center p-4"
      role="dialog"
      aria-modal="true"
      onClick={onClose}
    >
      <div
        onClick={(e) => e.stopPropagation()}
        className="bg-white border border-mist-border rounded-3xl max-w-2xl w-full max-h-[90vh] flex flex-col overflow-hidden shadow-2xl"
      >
        <div className="px-6 py-4 border-b border-mist-border flex items-center justify-between gap-4">
          <div className="min-w-0">
            <p className="text-xs font-mono-tabular text-petrol-muted">Ref {booking.bookingRef}</p>
            <h2 className="font-display text-lg font-extrabold text-petrol truncate">
              {booking.fromCity} → {booking.toCity}
            </h2>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close"
            className="min-h-[40px] min-w-[40px] rounded-full border border-mist-border flex items-center justify-center text-petrol-muted hover:text-petrol hover:bg-mist transition-colors shrink-0"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Navigation Tabs */}
        <div className="px-6 py-2.5 border-b border-mist-border flex items-center gap-1.5 overflow-x-auto bg-mist/60">
          <button
            type="button"
            onClick={() => setActiveTab('chat')}
            className={`px-3.5 py-1.5 text-xs font-bold rounded-full whitespace-nowrap transition-colors ${
              activeTab === 'chat' ? 'bg-petrol text-white' : 'text-petrol-muted hover:bg-white hover:text-petrol'
            }`}
          >
            Trip chat
          </button>
          <button
            type="button"
            onClick={() => setActiveTab('receipt')}
            className={`px-3.5 py-1.5 text-xs font-bold rounded-full whitespace-nowrap flex items-center gap-1.5 transition-colors ${
              activeTab === 'receipt' ? 'bg-petrol text-white' : 'text-petrol-muted hover:bg-white hover:text-petrol'
            }`}
          >
            <Receipt className="w-3.5 h-3.5" />
            Receipt
          </button>
          {booking.status === 'completed' && (
            <button
              type="button"
              onClick={() => setActiveTab('rate')}
              className={`px-3.5 py-1.5 text-xs font-bold rounded-full whitespace-nowrap flex items-center gap-1.5 transition-colors ${
                activeTab === 'rate' ? 'bg-petrol text-white' : 'text-petrol-muted hover:bg-white hover:text-petrol'
              }`}
            >
              <Star className="w-3.5 h-3.5" />
              Rate trip
            </button>
          )}
          <button
            type="button"
            onClick={() => setActiveTab('report')}
            className={`px-3.5 py-1.5 text-xs font-bold rounded-full whitespace-nowrap flex items-center gap-1.5 transition-colors ${
              activeTab === 'report' ? 'bg-petrol text-white' : 'text-petrol-muted hover:bg-white hover:text-petrol'
            }`}
          >
            <ShieldAlert className="w-3.5 h-3.5" />
            Safety / support
          </button>
        </div>

        <div className="flex-1 overflow-y-auto p-6">
          {activeTab === 'chat' && (
            <div className="flex flex-col h-[380px]">
              <div className="flex-1 overflow-y-auto space-y-3 pr-1">
                {messages.length === 0 ? (
                  <div className="h-full flex items-center justify-center text-center text-sm text-petrol-muted px-6">
                    Coordinate pickup landmark or luggage details directly with your{' '}
                    {role === 'passenger' ? 'driver' : 'passenger'}.
                  </div>
                ) : (
                  messages.map((m) => {
                    const mine = m.senderId === currentUser.uid;
                    return (
                      <div key={m.id} className={`flex flex-col ${mine ? 'items-end' : 'items-start'}`}>
                        <span className="text-[11px] text-petrol-muted mb-1">
                          {m.senderName} · {m.senderRole === 'driver' ? 'Driver' : 'Passenger'}
                        </span>
                        <div
                          className={`max-w-[80%] px-4 py-2.5 rounded-2xl text-sm ${
                            mine ? 'bg-mobility text-white' : 'bg-mist text-petrol'
                          }`}
                        >
                          {m.text}
                        </div>
                      </div>
                    );
                  })
                )}
              </div>

              <form onSubmit={handleSend} className="pt-4 mt-3 border-t border-mist-border flex items-center gap-2">
                <input
                  type="text"
                  maxLength={500}
                  value={msgText}
                  onChange={(e) => setMsgText(e.target.value)}
                  placeholder="Write a message about pickup or timing..."
                  className="flex-1 px-4 py-2.5 rounded-full border border-mist-border text-sm text-petrol focus:outline-none focus:border-mobility"
                />
                <button
                  type="submit"
                  disabled={sending || !msgText.trim()}
                  className="min-h-[42px] px-5 py-2 rounded-full bg-petrol text-white text-sm font-bold hover:bg-petrol-dark disabled:opacity-40 flex items-center gap-1.5 transition-colors"
                >
                  <Send className="w-4 h-4" />
                  Send
                </button>
              </form>
            </div>
          )}

          {activeTab === 'receipt' && (
            <div className="space-y-5">
              <div className="rounded-2xl bg-mist p-5 space-y-4 text-sm">
                <div className="flex items-center justify-between border-b border-mist-border pb-3">
                  <div>
                    <p className="text-xs text-petrol-muted">RUVYQO Mobility Pvt. Ltd.</p>
                    <p className="font-bold text-petrol font-mono-tabular">{booking.bookingRef}</p>
                  </div>
                  <span className="text-xs font-bold capitalize text-petrol">
                    Payment: {booking.paymentStatus}
                  </span>
                </div>
                <div className="grid grid-cols-2 gap-3 text-xs">
                  <div>
                    <p className="text-petrol-muted">Passenger</p>
                    <p className="font-semibold text-petrol">{booking.passengerName}</p>
                  </div>
                  <div>
                    <p className="text-petrol-muted">Driver</p>
                    <p className="font-semibold text-petrol">{booking.driverName}</p>
                  </div>
                  <div>
                    <p className="text-petrol-muted">Pickup</p>
                    <p className="font-semibold text-petrol">{booking.pickupPoint}</p>
                  </div>
                  <div>
                    <p className="text-petrol-muted">Drop</p>
                    <p className="font-semibold text-petrol">{booking.dropPoint}</p>
                  </div>
                </div>
                <div className="border-t border-mist-border pt-3 space-y-1.5 text-xs">
                  <div className="flex justify-between">
                    <span className="text-petrol-muted">
                      Driver contribution ({booking.seatsBooked} {booking.bookingType} seat/s)
                    </span>
                    <span className="font-semibold text-petrol tabular-nums">₹{booking.contributionAmount}</span>
                  </div>
                  <div className="flex justify-between">
                    <span className="text-petrol-muted">Platform fee</span>
                    <span className="font-semibold text-petrol tabular-nums">₹{booking.platformFee}</span>
                  </div>
                  <div className="flex justify-between">
                    <span className="text-petrol-muted">GST (18% on fee)</span>
                    <span className="font-semibold text-petrol tabular-nums">₹{booking.gstAmount}</span>
                  </div>
                  <div className="flex justify-between font-bold text-sm text-petrol pt-2 border-t border-mist-border">
                    <span>
                      Total ({booking.paymentMethod === 'PayAtRide' ? 'Pay at ride' : booking.paymentMethod})
                    </span>
                    <span className="font-display text-lg font-extrabold tabular-nums">₹{booking.totalAmount}</span>
                  </div>
                </div>
              </div>

              {role === 'passenger' && booking.paymentStatus === 'pending' && booking.status !== 'cancelled' && (
                <div className="space-y-3">
                  <p className="text-xs font-bold text-petrol">Settle payment now</p>
                  <div className="flex flex-wrap gap-2">
                    {(['UPI', 'Card', 'NetBanking'] as PaymentMethod[]).map((method) => (
                      <button
                        key={method}
                        type="button"
                        disabled={payBusy}
                        onClick={() => handlePay(method)}
                        className="px-4 py-2 rounded-full bg-mobility text-white text-xs font-bold hover:bg-mobility-hover flex items-center gap-1.5 transition-colors"
                      >
                        <CreditCard className="w-3.5 h-3.5" />
                        Pay via {method}
                      </button>
                    ))}
                  </div>
                </div>
              )}
            </div>
          )}

          {activeTab === 'rate' && (
            <div className="space-y-4">
              {ratingDone && role === 'passenger' ? (
                <p className="text-sm text-mobility font-semibold">
                  Thank you. Your verified trip review has been recorded.
                </p>
              ) : (
                <form onSubmit={handleReview} className="space-y-4">
                  <div>
                    <p className="text-sm font-bold text-petrol mb-2">
                      Rate {role === 'passenger' ? booking.driverName : booking.passengerName}
                    </p>
                    <div className="flex items-center gap-2">
                      {[1, 2, 3, 4, 5].map((star) => (
                        <button
                          key={star}
                          type="button"
                          onClick={() => setRating(star)}
                          className="p-2 rounded-full border border-mist-border hover:border-amber-400 transition-colors"
                          aria-label={`Rate ${star} stars`}
                        >
                          <Star
                            className={`w-6 h-6 ${
                              star <= rating ? 'text-amber-500 fill-amber-500' : 'text-mist-border'
                            }`}
                          />
                        </button>
                      ))}
                    </div>
                  </div>
                  <div>
                    <label className="block text-xs font-semibold text-petrol mb-1.5">
                      Written feedback (optional)
                    </label>
                    <textarea
                      rows={3}
                      maxLength={400}
                      value={comment}
                      onChange={(e) => setComment(e.target.value)}
                      placeholder="Punctuality, vehicle comfort, and ride coordination..."
                      className="w-full px-3.5 py-2.5 rounded-xl border border-mist-border text-sm text-petrol focus:outline-none focus:border-mobility"
                    />
                  </div>
                  <button
                    type="submit"
                    disabled={ratingBusy}
                    className="px-6 py-2.5 rounded-full bg-mobility text-white text-sm font-bold hover:bg-mobility-hover transition-colors"
                  >
                    {ratingBusy ? 'Submitting...' : 'Submit rating'}
                  </button>
                </form>
              )}
            </div>
          )}

          {activeTab === 'report' && (
            <form onSubmit={handleReport} className="space-y-4">
              <div>
                <label className="block text-xs font-semibold text-petrol mb-1.5">Report category</label>
                <select
                  value={reportCategory}
                  onChange={(e) => setReportCategory(e.target.value as SafetyReport['category'])}
                  className="w-full px-3.5 py-2.5 rounded-xl border border-mist-border text-sm text-petrol bg-white focus:outline-none focus:border-mobility"
                >
                  <option value="safety">Safety concern</option>
                  <option value="behaviour">Inappropriate behaviour</option>
                  <option value="lost_and_found">Lost & found item</option>
                  <option value="payment">Payment / contribution dispute</option>
                  <option value="other">Other support</option>
                </select>
              </div>
              <div>
                <label className="block text-xs font-semibold text-petrol mb-1.5">Details</label>
                <textarea
                  rows={4}
                  required
                  minLength={5}
                  maxLength={600}
                  value={reportDesc}
                  onChange={(e) => setReportDesc(e.target.value)}
                  placeholder="Describe the issue clearly for RUVYQO Support..."
                  className="w-full px-3.5 py-2.5 rounded-xl border border-mist-border text-sm text-petrol focus:outline-none focus:border-mobility"
                />
              </div>
              {reportMsg && (
                <p className="text-xs text-mobility bg-mobility-soft rounded-xl p-3 font-medium">{reportMsg}</p>
              )}
              <button
                type="submit"
                disabled={reportBusy || reportDesc.trim().length < 5}
                className="px-6 py-2.5 rounded-full bg-petrol text-white text-sm font-bold hover:bg-petrol-dark disabled:opacity-40 transition-colors"
              >
                {reportBusy ? 'Submitting...' : 'Submit report'}
              </button>
            </form>
          )}
        </div>
      </div>
    </div>
  );
}
