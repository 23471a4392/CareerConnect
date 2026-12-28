import React, { useMemo } from 'react';
import { Award, CalendarClock, CalendarPlus, CheckCircle2, XCircle } from 'lucide-react';
import { useApp } from '../../context/AppContext';
import { getInterviewsForCandidate } from '../../services/interviewService';
import { getOffersForCandidate, respondToOffer } from '../../services/offerService';
import { downloadTextFile, formatDate, formatDateTime } from '../../utils/format';
import { buildInterviewIcs } from '../../utils/ics';
import { EmptyState, PageHeader } from '../../components/ui';

export const SeekerInterviews: React.FC = () => {
  const { currentUser, db, toast } = useApp();

  const interviews = useMemo(() => {
    void db.interviews;
    return currentUser ? getInterviewsForCandidate(currentUser.id) : [];
  }, [db.interviews, currentUser]);

  const offers = useMemo(() => {
    void db.offers;
    return currentUser ? getOffersForCandidate(currentUser.id) : [];
  }, [db.offers, currentUser]);

  if (!currentUser) return null;

  return (
    <div className="space-y-6">
      <PageHeader
        title="Interviews & Offers"
        subtitle="Track scheduled interview rounds and respond to formal job offers."
      />

      <section className="space-y-3">
        <h2 className="text-sm font-extrabold flex items-center gap-1.5">
          <Award className="w-4 h-4 text-emeraldBrand" />
          Job Offers ({offers.length})
        </h2>
        {offers.length === 0 ? (
          <EmptyState
            icon={<Award className="w-5 h-5" />}
            title="No job offers yet"
            description="When an employer extends a formal offer, you can review terms and accept or decline it here."
          />
        ) : (
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            {offers.map((offer) => (
              <div key={offer.id} className="cc-card p-5 space-y-3">
                <div className="flex items-start justify-between gap-2">
                  <div>
                    <p className="font-mono text-[10px] text-charcoal-400">{offer.id}</p>
                    <h3 className="text-base font-extrabold">{offer.jobTitle}</h3>
                    <p className="text-xs text-charcoal-500">{offer.companyName}</p>
                  </div>
                  <span className="px-2 py-0.5 rounded bg-emeraldBrand-50 dark:bg-emeraldBrand/20 text-emeraldBrand-700 dark:text-[#7FD5B3] text-[11px] font-bold">
                    {offer.status}
                  </span>
                </div>
                <p className="text-sm font-bold text-emeraldBrand">{offer.compensation}</p>
                <p className="text-xs text-charcoal-500">
                  Start date: {formatDate(offer.startDate)} · Respond by: {formatDate(offer.expiryDate)}
                </p>
                {offer.notes && <p className="text-xs text-charcoal-600 dark:text-[#C4CCC7]">{offer.notes}</p>}
                {offer.status === 'Sent' && (
                  <div className="flex gap-2 pt-2 border-t border-[#EFEBE2] dark:border-[#242D28]">
                    <button
                      type="button"
                      onClick={() => {
                        respondToOffer(currentUser.id, offer.id, 'Accepted');
                        toast('success', 'Offer accepted!', 'The administrator has been notified.');
                      }}
                      className="cc-btn-primary py-1.5 text-xs flex-1"
                    >
                      <CheckCircle2 className="w-3.5 h-3.5" />
                      Accept Offer
                    </button>
                    <button
                      type="button"
                      onClick={() => {
                        respondToOffer(currentUser.id, offer.id, 'Declined');
                        toast('info', 'Offer declined', 'The administrator has been notified.');
                      }}
                      className="cc-btn-secondary py-1.5 text-xs flex-1 text-[#A5352E]"
                    >
                      <XCircle className="w-3.5 h-3.5" />
                      Decline
                    </button>
                  </div>
                )}
              </div>
            ))}
          </div>
        )}
      </section>

      <section className="space-y-3">
        <h2 className="text-sm font-extrabold flex items-center gap-1.5">
          <CalendarClock className="w-4 h-4 text-terracotta" />
          Scheduled Interviews ({interviews.length})
        </h2>
        {interviews.length === 0 ? (
          <EmptyState
            icon={<CalendarClock className="w-5 h-5" />}
            title="No interviews scheduled"
            description="Upcoming video, phone, or in-person interview rounds will appear here automatically."
          />
        ) : (
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            {interviews.map((item) => (
              <div key={item.id} className="cc-card p-4 space-y-2">
                <div className="flex items-start justify-between gap-2">
                  <div>
                    <h3 className="text-sm font-extrabold">{item.round}</h3>
                    <p className="text-xs text-charcoal-500">
                      {item.jobTitle} · {item.companyName}
                    </p>
                  </div>
                  <span className="px-2 py-0.5 rounded bg-warm-200 dark:bg-[#232B27] text-[11px] font-bold">
                    {item.status}
                  </span>
                </div>
                <p className="text-xs text-charcoal-600 dark:text-[#C0C8C3]">
                  {formatDateTime(item.scheduledAt)} · {item.mode} · Interviewer: <strong>{item.interviewer}</strong>
                </p>
                {item.meetingLink && (
                  <a href={item.meetingLink} target="_blank" rel="noopener noreferrer" className="text-xs font-bold text-emeraldBrand underline break-all block">
                    Join Meeting Link →
                  </a>
                )}
                {item.status === 'Scheduled' && (
                  <div className="pt-2 border-t border-[#EFEBE2] dark:border-[#242D28]">
                    <button
                      type="button"
                      onClick={() => {
                        downloadTextFile(
                          buildInterviewIcs(item),
                          `careerconnect-interview-${item.id}.ics`,
                          'text/calendar;charset=utf-8;',
                        );
                        toast('success', 'Calendar invite downloaded', 'Open the .ics file to add it to your calendar.');
                      }}
                      className="cc-btn-secondary py-1.5 text-xs"
                    >
                      <CalendarPlus className="w-3.5 h-3.5" />
                      Add to Calendar (.ics)
                    </button>
                  </div>
                )}
              </div>
            ))}
          </div>
        )}
      </section>
    </div>
  );
};
