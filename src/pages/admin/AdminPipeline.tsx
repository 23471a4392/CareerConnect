import React, { useMemo, useState } from 'react';
import { Award, CalendarClock, CheckCircle2, Download, Plus, Search, Send, Star } from 'lucide-react';
import { useApp } from '../../context/AppContext';
import {
  buildInterviewsCsv,
  getAllInterviews,
  scheduleInterview,
  updateInterviewFeedback,
} from '../../services/interviewService';
import {
  buildOffersCsv,
  createOffer,
  getAllOffers,
  sendDraftOffer,
} from '../../services/offerService';
import { Interview, InterviewMode, InterviewStatus, OfferStatus } from '../../types';
import { downloadTextFile, formatDate, formatDateTime, shiftDateDays, todayDateString } from '../../utils/format';
import { EmptyState, Modal, PageHeader } from '../../components/ui';

export const AdminPipeline: React.FC = () => {
  const { currentUser, applications, db, toast } = useApp();
  const [tab, setTab] = useState<'interviews' | 'offers'>('interviews');
  const [search, setSearch] = useState('');
  const [intStatusFilter, setIntStatusFilter] = useState<InterviewStatus | 'All'>('All');
  const [offerStatusFilter, setOfferStatusFilter] = useState<OfferStatus | 'All'>('All');

  const [intModalOpen, setIntModalOpen] = useState(false);
  const [intAppId, setIntAppId] = useState(applications[0]?.id || '');
  const [intRound, setIntRound] = useState('Technical Interview');
  const [intDateTime, setIntDateTime] = useState(`${shiftDateDays(3)}T11:00`);
  const [intMode, setIntMode] = useState<InterviewMode>('Video');
  const [intLink, setIntLink] = useState('');
  const [intInterviewer, setIntInterviewer] = useState('Priya Menon');

  const [feedbackTarget, setFeedbackTarget] = useState<Interview | null>(null);
  const [fbStatus, setFbStatus] = useState<InterviewStatus>('Completed');
  const [fbText, setFbText] = useState('');
  const [fbRating, setFbRating] = useState(4);

  const [offerModalOpen, setOfferModalOpen] = useState(false);
  const [offerAppId, setOfferAppId] = useState(applications[0]?.id || '');
  const [offerComp, setOfferComp] = useState('');
  const [offerStart, setOfferStart] = useState(shiftDateDays(21));
  const [offerExpiry, setOfferExpiry] = useState(shiftDateDays(7));
  const [offerNotes, setOfferNotes] = useState('');
  const [offerSendNow, setOfferSendNow] = useState(true);

  const interviews = useMemo(() => {
    void db.interviews;
    return getAllInterviews();
  }, [db.interviews]);

  const offers = useMemo(() => {
    void db.offers;
    return getAllOffers();
  }, [db.offers]);

  const filteredInterviews = useMemo(() => {
    const q = search.trim().toLowerCase();
    return interviews.filter((i) => {
      if (intStatusFilter !== 'All' && i.status !== intStatusFilter) return false;
      if (q && !`${i.id} ${i.candidateName} ${i.jobTitle} ${i.round} ${i.interviewer}`.toLowerCase().includes(q)) {
        return false;
      }
      return true;
    });
  }, [interviews, search, intStatusFilter]);

  const filteredOffers = useMemo(() => {
    const q = search.trim().toLowerCase();
    return offers.filter((o) => {
      if (offerStatusFilter !== 'All' && o.status !== offerStatusFilter) return false;
      if (q && !`${o.id} ${o.candidateName} ${o.jobTitle} ${o.companyName} ${o.compensation}`.toLowerCase().includes(q)) {
        return false;
      }
      return true;
    });
  }, [offers, search, offerStatusFilter]);

  if (!currentUser) return null;

  const handleSchedule = (e: React.FormEvent) => {
    e.preventDefault();
    try {
      scheduleInterview(currentUser.id, {
        applicationId: intAppId,
        round: intRound,
        scheduledAt: intDateTime,
        mode: intMode,
        meetingLink: intLink,
        interviewer: intInterviewer,
      });
      setIntModalOpen(false);
      setIntLink('');
      toast('success', 'Interview scheduled', 'Candidate has been notified.');
    } catch (err) {
      toast('error', err instanceof Error ? err.message : 'Unable to schedule interview.');
    }
  };

  const handleSaveFeedback = (e: React.FormEvent) => {
    e.preventDefault();
    if (!feedbackTarget) return;
    try {
      updateInterviewFeedback(currentUser.id, feedbackTarget.id, fbStatus, fbText, fbRating);
      setFeedbackTarget(null);
      toast('success', 'Interview updated');
    } catch (err) {
      toast('error', err instanceof Error ? err.message : 'Unable to save feedback.');
    }
  };

  const handleCreateOffer = (e: React.FormEvent) => {
    e.preventDefault();
    try {
      const offer = createOffer(currentUser.id, {
        applicationId: offerAppId,
        compensation: offerComp,
        startDate: offerStart,
        expiryDate: offerExpiry,
        notes: offerNotes,
        sendImmediately: offerSendNow,
      });
      setOfferModalOpen(false);
      setOfferComp('');
      setOfferNotes('');
      toast(
        'success',
        offer.status === 'Sent' ? 'Offer sent to candidate' : 'Draft offer saved',
        offer.id,
      );
    } catch (err) {
      toast('error', err instanceof Error ? err.message : 'Unable to create offer.');
    }
  };

  return (
    <div className="space-y-4">
      <PageHeader
        title="Interviews & Offers"
        subtitle="Schedule interview rounds, capture panel feedback, and issue trackable job offers."
        actions={
          <>
            <button
              type="button"
              className="cc-btn-secondary py-1.5 text-xs"
              disabled={tab === 'interviews' ? filteredInterviews.length === 0 : filteredOffers.length === 0}
              onClick={() => {
                if (tab === 'interviews') {
                  downloadTextFile(
                    buildInterviewsCsv(filteredInterviews),
                    `careerconnect-interviews-${todayDateString()}.csv`,
                    'text/csv;charset=utf-8;',
                  );
                  toast('success', 'Interviews CSV exported', `${filteredInterviews.length} row(s) exported.`);
                } else {
                  downloadTextFile(
                    buildOffersCsv(filteredOffers),
                    `careerconnect-offers-${todayDateString()}.csv`,
                    'text/csv;charset=utf-8;',
                  );
                  toast('success', 'Offers CSV exported', `${filteredOffers.length} row(s) exported.`);
                }
              }}
            >
              <Download className="w-3.5 h-3.5" />
              Export CSV
            </button>
            <button type="button" onClick={() => setIntModalOpen(true)} className="cc-btn-secondary py-1.5 text-xs">
              <CalendarClock className="w-3.5 h-3.5" />
              Schedule Interview
            </button>
            <button type="button" onClick={() => setOfferModalOpen(true)} className="cc-btn-primary py-1.5 text-xs">
              <Plus className="w-3.5 h-3.5" />
              Create Offer
            </button>
          </>
        }
      />

      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
        <div className="flex gap-2">
          <button
            type="button"
            onClick={() => setTab('interviews')}
            className={`px-3.5 py-1.5 rounded-lg text-xs font-bold ${
              tab === 'interviews'
                ? 'bg-charcoal text-white dark:bg-emeraldBrand'
                : 'bg-white dark:bg-[#181E1B] border border-[#E4DFD4] dark:border-[#2C3530]'
            }`}
          >
            Interviews ({filteredInterviews.length})
          </button>
          <button
            type="button"
            onClick={() => setTab('offers')}
            className={`px-3.5 py-1.5 rounded-lg text-xs font-bold ${
              tab === 'offers'
                ? 'bg-charcoal text-white dark:bg-emeraldBrand'
                : 'bg-white dark:bg-[#181E1B] border border-[#E4DFD4] dark:border-[#2C3530]'
            }`}
          >
            Offers ({filteredOffers.length})
          </button>
        </div>

        <div className="flex gap-2">
          <div className="relative sm:w-56">
            <Search className="w-3.5 h-3.5 text-charcoal-400 absolute left-3 top-1/2 -translate-y-1/2" />
            <input
              className="cc-input pl-8 py-1.5 text-xs"
              placeholder={tab === 'interviews' ? 'Search interviews...' : 'Search offers...'}
              value={search}
              onChange={(e) => setSearch(e.target.value)}
            />
          </div>
          {tab === 'interviews' ? (
            <select
              className="cc-input py-1.5 text-xs w-36"
              value={intStatusFilter}
              onChange={(e) => setIntStatusFilter(e.target.value as InterviewStatus | 'All')}
              aria-label="Filter interviews by status"
            >
              <option value="All">All Statuses</option>
              <option value="Scheduled">Scheduled</option>
              <option value="Completed">Completed</option>
              <option value="Cancelled">Cancelled</option>
            </select>
          ) : (
            <select
              className="cc-input py-1.5 text-xs w-36"
              value={offerStatusFilter}
              onChange={(e) => setOfferStatusFilter(e.target.value as OfferStatus | 'All')}
              aria-label="Filter offers by status"
            >
              <option value="All">All Statuses</option>
              <option value="Draft">Draft</option>
              <option value="Sent">Sent</option>
              <option value="Accepted">Accepted</option>
              <option value="Declined">Declined</option>
            </select>
          )}
        </div>
      </div>

      {tab === 'interviews' ? (
        filteredInterviews.length === 0 ? (
          <EmptyState
            icon={<CalendarClock className="w-5 h-5" />}
            title="No interviews scheduled yet"
            description="Schedule technical or HR rounds directly from any active candidate application."
            action={
              <button type="button" onClick={() => setIntModalOpen(true)} className="cc-btn-primary">
                Schedule First Interview
              </button>
            }
          />
        ) : (
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            {filteredInterviews.map((item) => (
              <div key={item.id} className="cc-card p-4 space-y-2.5">
                <div className="flex items-start justify-between gap-2">
                  <div>
                    <p className="font-mono text-[10px] text-charcoal-400">{item.id}</p>
                    <h3 className="text-sm font-extrabold">{item.round}</h3>
                    <p className="text-xs text-charcoal-500">
                      {item.candidateName} · {item.jobTitle}
                    </p>
                  </div>
                  <span className="px-2 py-0.5 rounded bg-emeraldBrand-50 dark:bg-emeraldBrand/20 text-emeraldBrand-700 dark:text-[#7FD5B3] text-[11px] font-bold">
                    {item.status}
                  </span>
                </div>
                <p className="text-xs text-charcoal-600 dark:text-[#B5BFB9]">
                  {formatDateTime(item.scheduledAt)} · {item.mode} · Interviewer: <strong>{item.interviewer}</strong>
                </p>
                {item.meetingLink && (
                  <a href={item.meetingLink} target="_blank" rel="noopener noreferrer" className="text-xs text-emeraldBrand underline break-all">
                    {item.meetingLink}
                  </a>
                )}
                {item.feedback && (
                  <div className="p-2.5 rounded bg-warm-100 dark:bg-[#141916] text-xs space-y-1">
                    <div className="flex items-center gap-1 font-bold text-terracotta">
                      <Star className="w-3.5 h-3.5 fill-current" />
                      {item.rating || '—'}/5 Feedback
                    </div>
                    <p>{item.feedback}</p>
                  </div>
                )}
                <div className="pt-2 border-t border-[#EFEBE2] dark:border-[#242D28] flex justify-end">
                  <button
                    type="button"
                    onClick={() => {
                      setFeedbackTarget(item);
                      setFbStatus(item.status);
                      setFbText(item.feedback);
                      setFbRating(item.rating || 4);
                    }}
                    className="cc-btn-secondary py-1 px-3 text-xs"
                  >
                    <CheckCircle2 className="w-3.5 h-3.5" />
                    Update / Feedback
                  </button>
                </div>
              </div>
            ))}
          </div>
        )
      ) : filteredOffers.length === 0 ? (
        <EmptyState
          icon={<Award className="w-5 h-5" />}
          title="No job offers created yet"
          description="Draft or send formal job offers with compensation, start date, and acceptance tracking."
          action={
            <button type="button" onClick={() => setOfferModalOpen(true)} className="cc-btn-primary">
              Create First Offer
            </button>
          }
        />
      ) : (
        <div className="cc-card overflow-hidden">
          <div className="overflow-x-auto">
            <table className="w-full min-w-[780px]">
              <thead>
                <tr>
                  <th className="cc-table-th">Offer ID</th>
                  <th className="cc-table-th">Candidate</th>
                  <th className="cc-table-th">Role</th>
                  <th className="cc-table-th">Compensation</th>
                  <th className="cc-table-th">Start / Expiry</th>
                  <th className="cc-table-th">Status</th>
                  <th className="cc-table-th text-right">Action</th>
                </tr>
              </thead>
              <tbody>
                {filteredOffers.map((offer) => (
                  <tr key={offer.id}>
                    <td className="cc-table-td font-mono text-xs">{offer.id}</td>
                    <td className="cc-table-td text-xs font-bold">{offer.candidateName}</td>
                    <td className="cc-table-td text-xs">
                      <p className="font-semibold">{offer.jobTitle}</p>
                      <p className="text-charcoal-500">{offer.companyName}</p>
                    </td>
                    <td className="cc-table-td text-xs font-semibold">{offer.compensation}</td>
                    <td className="cc-table-td text-xs">
                      <p>Start: {formatDate(offer.startDate)}</p>
                      <p className="text-charcoal-500">Expires: {formatDate(offer.expiryDate)}</p>
                    </td>
                    <td className="cc-table-td">
                      <span className="px-2 py-0.5 rounded bg-warm-200 dark:bg-[#232B27] text-[11px] font-bold">
                        {offer.status}
                      </span>
                    </td>
                    <td className="cc-table-td text-right">
                      {offer.status === 'Draft' ? (
                        <button
                          type="button"
                          onClick={() => {
                            sendDraftOffer(currentUser.id, offer.id);
                            toast('success', 'Offer sent to candidate');
                          }}
                          className="cc-btn-primary py-1 px-2.5 text-[11px]"
                        >
                          <Send className="w-3 h-3" />
                          Send Offer
                        </button>
                      ) : (
                        <span className="text-[11px] text-charcoal-400">—</span>
                      )}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      )}

      <Modal open={intModalOpen} onClose={() => setIntModalOpen(false)} title="Schedule Interview" maxWidthClass="max-w-lg">
        <form onSubmit={handleSchedule} className="space-y-3.5">
          <div>
            <label className="cc-label">Application</label>
            <select className="cc-input" value={intAppId} onChange={(e) => setIntAppId(e.target.value)} required>
              {applications.map((a) => (
                <option key={a.id} value={a.id}>
                  {a.candidateName} — {a.jobTitle} ({a.id})
                </option>
              ))}
            </select>
          </div>
          <div className="grid grid-cols-2 gap-3">
            <div>
              <label className="cc-label">Round</label>
              <input className="cc-input" value={intRound} onChange={(e) => setIntRound(e.target.value)} required />
            </div>
            <div>
              <label className="cc-label">Mode</label>
              <select className="cc-input" value={intMode} onChange={(e) => setIntMode(e.target.value as InterviewMode)}>
                <option value="Video">Video</option>
                <option value="In-Person">In-Person</option>
                <option value="Phone">Phone</option>
              </select>
            </div>
          </div>
          <div className="grid grid-cols-2 gap-3">
            <div>
              <label className="cc-label">Date &amp; Time</label>
              <input type="datetime-local" className="cc-input" value={intDateTime} onChange={(e) => setIntDateTime(e.target.value)} required />
            </div>
            <div>
              <label className="cc-label">Interviewer</label>
              <input className="cc-input" value={intInterviewer} onChange={(e) => setIntInterviewer(e.target.value)} required />
            </div>
          </div>
          <div>
            <label className="cc-label">Meeting Link (Optional)</label>
            <input type="url" className="cc-input" placeholder="https://meet.google.com/..." value={intLink} onChange={(e) => setIntLink(e.target.value)} />
          </div>
          <div className="flex justify-end gap-2 pt-2">
            <button type="button" className="cc-btn-secondary" onClick={() => setIntModalOpen(false)}>Cancel</button>
            <button type="submit" className="cc-btn-primary">Schedule &amp; Notify</button>
          </div>
        </form>
      </Modal>

      <Modal open={Boolean(feedbackTarget)} onClose={() => setFeedbackTarget(null)} title="Update Interview Feedback" maxWidthClass="max-w-md">
        <form onSubmit={handleSaveFeedback} className="space-y-3.5">
          <div className="grid grid-cols-2 gap-3">
            <div>
              <label className="cc-label">Status</label>
              <select className="cc-input" value={fbStatus} onChange={(e) => setFbStatus(e.target.value as InterviewStatus)}>
                <option value="Scheduled">Scheduled</option>
                <option value="Completed">Completed</option>
                <option value="Cancelled">Cancelled</option>
              </select>
            </div>
            <div>
              <label className="cc-label">Rating (1–5)</label>
              <input type="number" min={1} max={5} className="cc-input" value={fbRating} onChange={(e) => setFbRating(Number(e.target.value) || 3)} />
            </div>
          </div>
          <div>
            <label className="cc-label">Panel Feedback</label>
            <textarea rows={3} className="cc-input" value={fbText} onChange={(e) => setFbText(e.target.value)} placeholder="Strengths, technical depth, next-step recommendation..." />
          </div>
          <div className="flex justify-end gap-2">
            <button type="button" className="cc-btn-secondary" onClick={() => setFeedbackTarget(null)}>Cancel</button>
            <button type="submit" className="cc-btn-primary">Save Feedback</button>
          </div>
        </form>
      </Modal>

      <Modal open={offerModalOpen} onClose={() => setOfferModalOpen(false)} title="Create Job Offer" maxWidthClass="max-w-lg">
        <form onSubmit={handleCreateOffer} className="space-y-3.5">
          <div>
            <label className="cc-label">Application</label>
            <select className="cc-input" value={offerAppId} onChange={(e) => setOfferAppId(e.target.value)} required>
              {applications.map((a) => (
                <option key={a.id} value={a.id}>
                  {a.candidateName} — {a.jobTitle} ({a.id})
                </option>
              ))}
            </select>
          </div>
          <div>
            <label className="cc-label">Compensation Package *</label>
            <input className="cc-input" placeholder="e.g. ₹14 LPA + ₹1L joining bonus" value={offerComp} onChange={(e) => setOfferComp(e.target.value)} required />
          </div>
          <div className="grid grid-cols-2 gap-3">
            <div>
              <label className="cc-label">Start Date</label>
              <input type="date" className="cc-input" value={offerStart} onChange={(e) => setOfferStart(e.target.value)} required />
            </div>
            <div>
              <label className="cc-label">Offer Expiry</label>
              <input type="date" className="cc-input" value={offerExpiry} onChange={(e) => setOfferExpiry(e.target.value)} required />
            </div>
          </div>
          <div>
            <label className="cc-label">Notes (Optional)</label>
            <textarea rows={2} className="cc-input" value={offerNotes} onChange={(e) => setOfferNotes(e.target.value)} />
          </div>
          <label className="flex items-center gap-2 text-xs cursor-pointer">
            <input type="checkbox" checked={offerSendNow} onChange={(e) => setOfferSendNow(e.target.checked)} />
            <span>Send immediately to candidate (uncheck to save as Draft)</span>
          </label>
          <div className="flex justify-end gap-2">
            <button type="button" className="cc-btn-secondary" onClick={() => setOfferModalOpen(false)}>Cancel</button>
            <button type="submit" className="cc-btn-primary">{offerSendNow ? 'Send Offer' : 'Save Draft'}</button>
          </div>
        </form>
      </Modal>
    </div>
  );
};
