import { AlertTriangle, Leaf, PackageCheck, ShoppingBag } from 'lucide-react';
import { t } from '../../shared/i18n.ts';
import type { Language, ProfileState } from '../../shared/types.ts';
import { PWAInstallButton } from './PWAInstallButton.tsx';

interface ProfileImpactViewProps {
  profile: ProfileState | null;
  lang: Language;
}

export function ProfileImpactView({ profile, lang }: ProfileImpactViewProps) {
  const labels = t(lang);

  const balance = profile?.balance ?? 0;
  const impact = profile?.impact ?? {
    itemsListed: 0,
    itemsSold: 0,
    hazardousKeptOut: 0,
    partsListings: 0,
    feedListings: 0,
  };

  return (
    <main className="mx-auto max-w-2xl px-4 pb-28 pt-5 sm:px-6 space-y-6">
      {/* Green Credit Balance */}
      <section className="rounded-3xl bg-green-700 p-6 text-white">
        <div className="flex items-center gap-2 text-green-100 text-sm font-medium">
          <Leaf className="h-4 w-4" />
          <span>{labels.greenCredits}</span>
        </div>
        <p className="mt-2 text-4xl font-bold tracking-tight tabular-nums">
          {balance}
        </p>
        <p className="mt-1.5 text-xs leading-relaxed text-green-100">
          {labels.creditsSub}
        </p>
      </section>

      {/* Install PWA action */}
      <PWAInstallButton label={labels.installApp} />

      {/* Impact Summary */}
      <section>
        <h2 className="text-base font-bold text-[#142018]">{labels.impactTitle}</h2>
        <div className="mt-3 grid grid-cols-3 gap-3">
          <div className="rounded-2xl bg-[#f5f7f5] p-3.5 text-center">
            <ShoppingBag className="mx-auto h-5 w-5 text-green-700" />
            <p className="mt-2 text-2xl font-bold text-[#142018] tabular-nums">{impact.itemsListed}</p>
            <p className="mt-0.5 text-[11px] font-medium text-[#526056]">{labels.itemsListed}</p>
          </div>
          <div className="rounded-2xl bg-[#f5f7f5] p-3.5 text-center">
            <PackageCheck className="mx-auto h-5 w-5 text-green-700" />
            <p className="mt-2 text-2xl font-bold text-[#142018] tabular-nums">{impact.itemsSold}</p>
            <p className="mt-0.5 text-[11px] font-medium text-[#526056]">{labels.itemsSold}</p>
          </div>
          <div className="rounded-2xl bg-[#fff4ec] p-3.5 text-center">
            <AlertTriangle className="mx-auto h-5 w-5 text-[#c2410c]" />
            <p className="mt-2 text-2xl font-bold text-[#9a3412] tabular-nums">{impact.hazardousKeptOut}</p>
            <p className="mt-0.5 text-[11px] font-medium text-[#9a3412]">{labels.hazardousSaved}</p>
          </div>
        </div>
      </section>

      {/* Short Credit History */}
      <section>
        <h2 className="text-base font-bold text-[#142018]">{labels.creditHistory}</h2>
        <div className="mt-3 divide-y divide-[#e6ece7] rounded-2xl bg-[#f5f7f5] px-4">
          {!profile || profile.history.length === 0 ? (
            <p className="py-5 text-sm text-[#5b695f]">No credit activity yet.</p>
          ) : (
            profile.history.map((entry) => (
              <div key={entry.id} className="flex items-center justify-between gap-3 py-3 text-sm">
                <div className="min-w-0">
                  <p className="truncate font-medium text-[#142018]">{entry.reason}</p>
                  <p className="text-xs text-[#647368] tabular-nums">
                    {new Date(entry.createdAt).toLocaleDateString()}
                  </p>
                </div>
                <span
                  className={`font-bold tabular-nums shrink-0 ${
                    entry.delta >= 0 ? 'text-green-700' : 'text-[#c2410c]'
                  }`}
                >
                  {entry.delta >= 0 ? `+${entry.delta}` : entry.delta}
                </span>
              </div>
            ))
          )}
        </div>
      </section>
    </main>
  );
}
