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
      className="fixed inset-0 z-50 bg-slate-950/50 backdrop-blur-sm flex items-center justify-center p-4"
      role="dialog"
      aria-modal="true"
    >
      <div className="bg-white border border-slate-200 rounded-2xl max-w-2xl w-full max-h-[90vh] flex flex-col overflow-hidden">
        <div className="px-6 py-4 border-b border-slate-200 flex items-center justify-between gap-4">
          <div>
            <p className="text-xs font-mono-tabular text-slate-500">Ref {booking.bookingRef}</p>
            <h2 className="text-lg font-bold text-slate-900">
              {booking.fromCity} to {booking.toCity}
            </h2>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close"
            className="min-h-[40px] min-w-[40px] rounded-xl border border-slate-200 flex items-center justify-center text-slate-600 hover:bg-slate-50"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Navigation Tabs */}
        <div className="px-6 pt-3 pb-2 border-b border-slate-200 flex items-center gap-2 overflow-x-auto">
          <button
            type="button"
            onClick={() => setActiveTab('chat')}
            className={`px-3.5 py-2 text-xs font-semibold rounded-lg whitespace-nowrap ${
              activeTab === 'chat' ? 'bg-slate-900 text-white' : 'text-slate-600 hover:bg-slate-100'
            }`}
          >
            Trip Chat
          </button>
          <button
            type="button"
            onClick={() => setActiveTab('receipt')}
            className={`px-3.5 py-2 text-xs font-semibold rounded-lg whitespace-nowrap flex items-center gap-1.5 ${
              activeTab === 'receipt' ? 'bg-slate-900 text-white' : 'text-slate-600 hover:bg-slate-100'
            }`}
          >
            <Receipt className="w-3.5 h-3.5" />
            Digital Receipt
          </button>
          {booking.status === 'completed' && (
            <button
              type="button"
              onClick={() => setActiveTab('rate')}
              className={`px-3.5 py-2 text-xs font-semibold rounded-lg whitespace-nowrap flex items-center gap-1.5 ${
                activeTab === 'rate' ? 'bg-slate-900 text-white' : 'text-slate-600 hover:bg-slate-100'
              }`}
            >
              <Star className="w-3.5 h-3.5" />
              Rate Trip
            </button>
          )}
          <button
            type="button"
            onClick={() => setActiveTab('report')}
            className={`px-3.5 py-2 text-xs font-semibold rounded-lg whitespace-nowrap flex items-center gap-1.5 ${
              activeTab === 'report' ? 'bg-slate-900 text-white' : 'text-slate-600 hover:bg-slate-100'
            }`}
          >
            <ShieldAlert className="w-3.5 h-3.5" />
            Safety / Support
          </button>
        </div>

        <div className="flex-1 overflow-y-auto p-6">
          {activeTab === 'chat' && (
            <div className="flex flex-col h-[380px]">
              <div className="flex-1 overflow-y-auto space-y-3 pr-1">
                {messages.length === 0 ? (
                  <div className="h-full flex items-center justify-center text-center text-sm text-slate-500">
                    Coordinate pickup landmark or luggage details directly with your{' '}
                    {role === 'passenger' ? 'driver' : 'passenger'}.
                  </div>
                ) : (
                  messages.map((m) => {
                    const mine = m.senderId === currentUser.uid;
                    return (
                      <div key={m.id} className={`flex flex-col ${mine ? 'items-end' : 'items-start'}`}>
                        <span className="text-[11px] text-slate-500 mb-1">
                          {m.senderName} · {m.senderRole === 'driver' ? 'Driver' : 'Passenger'}
                        </span>
                        <div
                          className={`max-w-[80%] px-4 py-2.5 rounded-2xl text-sm ${
                            mine ? 'bg-[#0D9488] text-white' : 'bg-slate-100 text-slate-900'
                          }`}
                        >
                          {m.text}
                        </div>
                      </div>
                    );
                  })
                )}
              </div>

              <form onSubmit={handleSend} className="pt-4 mt-3 border-t border-slate-200 flex items-center gap-2">
                <input
                  type="text"
                  maxLength={500}
                  value={msgText}
                  onChange={(e) => setMsgText(e.target.value)}
                  placeholder="Write a message about pickup or timing..."
                  className="flex-1 px-4 py-2.5 rounded-xl border border-slate-200 text-sm focus:outline-none focus:border-[#0D9488]"
                />
                <button
                  type="submit"
                  disabled={sending || !msgText.trim()}
                  className="min-h-[42px] px-4 py-2 rounded-xl bg-[#0F172A] text-white text-sm font-medium hover:bg-slate-800 disabled:opacity-40 flex items-center gap-1.5"
                >
                  <Send className="w-4 h-4" />
                  Send
                </button>
              </form>
            </div>
          )}

          {activeTab === 'receipt' && (
            <div className="space-y-5">
              <div className="border border-slate-200 rounded-xl p-5 space-y-3 text-sm">
                <div className="flex items-center justify-between border-b border-slate-200 pb-3">
                  <div>
                    <p className="text-xs text-slate-500">RUVYQO Mobility Pvt. Ltd.</p>
                    <p className="font-bold text-slate-900 font-mono-tabular">{booking.bookingRef}</p>
                  </div>
                  <span className="text-xs font-semibold uppercase tracking-wide text-slate-700">
                    Payment: {booking.paymentStatus}
                  </span>
                </div>
                <div className="grid grid-cols-2 gap-3 text-xs">
                  <div>
                    <p className="text-slate-500">Passenger</p>
                    <p className="font-medium text-slate-900">{booking.passengerName}</p>
                  </div>
                  <div>
                    <p className="text-slate-500">Driver</p>
                    <p className="font-medium text-slate-900">{booking.driverName}</p>
                  </div>
                  <div>
                    <p className="text-slate-500">Pickup</p>
                    <p className="font-medium text-slate-900">{booking.pickupPoint}</p>
                  </div>
                  <div>
                    <p className="text-slate-500">Drop</p>
                    <p className="font-medium text-slate-900">{booking.dropPoint}</p>
                  </div>
                </div>
                <div className="border-t border-slate-200 pt-3 space-y-1.5 text-xs">
                  <div className="flex justify-between">
                    <span className="text-slate-600">
                      Driver Contribution ({booking.seatsBooked} {booking.bookingType} seat/s)
                    </span>
                    <span className="font-mono-tabular">₹{booking.contributionAmount}</span>
                  </div>
                  <div className="flex justify-between">
                    <span className="text-slate-600">Platform Fee</span>
                    <span className="font-mono-tabular">₹{booking.platformFee}</span>
                  </div>
                  <div className="flex justify-between">
                    <span className="text-slate-600">GST (18% on fee)</span>
                    <span className="font-mono-tabular">₹{booking.gstAmount}</span>
                  </div>
                  <div className="flex justify-between font-bold text-sm text-slate-900 pt-2 border-t border-slate-200">
                    <span>Total Amount ({booking.paymentMethod})</span>
                    <span className="font-mono-tabular">₹{booking.totalAmount}</span>
                  </div>
                </div>
              </div>

              {role === 'passenger' && booking.paymentStatus === 'pending' && booking.status !== 'cancelled' && (
                <div className="p-4 rounded-xl bg-slate-50 border border-slate-200 space-y-3">
                  <p className="text-xs font-medium text-slate-700">Settle Payment Now</p>
                  <div className="flex flex-wrap gap-2">
                    {(['UPI', 'Card', 'NetBanking'] as PaymentMethod[]).map((method) => (
                      <button
                        key={method}
                        type="button"
                        disabled={payBusy}
                        onClick={() => handlePay(method)}
                        className="px-4 py-2 rounded-xl bg-[#0D9488] text-white text-xs font-semibold hover:bg-[#0F766E] flex items-center gap-1.5"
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
                <p className="text-sm text-[#0D9488] font-medium">
                  Thank you! Your verified trip review has been recorded.
                </p>
              ) : (
                <form onSubmit={handleReview} className="space-y-4">
                  <div>
                    <p className="text-sm font-medium text-slate-900 mb-2">
                      Rate {role === 'passenger' ? booking.driverName : booking.passengerName}
                    </p>
                    <div className="flex items-center gap-2">
                      {[1, 2, 3, 4, 5].map((star) => (
                        <button
                          key={star}
                          type="button"
                          onClick={() => setRating(star)}
                          className="p-2 rounded-xl border border-slate-200 hover:border-amber-400"
                          aria-label={`Rate ${star} stars`}
                        >
                          <Star
                            className={`w-6 h-6 ${
                              star <= rating ? 'text-amber-500 fill-amber-500' : 'text-slate-300'
                            }`}
                          />
                        </button>
                      ))}
                    </div>
                  </div>
                  <div>
                    <label className="block text-xs font-medium text-slate-700 mb-1.5">
                      Written Feedback (Optional)
                    </label>
                    <textarea
                      rows={3}
                      maxLength={400}
                      value={comment}
                      onChange={(e) => setComment(e.target.value)}
                      placeholder="Punctuality, vehicle comfort, and ride coordination..."
                      className="w-full px-3.5 py-2.5 rounded-xl border border-slate-200 text-sm focus:outline-none focus:border-[#0D9488]"
                    />
                  </div>
                  <button
                    type="submit"
                    disabled={ratingBusy}
                    className="px-5 py-2.5 rounded-xl bg-[#0D9488] text-white text-sm font-semibold hover:bg-[#0F766E]"
                  >
                    {ratingBusy ? 'Submitting...' : 'Submit Verified Rating'}
                  </button>
                </form>
              )}
            </div>
          )}

          {activeTab === 'report' && (
            <form onSubmit={handleReport} className="space-y-4">
              <div>
                <label className="block text-xs font-medium text-slate-700 mb-1.5">Report Category</label>
                <select
                  value={reportCategory}
                  onChange={(e) => setReportCategory(e.target.value as SafetyReport['category'])}
                  className="w-full px-3.5 py-2.5 rounded-xl border border-slate-200 text-sm bg-white"
                >
                  <option value="safety">Safety Concern</option>
                  <option value="behaviour">Inappropriate Behaviour</option>
                  <option value="lost_and_found">Lost & Found Item</option>
                  <option value="payment">Payment / Contribution Dispute</option>
                  <option value="other">Other Support</option>
                </select>
              </div>
              <div>
                <label className="block text-xs font-medium text-slate-700 mb-1.5">Details</label>
                <textarea
                  rows={4}
                  required
                  minLength={5}
                  maxLength={600}
                  value={reportDesc}
                  onChange={(e) => setReportDesc(e.target.value)}
                  placeholder="Describe the issue clearly for RUVYQO Support..."
                  className="w-full px-3.5 py-2.5 rounded-xl border border-slate-200 text-sm focus:outline-none focus:border-[#0D9488]"
                />
              </div>
              {reportMsg && (
                <p className="text-xs text-[#0D9488] bg-teal-50 border border-teal-200 rounded-xl p-3">{reportMsg}</p>
              )}
              <button
                type="submit"
                disabled={reportBusy || reportDesc.trim().length < 5}
                className="px-5 py-2.5 rounded-xl bg-[#0F172A] text-white text-sm font-semibold hover:bg-slate-800 disabled:opacity-40"
              >
                {reportBusy ? 'Submitting...' : 'Submit Report to Support'}
              </button>
            </form>
          )}
        </div>
      </div>
    </div>
  );
}
